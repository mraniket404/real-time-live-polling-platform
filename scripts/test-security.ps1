$ErrorActionPreference = "Stop"

$baseUrl = "http://localhost:3001"
$authUrl = "$baseUrl/api/v1/auth"

$runId = [Guid]::NewGuid().ToString("N")

$results = @()

function Add-TestResult {
    param(
        [string]$TestId,
        [string]$Description,
        [string]$Expected,
        [string]$Actual,
        [bool]$Passed
    )

    $script:results += [PSCustomObject]@{
        ID = $TestId
        Test = $Description
        Expected = $Expected
        Actual = $Actual
        Result = $(if ($Passed) {
            "PASS"
        } else {
            "FAIL"
        })
    }
}

function Invoke-TestRequest {
    param(
        [string]$Uri,
        [string]$Method = "GET",
        [hashtable]$Headers = @{},
        [hashtable]$Body
    )

    try {
        $parameters = @{
            Uri = $Uri
            Method = $Method
            Headers = $Headers
            UseBasicParsing = $true
            TimeoutSec = 30
            ErrorAction = "Stop"
        }

        if ($null -ne $Body) {
            $json = $Body | ConvertTo-Json -Compress

            $parameters.ContentType =
                "application/json; charset=utf-8"

            $parameters.Body =
                [System.Text.Encoding]::UTF8.GetBytes($json)
        }

        $response = Invoke-WebRequest @parameters

        return [PSCustomObject]@{
            Status = [int]$response.StatusCode
            Headers = $response.Headers
        }
    }
    catch {
        if ($_.Exception.Response) {
            return [PSCustomObject]@{
                Status = [int]$_.Exception.Response.StatusCode
                Headers = $_.Exception.Response.Headers
            }
        }

        throw
    }
}

Write-Host "`nStarting Auth Service Security Tests..." `
    -ForegroundColor Cyan

# Verify server availability

$health = Invoke-TestRequest `
    -Uri "$baseUrl/health/live"

if ($health.Status -ne 200) {
    throw "Auth Service is not healthy."
}

# ========================================
# HELMET SECURITY HEADERS
# ========================================

Write-Host "`nTesting Helmet headers..." `
    -ForegroundColor Cyan

$contentTypeOptions =
    $health.Headers["X-Content-Type-Options"]

Add-TestResult `
    "SEC-01" `
    "X-Content-Type-Options" `
    "nosniff" `
    "$contentTypeOptions" `
    ($contentTypeOptions -eq "nosniff")

$frameOptions =
    $health.Headers["X-Frame-Options"]

Add-TestResult `
    "SEC-02" `
    "X-Frame-Options" `
    "SAMEORIGIN" `
    "$frameOptions" `
    ($frameOptions -eq "SAMEORIGIN")

$cspPresent = -not [string]::IsNullOrWhiteSpace(
    $health.Headers["Content-Security-Policy"]
)

Add-TestResult `
    "SEC-03" `
    "Content-Security-Policy" `
    "Present" `
    "$(if ($cspPresent) {'Present'} else {'Missing'})" `
    $cspPresent

$referrerPresent = -not [string]::IsNullOrWhiteSpace(
    $health.Headers["Referrer-Policy"]
)

Add-TestResult `
    "SEC-04" `
    "Referrer-Policy" `
    "Present" `
    "$(if ($referrerPresent) {'Present'} else {'Missing'})" `
    $referrerPresent

# ========================================
# CORS SECURITY
# ========================================

Write-Host "`nTesting CORS configuration..." `
    -ForegroundColor Cyan

$allowedOrigin = "http://localhost:5173"

$allowedResponse = Invoke-TestRequest `
    -Uri "$baseUrl/health/live" `
    -Headers @{
        Origin = $allowedOrigin
    }

$actualOrigin =
    $allowedResponse.Headers["Access-Control-Allow-Origin"]

Add-TestResult `
    "SEC-05" `
    "Allowed frontend origin" `
    $allowedOrigin `
    "$actualOrigin" `
    ($actualOrigin -eq $allowedOrigin)

$unknownResponse = Invoke-TestRequest `
    -Uri "$baseUrl/health/live" `
    -Headers @{
        Origin = "https://unknown.example"
    }

$unknownOrigin =
    $unknownResponse.Headers["Access-Control-Allow-Origin"]

$unknownBlocked = [string]::IsNullOrWhiteSpace(
    $unknownOrigin
)

Add-TestResult `
    "SEC-06" `
    "Unknown frontend origin" `
    "No access header" `
    "$(if ($unknownBlocked) {'No access header'} else {$unknownOrigin})" `
    $unknownBlocked

$preflight = Invoke-TestRequest `
    -Uri "$authUrl/me" `
    -Method "OPTIONS" `
    -Headers @{
        Origin = $allowedOrigin
        "Access-Control-Request-Method" = "GET"
        "Access-Control-Request-Headers" = "authorization"
    }

$preflightOrigin =
    $preflight.Headers["Access-Control-Allow-Origin"]

$preflightHeaders =
    $preflight.Headers["Access-Control-Allow-Headers"]

$preflightPassed = (
    $preflight.Status -eq 204 -and
    $preflightOrigin -eq $allowedOrigin -and
    "$preflightHeaders" -match "Authorization"
)

Add-TestResult `
    "SEC-07" `
    "CORS preflight request" `
    "204 with CORS headers" `
    "$($preflight.Status)" `
    $preflightPassed

# ========================================
# LOGIN RATE LIMITING
# ========================================

