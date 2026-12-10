$ErrorActionPreference = "Stop"

$root = Split-Path -Parent $PSScriptRoot

$container = "live-polling-postgres-test"
$database = "live_polling_test_db"

$environmentKeys = @(
    "NODE_ENV",
    "DB_HOST",
    "DB_PORT",
    "DB_NAME",
    "DB_SCHEMA",
    "DB_USERNAME",
    "DB_PASSWORD"
)

foreach ($key in $environmentKeys) {
    if (Test-Path "Env:$key") {
        throw "Existing environment variable: $key. Use a fresh terminal."
    }
}

# Verify PostgreSQL test database

docker exec $container pg_isready `
    -U postgres `
    -d $database

if ($LASTEXITCODE -ne 0) {
    throw "Test PostgreSQL database is unavailable."
}

# Load test credentials

$testEnvFile = Join-Path $root ".env.test"

if (-not (Test-Path $testEnvFile)) {
    throw ".env.test file not found."
}

$testConfig = @{}

foreach ($line in Get-Content $testEnvFile) {
    if ($line -match '^\s*([A-Za-z_][A-Za-z0-9_]*)=(.*)$') {
        $testConfig[$Matches[1]] = $Matches[2].Trim()
    }
}

$requiredKeys = @(
    "AUTH_DB_PASSWORD",
    "SESSION_DB_PASSWORD",
    "RESPONSE_DB_PASSWORD"
)

foreach ($key in $requiredKeys) {
    if (
        -not $testConfig.ContainsKey($key) -or
        [string]::IsNullOrWhiteSpace($testConfig[$key])
    ) {
        throw "Missing test configuration: $key"
    }
}

$services = @(
    @{
        Name = "auth-service"
        Schema = "auth"
        Username = "auth_user"
        Password = $testConfig["AUTH_DB_PASSWORD"]
    },
    @{
        Name = "session-service"
        Schema = "session"
        Username = "session_service_user"
        Password = $testConfig["SESSION_DB_PASSWORD"]
    },
    @{
        Name = "response-service"
        Schema = "response"
        Username = "response_user"
        Password = $testConfig["RESPONSE_DB_PASSWORD"]
    }
)

try {

    $env:NODE_ENV = "test"
    $env:DB_HOST = "127.0.0.1"
    $env:DB_PORT = "5433"
    $env:DB_NAME = $database

    foreach ($service in $services) {

        $env:DB_SCHEMA = $service.Schema
        $env:DB_USERNAME = $service.Username
        $env:DB_PASSWORD = $service.Password

        $servicePath = Join-Path `
            $root "services/$($service.Name)"

        Write-Host ""
        Write-Host "Testing $($service.Name)" `
            -ForegroundColor Cyan

        Push-Location $servicePath -ErrorAction Stop

        try {

            npm run test:e2e -- --runInBand --no-cache

            if ($LASTEXITCODE -ne 0) {
                throw "E2E tests failed: $($service.Name)"
            }

        }
        finally {
            Pop-Location
        }

        Write-Host "$($service.Name) E2E tests passed." `
            -ForegroundColor Green
    }

}
finally {

    foreach ($key in $environmentKeys) {
        Remove-Item "Env:$key" `
            -ErrorAction SilentlyContinue
    }

}

Write-Host ""
Write-Host "All service E2E test suites passed." `
    -ForegroundColor Green