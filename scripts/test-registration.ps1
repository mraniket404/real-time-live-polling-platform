$ErrorActionPreference = "Stop"

$baseUrl = "http://localhost:3001/api/v1/auth"

$runId = [Guid]::NewGuid().ToString("N")

$email = "security-test-$runId@example.com"

$password = "ExamplePassword@123"

$results = @()

function Test-Registration {
    param(
        [string]$TestId,
        [string]$Description,
        [hashtable]$Body,
        [int]$ExpectedStatus
    )

    $actualStatus = 0
    $response = $null

    try {
        $jsonBody = $Body | ConvertTo-Json -Compress

$utf8Body = [System.Text.Encoding]::UTF8.GetBytes(
    $jsonBody
)

$response = Invoke-WebRequest `
    -Uri "$baseUrl/register" `
    -Method POST `
    -ContentType "application/json; charset=utf-8" `
    -Body $utf8Body `
    -UseBasicParsing

        $actualStatus = [int]$response.StatusCode
    }
    catch {
        if ($_.Exception.Response) {
            $actualStatus = [int]$_.Exception.Response.StatusCode
        }
    }

    $passed = $actualStatus -eq $ExpectedStatus

    if ($passed -and $actualStatus -eq 201) {
        $data = $response.Content | ConvertFrom-Json

        $allowedFields = @(
            "id",
            "name",
            "email",
            "role"
        )

        $actualFields = @(
            $data.PSObject.Properties.Name
        )

        $extraFields = @(
            $actualFields |
                Where-Object { $_ -notin $allowedFields }
        )

        $passed = (
            $extraFields.Count -eq 0 -and
            $actualFields.Count -eq 4 -and
            $data.role -eq "PARTICIPANT" -and
            $data.email -eq $Body.email.Trim().ToLowerInvariant() -and
            $data.name -ceq $Body.name.Trim()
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

$results += Test-Registration `
    -TestId "REG-01" `
    -Description "Valid registration" `
    -Body @{
        name = "Security Test"
        email = $email
        password = $password
    } `
    -ExpectedStatus 201

$results += Test-Registration `
    -TestId "REG-02" `
    -Description "Duplicate email" `
    -Body @{
        name = "Duplicate User"
        email = $email
        password = $password
    } `
    -ExpectedStatus 409

$results += Test-Registration `
    -TestId "REG-03" `
    -Description "Invalid email" `
    -Body @{
        name = "Test User"
        email = "invalid-email"
        password = $password
    } `
    -ExpectedStatus 400

$results += Test-Registration `
    -TestId "REG-04" `
    -Description "Empty name" `
    -Body @{
        name = " "
        email = "empty-$runId@example.com"
        password = $password
    } `
    -ExpectedStatus 400

$results += Test-Registration `
    -TestId "REG-05" `
    -Description "Short password" `
    -Body @{
        name = "Test User"
        email = "short-$runId@example.com"
        password = "abc"
    } `
    -ExpectedStatus 400

$results += Test-Registration `
    -TestId "REG-06" `
    -Description "Password over 72 bytes" `
    -Body @{
        name = "Test User"
        email = "long-$runId@example.com"
        password = ("a" * 73)
    } `
    -ExpectedStatus 400

$results += Test-Registration `
    -TestId "REG-07" `
    -Description "Unicode password over 72 bytes" `
    -Body @{
        name = "Test User"
        email = "unicode-$runId@example.com"
        password = ([string][char]0x20AC * 25)
    } `
    -ExpectedStatus 400

$results += Test-Registration `
    -TestId "REG-08" `
    -Description "ADMIN role injection" `
    -Body @{
        name = "Test User"
        email = "admin-$runId@example.com"
        password = $password
        role = "ADMIN"
    } `
    -ExpectedStatus 400

$results += Test-Registration `
    -TestId "REG-09" `
    -Description "HOST role injection" `
    -Body @{
        name = "Test User"
        email = "host-$runId@example.com"
        password = $password
        role = "HOST"
    } `
    -ExpectedStatus 400

$results += Test-Registration `
    -TestId "REG-10" `
    -Description "Missing password" `
    -Body @{
        name = "Test User"
        email = "missing-$runId@example.com"
    } `
    -ExpectedStatus 400

$results += Test-Registration `
    -TestId "REG-11" `
    -Description "Email and name normalization" `
    -Body @{
        name = "  Normalized User  "
        email = "  NORMALIZED-$runId@EXAMPLE.COM  "
        password = $password
    } `
    -ExpectedStatus 201

$results += Test-Registration `
    -TestId "REG-12" `
    -Description "Case-insensitive duplicate email" `
    -Body @{
        name = "Duplicate User"
        email = $email.ToUpperInvariant()
        password = $password
    } `
    -ExpectedStatus 409

Write-Host "`nREGISTRATION SECURITY REPORT" `
    -ForegroundColor Cyan

$results | Format-Table -AutoSize |
    Out-String -Width 200 |
    Write-Host

Write-Host "`nFAILED TEST DETAILS" -ForegroundColor Red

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