Write-Host "`nTesting login rate limiting..." `
    -ForegroundColor Cyan

$loginBody = @{
    email = "security-$runId@example.com"
    password = "IncorrectPassword@123"
}

$loginStatuses = @()

for ($i = 1; $i -le 5; $i++) {

    $response = Invoke-TestRequest `
        -Uri "$authUrl/login" `
        -Method "POST" `
        -Body $loginBody

    $loginStatuses += $response.Status

    Write-Host "Login request $i : HTTP $($response.Status)"
}

$unexpectedLoginStatuses = @(
    $loginStatuses | Where-Object { $_ -ne 401 }
)

Add-TestResult `
    "SEC-08" `
    "First five invalid login requests" `
    "401,401,401,401,401" `
    ($loginStatuses -join ",") `
    ($unexpectedLoginStatuses.Count -eq 0)

$blockedLogin = Invoke-TestRequest `
    -Uri "$authUrl/login" `
    -Method "POST" `
    -Body $loginBody

Add-TestResult `
    "SEC-09" `
    "Sixth login request" `
    "429" `
    "$($blockedLogin.Status)" `
    ($blockedLogin.Status -eq 429)

# ========================================
# REGISTRATION RATE LIMITING
# ========================================

Write-Host "`nTesting registration rate limiting..." `
    -ForegroundColor Cyan

$registrationBody = @{
    name = "Security Test"
    email = "invalid-email"
    password = "short"
}

$registrationStatuses = @()

for ($i = 1; $i -le 5; $i++) {

    $response = Invoke-TestRequest `
        -Uri "$authUrl/register" `
        -Method "POST" `
        -Body $registrationBody

    $registrationStatuses += $response.Status

    Write-Host "Registration request $i : HTTP $($response.Status)"
}

$unexpectedRegistrationStatuses = @(
    $registrationStatuses |
        Where-Object { $_ -ne 400 }
)

Add-TestResult `
    "SEC-10" `
    "First five invalid registration requests" `
    "400,400,400,400,400" `
    ($registrationStatuses -join ",") `
    ($unexpectedRegistrationStatuses.Count -eq 0)

$blockedRegistration = Invoke-TestRequest `
    -Uri "$authUrl/register" `
    -Method "POST" `
    -Body $registrationBody

Add-TestResult `
    "SEC-11" `
    "Sixth registration request" `
    "429" `
    "$($blockedRegistration.Status)" `
    ($blockedRegistration.Status -eq 429)

# ========================================
# HEALTH CHECK AVAILABILITY
# ========================================

$liveResponse = Invoke-TestRequest `
    -Uri "$baseUrl/health/live"

$readyResponse = Invoke-TestRequest `
    -Uri "$baseUrl/health/ready"

Add-TestResult `
    "SEC-12" `
    "Health checks during rate limiting" `
    "200,200" `
    "$($liveResponse.Status),$($readyResponse.Status)" `
    (
        $liveResponse.Status -eq 200 -and
        $readyResponse.Status -eq 200
    )

# ========================================
# RATE LIMIT RECOVERY
# ========================================

Write-Host "`nWaiting 65 seconds for rate limit reset..." `
    -ForegroundColor Yellow

for ($remaining = 65; $remaining -gt 0; $remaining--) {

    Write-Progress `
        -Activity "Rate Limit Recovery" `
        -Status "$remaining seconds remaining" `
        -PercentComplete (
            ((65 - $remaining) / 65) * 100
        )

    Start-Sleep -Seconds 1
}

Write-Progress `
    -Activity "Rate Limit Recovery" `
    -Completed

$recoveredLogin = Invoke-TestRequest `
    -Uri "$authUrl/login" `
    -Method "POST" `
    -Body $loginBody

Add-TestResult `
    "SEC-13" `
    "Login after rate limit reset" `
    "401" `
    "$($recoveredLogin.Status)" `
    ($recoveredLogin.Status -eq 401)

$recoveredRegistration = Invoke-TestRequest `
    -Uri "$authUrl/register" `
    -Method "POST" `
    -Body $registrationBody

Add-TestResult `
    "SEC-14" `
    "Registration after rate limit reset" `
    "400" `
    "$($recoveredRegistration.Status)" `
    ($recoveredRegistration.Status -eq 400)

# ========================================
# FINAL TEST REPORT
# ========================================

Write-Host "`n========================================" `
    -ForegroundColor Cyan

Write-Host " AUTH SERVICE SECURITY TEST REPORT" `
    -ForegroundColor Cyan

Write-Host "========================================" `
    -ForegroundColor Cyan

$results |
    Format-Table -AutoSize |
    Out-String -Width 220 |
    Write-Host

$passedCount = @(
    $results | Where-Object Result -eq "PASS"
).Count

$failed = @(
    $results | Where-Object Result -eq "FAIL"
)

$failedCount = $failed.Count

$successRate = [Math]::Round(
    ($passedCount / $results.Count) * 100,
    2
)

Write-Host "Total Tests  : $($results.Count)"
Write-Host "Passed       : $passedCount" `
    -ForegroundColor Green
Write-Host "Failed       : $failedCount"
Write-Host "Success Rate : $successRate%"
Write-Host "Test Run ID  : $runId"

if ($failedCount -gt 0) {

    Write-Host "`nFAILED TEST DETAILS" `
        -ForegroundColor Red

    $failed | Format-List

    exit 1
}

Write-Host "`nAll security tests passed successfully." `
    -ForegroundColor Green

exit 0