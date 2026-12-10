$ErrorActionPreference = "Stop"

$root = Split-Path -Parent $PSScriptRoot

$services = @(
    "auth-service",
    "session-service",
    "response-service"
)

$environmentKeys = @(
    "NODE_ENV",
    "SEED_ENABLED",
    "SEED_PASSWORD",
    "DB_HOST",
    "DB_PORT",
    "DB_NAME",
    "DB_SCHEMA",
    "DB_USERNAME",
    "DB_PASSWORD"
)

Write-Host "`n====================================" -ForegroundColor Cyan
Write-Host " Live Polling Platform - Database Seed"
Write-Host "====================================" -ForegroundColor Cyan

# Prevent inherited environment variables
# from overriding service .env files.

foreach ($key in $environmentKeys) {
    if (Test-Path "Env:$key") {
        throw "Unexpected environment override: $key. Clear it before seeding."
    }
}

# Verify Docker availability.

docker info --format "{{.ServerVersion}}"

if ($LASTEXITCODE -ne 0) {
    throw "Docker is not running."
}

# Verify PostgreSQL availability.

docker exec live-polling-postgres pg_isready `
    -U postgres `
    -d live_polling_db

if ($LASTEXITCODE -ne 0) {
    throw "Development PostgreSQL database is unavailable."
}

# Validate service directories and environment files.

foreach ($service in $services) {
    $servicePath = Join-Path $root "services/$service"

    if (-not (Test-Path "$servicePath/package.json")) {
        throw "Missing package.json: $service"
    }

    if (-not (Test-Path "$servicePath/.env")) {
        throw "Missing .env file: $service"
    }

    if (-not (Test-Path "$servicePath/src/database/seeds/seed.ts")) {
        throw "Missing seed script: $service"
    }
}

# Execute seeds in dependency order.

foreach ($service in $services) {
    $servicePath = Join-Path $root "services/$service"

    Write-Host "`n------------------------------------"
    Write-Host "Seeding: $service" -ForegroundColor Yellow
    Write-Host "------------------------------------"

    Push-Location $servicePath

    try {
        npm run seed

        if ($LASTEXITCODE -ne 0) {
            throw "Seed execution failed: $service"
        }

        Write-Host "$service seed completed." -ForegroundColor Green
    }
    finally {
        Pop-Location
    }
}

# Display database record counts.

Write-Host "`nDatabase record counts:" -ForegroundColor Cyan

$query = @"
SELECT 'users' AS table_name, COUNT(*) AS records FROM auth.users
UNION ALL
SELECT 'sessions', COUNT(*) FROM session.sessions
UNION ALL
SELECT 'polls', COUNT(*) FROM session.polls
UNION ALL
SELECT 'options', COUNT(*) FROM session.options
UNION ALL
SELECT 'session_participants', COUNT(*) FROM session.session_participants
UNION ALL
SELECT 'responses', COUNT(*) FROM response.responses
UNION ALL
SELECT 'response_options', COUNT(*) FROM response.response_options;
"@

docker exec live-polling-postgres psql `
    -X `
    -v ON_ERROR_STOP=1 `
    -U postgres `
    -d live_polling_db `
    -c $query

if ($LASTEXITCODE -ne 0) {
    throw "Database verification query failed."
}

Write-Host "`n====================================" -ForegroundColor Green
Write-Host " All seed scripts completed successfully."
Write-Host "====================================" -ForegroundColor Green