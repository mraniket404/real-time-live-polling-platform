$ErrorActionPreference = "Stop"

$baseUrl = "http://localhost:3001/api/v1/auth"

$runId = [Guid]::NewGuid().ToString("N")
$email = "jwt-test-$runId@example.com"
$password = "ExamplePassword@123"

$results = @()

# Send JSON POST request with UTF-8 encoding
function Invoke-JsonPost {
    param(
        [string]$Endpoint,
        [hashtable]$Body
    )

    $json = $Body | ConvertTo-Json -Compress

    return Invoke-RestMethod `
        -Uri "$baseUrl/$Endpoint" `
        -Method POST `
        -ContentType "application/json; charset=utf-8" `
        -Body ([System.Text.Encoding]::UTF8.GetBytes($json)) `
        -TimeoutSec 30
}

Write-Host "`nStarting JWT Guard Security Tests..." -ForegroundColor Cyan

# Register a new test participant
$user = Invoke-JsonPost "register" @{
    name = "JWT Guard Test"
    email = $email
    password = $password
}

Write-Host "Test user registered successfully." -ForegroundColor Green

# Login and retrieve access token
$login = Invoke-JsonPost "login" @{
    email = $email
    password = $password
}

$token = $login.accessToken

if (-not $token) {
    throw "Login did not return an access token."
}

Write-Host "Access token received successfully." -ForegroundColor Green

# Test protected profile endpoint
function Test-ProtectedRoute {
    param(
        [string]$TestId,
        [string]$Description,
        [hashtable]$Headers,
        [int]$ExpectedStatus
    )

    $data = $null

    try {
        $response = Invoke-WebRequest `
            -Uri "$baseUrl/me" `
            -Method GET `
            -Headers $Headers `
            -UseBasicParsing `
            -TimeoutSec 30

        $actualStatus = [int]$response.StatusCode

        $data = $response.Content | ConvertFrom-Json
    }
    catch {
        if ($_.Exception.Response) {
            $actualStatus = [int]$_.Exception.Response.StatusCode
        }
        else {
            throw
        }
    }

    $passed = $actualStatus -eq $ExpectedStatus

    # Validate successful profile response
    if ($passed -and $ExpectedStatus -eq 200) {

        $actualFields = @(
            $data.PSObject.Properties.Name |
            Sort-Object
        )

        $expectedFields = @(
            @("id", "name", "email", "role") |
            Sort-Object
        )

        $passed = (
            $data.id -eq $user.id -and
            $data.name -ceq $user.name -and
            $data.email -ceq $user.email -and
            $data.role -ceq "PARTICIPANT" -and
            ($actualFields -join ",") -ceq
            ($expectedFields -join ",")
        )
    }

    return [PSCustomObject]@{
        ID = $TestId
        Test = $Description
        Expected = $ExpectedStatus
        Actual = $actualStatus
        Result = $(if ($passed) {
            "PASS"
        } else {
            "FAIL"
        })
    }
}

# GUARD-01: Valid JWT
$results += Test-ProtectedRoute `
    "GUARD-01" "Valid JWT and safe profile response" @{
        Authorization = "Bearer $token"
    } 200

# GUARD-02: Missing JWT
$results += Test-ProtectedRoute `
    "GUARD-02" "Missing JWT" @{} 401

# GUARD-03: Malformed JWT
$results += Test-ProtectedRoute `
    "GUARD-03" "Malformed JWT" @{
        Authorization = "Bearer invalid.jwt.token"
    } 401

# GUARD-04: Incorrect authorization scheme
$results += Test-ProtectedRoute `
    "GUARD-04" "Incorrect authorization scheme" @{
        Authorization = "Basic $token"
    } 401

# Split JWT into header, payload and signature
$parts = $token.Split(".")

if ($parts.Count -ne 3) {
    throw "Unexpected JWT format."
}

# Create a modified payload with ADMIN role
$fakePayload = @{
    sub = $user.id
    role = "ADMIN"
    exp = [DateTimeOffset]::UtcNow.ToUnixTimeSeconds() + 900
    iss = "live-polling-auth"
    aud = "live-polling-platform"
} | ConvertTo-Json -Compress

$encodedPayload = [Convert]::ToBase64String(
    [System.Text.Encoding]::UTF8.GetBytes($fakePayload)
).TrimEnd("=").Replace("+", "-").Replace("/", "_")

$tamperedToken = "$($parts[0]).$encodedPayload.$($parts[2])"

# GUARD-05: Modified role claim
$results += Test-ProtectedRoute `
    "GUARD-05" "Modified role claim" @{
        Authorization = "Bearer $tamperedToken"
    } 401

# Modify JWT signature
$signature = $parts[2]

$replacement = if ($signature[0] -ceq "A") {
    "B"
} else {
    "A"
}

$invalidSignature = $replacement + $signature.Substring(1)

$invalidToken = "$($parts[0]).$($parts[1]).$invalidSignature"

# GUARD-06: Modified signature
$results += Test-ProtectedRoute `
    "GUARD-06" "Modified signature" @{
        Authorization = "Bearer $invalidToken"
    } 401

# GUARD-07: Missing signature
$results += Test-ProtectedRoute `
    "GUARD-07" "Missing signature" @{
        Authorization = "Bearer $($parts[0]).$($parts[1])."
    } 401

# GUARD-08: Valid token after rejected requests
$results += Test-ProtectedRoute `
    "GUARD-08" "Valid JWT after rejected requests" @{
        Authorization = "Bearer $token"
    } 200

# Display final test report
Write-Host "`n========================================" -ForegroundColor Cyan
Write-Host " JWT GUARD & PROFILE SECURITY REPORT" -ForegroundColor Cyan
Write-Host "========================================" -ForegroundColor Cyan

$results |
    Format-Table -AutoSize |
    Out-String -Width 200 |
    Write-Host

$failed = @(
    $results | Where-Object Result -eq "FAIL"
)

$passedCount = @(
    $results | Where-Object Result -eq "PASS"
).Count

$failedCount = $failed.Count

$successRate = [Math]::Round(
    ($passedCount / $results.Count) * 100,
    2
)

Write-Host "Total Tests  : $($results.Count)"
Write-Host "Passed       : $passedCount" -ForegroundColor Green
Write-Host "Failed       : $failedCount"
Write-Host "Success Rate : $successRate%"
Write-Host "Test Run ID  : $runId"

if ($failedCount -gt 0) {

    Write-Host "`nFAILED TEST DETAILS" -ForegroundColor Red

    $failed | Format-List

    Write-Host "`nJWT Guard verification failed." -ForegroundColor Red

    exit 1
}

Write-Host "`nAll JWT Guard and Profile tests passed successfully." -ForegroundColor Green

exit 0