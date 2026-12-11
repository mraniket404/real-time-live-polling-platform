$ErrorActionPreference = "Stop"

$baseUrl = "http://localhost:3001/api/v1/auth"
$runId = [Guid]::NewGuid().ToString("N")
$email = "login-test-$runId@example.com"
$password = "ExamplePassword@123"

$results = @()

function Invoke-AuthRequest {
    param(
        [string]$Endpoint,
        [hashtable]$Body
    )

    $jsonBody = $Body | ConvertTo-Json -Compress

    $utf8Body = [System.Text.Encoding]::UTF8.GetBytes(
        $jsonBody
    )

    try {
        $response = Invoke-WebRequest `
            -Uri "$baseUrl/$Endpoint" `
            -Method POST `
            -ContentType "application/json; charset=utf-8" `
            -Body $utf8Body `
            -UseBasicParsing `
            -TimeoutSec 30

        return [PSCustomObject]@{
            Status = [int]$response.StatusCode
            Data = ($response.Content | ConvertFrom-Json)
        }
    }
    catch {
        if ($_.Exception.Response) {
            return [PSCustomObject]@{
                Status = [int]$_.Exception.Response.StatusCode
                Data = $null
            }
        }

        throw
    }
}

$registration = Invoke-AuthRequest `
    -Endpoint "register" `
    -Body @{
        name = "Login Test User"
        email = $email
        password = $password
    }

if ($registration.Status -ne 201) {
    throw "Test account registration failed."
}

function Test-Login {
    param(
        [string]$TestId,
        [string]$Description,
        [hashtable]$Body,
        [int]$ExpectedStatus
    )

    $response = Invoke-AuthRequest `
        -Endpoint "login" `
        -Body $Body

    $passed = $response.Status -eq $ExpectedStatus

    if ($passed -and $ExpectedStatus -eq 200) {
        $data = $response.Data

        $fields = @($data.PSObject.Properties.Name)

        $extraFields = @(
            $fields | Where-Object {
                $_ -notin @("id", "name", "email", "role")
            }
        )

        $passed = (
            $fields.Count -eq 4 -and
            $extraFields.Count -eq 0 -and
            $data.email -ceq $email -and
            $data.role -ceq "PARTICIPANT" -and
            $data.id -eq $registration.Data.id -and
            $data.name -ceq "Login Test User"
        )
    }

    return [PSCustomObject]@{
        ID = $TestId
        Test = $Description
        Expected = $ExpectedStatus
        Actual = $response.Status
        Result = $(if ($passed) {
            "PASS"
        } else {
            "FAIL"
        })
    }
}

$results += Test-Login "LOG-01" "Valid credentials" @{
    email = $email
    password = $password
} 200

$results += Test-Login "LOG-02" "Incorrect password" @{
    email = $email
    password = "WrongPassword@123"
} 401

$results += Test-Login "LOG-03" "Unknown email" @{
    email = "unknown-$runId@example.com"
    password = $password
} 401

$results += Test-Login "LOG-04" "Invalid email" @{
    email = "invalid-email"
    password = $password
} 400

$results += Test-Login "LOG-05" "Missing password" @{
    email = $email
} 400

$results += Test-Login "LOG-06" "Empty password" @{
    email = $email
    password = ""
} 400

$results += Test-Login "LOG-07" "Email normalization" @{
    email = "  $($email.ToUpperInvariant())  "
    password = $password
} 200

$results += Test-Login "LOG-08" "Password case sensitivity" @{
    email = $email
    password = $password.ToLowerInvariant()
} 401

$results += Test-Login "LOG-09" "Password over 72 bytes" @{
    email = $email
    password = ("a" * 73)
} 400

$results += Test-Login "LOG-10" "Unicode password over 72 bytes" @{
    email = $email
    password = ([string][char]0x20AC * 25)
} 400

$results += Test-Login "LOG-11" "Role injection" @{
    email = $email
    password = $password
    role = "ADMIN"
} 400

$results += Test-Login "LOG-12" "Password whitespace sensitivity" @{
    email = $email
    password = "$password "
} 401

Write-Host "`nLOGIN SECURITY REPORT" `
    -ForegroundColor Cyan

$results |
    Format-Table -AutoSize |
    Out-String -Width 200 |
    Write-Host

Write-Host "`nFAILED TEST DETAILS" `
    -ForegroundColor Red

$results |
    Where-Object Result -eq "FAIL" |
    Format-List ID, Test, Expected, Actual, Result

$passedCount = @(
    $results | Where-Object Result -eq "PASS"
).Count

Write-Host "`nPassed: $passedCount/$($results.Count)"
Write-Host "Test Run ID: $runId"

if ($passedCount -ne $results.Count) {
    exit 1
}

exit 0