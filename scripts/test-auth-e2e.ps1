
$ErrorActionPreference = "Stop"

$root = Split-Path -Parent $PSScriptRoot

$servicePath = Join-Path `
    $root "services/auth-service"

$testEnvPath = Join-Path `
    $root ".env.test"

$containerName = "live-polling-postgres-test"

$environmentKeys = @(
    "NODE_ENV",
    "DB_HOST",
    "DB_PORT",
    "DB_NAME",
    "DB_SCHEMA",
    "DB_USERNAME",
    "DB_PASSWORD",
    "RATE_LIMIT_TTL",
    "RATE_LIMIT_MAX",
    "AUTH_LOGIN_RATE_LIMIT",
    "AUTH_REGISTER_RATE_LIMIT",
    "JWT_PRIVATE_KEY_PATH",
    "JWT_PUBLIC_KEY_PATH",
    "JWT_ACCESS_TOKEN_TTL",
    "JWT_ISSUER",
    "JWT_AUDIENCE"
)

foreach ($key in $environmentKeys) {
    if (Test-Path "Env:$key") {
        throw "Inherited environment variable detected: $key"
    }
}

if (-not (Test-Path $testEnvPath)) {
    throw "Missing .env.test file"
}

docker info --format '{{.ServerVersion}}' | Out-Null

if ($LASTEXITCODE -ne 0) {
    throw "Docker Engine is unavailable"
}

docker exec $containerName pg_isready `
    -U postgres `
    -d live_polling_test_db

if ($LASTEXITCODE -ne 0) {
    throw "Isolated PostgreSQL test database is unavailable"
}

$config = @{}

Get-Content $testEnvPath | ForEach-Object {
    if ($_ -match '^\s*([A-Za-z_][A-Za-z0-9_]*)=(.*)$') {
        $config[$Matches[1]] = $Matches[2].Trim()
    }
}

if (-not $config["AUTH_DB_PASSWORD"]) {
    throw "AUTH_DB_PASSWORD is missing from .env.test"
}

Push-Location $servicePath

try {
    node scripts/generate-test-jwt-keys.cjs

    if ($LASTEXITCODE -ne 0) {
        throw "Test JWT key generation failed"
    }

    $env:NODE_ENV = "test"

    $env:DB_HOST = "127.0.0.1"
    $env:DB_PORT = "5433"
    $env:DB_NAME = "live_polling_test_db"
    $env:DB_SCHEMA = "auth"
    $env:DB_USERNAME = "auth_user"
    $env:DB_PASSWORD = $config["AUTH_DB_PASSWORD"]

    $env:RATE_LIMIT_TTL = "60000"
    $env:RATE_LIMIT_MAX = "1000"
    $env:AUTH_LOGIN_RATE_LIMIT = "1000"
    $env:AUTH_REGISTER_RATE_LIMIT = "1000"

    $env:JWT_PRIVATE_KEY_PATH = "keys/test/private.pem"
    $env:JWT_PUBLIC_KEY_PATH = "keys/test/public.pem"

    $env:JWT_ACCESS_TOKEN_TTL = "900"
    $env:JWT_ISSUER = "live-polling-auth"
    $env:JWT_AUDIENCE = "live-polling-platform"

    Write-Host ""
    Write-Host "Running Auth Service E2E tests..." `
        -ForegroundColor Cyan

    npm run test:e2e -- --runInBand --no-cache

    if ($LASTEXITCODE -ne 0) {
        throw "Auth E2E tests failed"
    }

    Write-Host ""
    Write-Host "All Auth E2E tests passed." `
        -ForegroundColor Green
}
finally {
    foreach ($key in $environmentKeys) {
        Remove-Item "Env:$key" `
            -ErrorAction SilentlyContinue
    }

    Pop-Location
}
