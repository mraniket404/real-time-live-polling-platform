$ErrorActionPreference = "Stop"

$root = Split-Path -Parent $PSScriptRoot

$container = "live-polling-postgres-migration-test"
$database = "live_polling_test_db"
$port = "5434"

$createdContainer = $false
$exitCode = 1

$services = @(
    @{
        Name = "auth-service"
        Schema = "auth"
        Username = "auth_user"
        Password = "migration_test_auth_2026"
        Count = 2
    },
    @{
        Name = "session-service"
        Schema = "session"
        Username = "session_service_user"
        Password = "migration_test_session_2026"
        Count = 3
    },
    @{
        Name = "response-service"
        Schema = "response"
        Username = "response_user"
        Password = "migration_test_response_2026"
        Count = 2
    }
)

$envKeys = @(
    "NODE_ENV",
    "DB_HOST",
    "DB_PORT",
    "DB_NAME",
    "DB_SCHEMA",
    "DB_USERNAME",
    "DB_PASSWORD"
)

$originalEnv = @{}

foreach ($key in $envKeys) {
    $originalEnv[$key] = [Environment]::GetEnvironmentVariable(
        $key,
        "Process"
    )
}

function Assert-ExitCode {
    param(
        [int]$Code,
        [string]$Message
    )

    if ($Code -ne 0) {
        throw "$Message Exit code: $Code"
    }
}

function Invoke-Migration {
    param(
        [hashtable]$Service,
        [string]$Command
    )

    $env:NODE_ENV = "development"
    $env:DB_HOST = "127.0.0.1"
    $env:DB_PORT = $port
    $env:DB_NAME = $database
    $env:DB_SCHEMA = $Service.Schema
    $env:DB_USERNAME = $Service.Username
    $env:DB_PASSWORD = $Service.Password

    Write-Host ""
    Write-Host "$($Service.Name): $Command" `
        -ForegroundColor Cyan

    Push-Location (
        Join-Path $root "services/$($Service.Name)"
    ) -ErrorAction Stop

    try {
        npm.cmd run $Command

        Assert-ExitCode `
            $LASTEXITCODE `
            "Migration command failed."
    }
    finally {
        Pop-Location
    }
}

function Invoke-Query {
    param([string]$Sql)

    $result = docker exec $container psql `
        -X -q -A -t `
        -v ON_ERROR_STOP=1 `
        -U postgres `
        -d $database `
        -c $Sql

    Assert-ExitCode `
        $LASTEXITCODE `
        "Database query failed."

    return $result
}

function Assert-MigrationState {
    param(
        [bool]$Applied
    )

    foreach ($service in $services) {

        $schema = $service.Schema

        $actual = [int](Invoke-Query `
            "SELECT COUNT(*) FROM $schema.typeorm_migrations;")

        $expected = 0

        if ($Applied) {
            $expected = $service.Count
        }

        if ($actual -ne $expected) {
            throw "Unexpected migration count in $schema"
        }

        Write-Host "$schema migrations: $actual" `
            -ForegroundColor Green
    }

    $tables = [int](Invoke-Query @"
SELECT COUNT(*)
FROM pg_tables
WHERE schemaname IN ('auth', 'session', 'response')
AND tablename <> 'typeorm_migrations';
"@)

    $expectedTables = 0

    if ($Applied) {
        $expectedTables = 7
    }

    if ($tables -ne $expectedTables) {
        throw "Unexpected business table count: $tables"
    }

    Write-Host "Business tables: $tables" `
        -ForegroundColor Green
}

try {

    Write-Host "MIGRATION VERIFICATION STARTED" `
        -ForegroundColor Cyan

    # Prevent accidental reuse of an existing container.

    $existing = docker ps -a `
        --filter "name=^/${container}$" `
        --format "{{.Names}}"

    Assert-ExitCode `
        $LASTEXITCODE `
        "Unable to inspect Docker containers."

    if ($existing) {
        throw "Migration test container already exists."
    }

    $initPath = (
        Resolve-Path (
            Join-Path $root "database/init"
        )
    ).Path

    # Create an isolated PostgreSQL container.

    docker run -d `
        --name $container `
        -e "POSTGRES_DB=$database" `
        -e "POSTGRES_USER=postgres" `
        -e "POSTGRES_PASSWORD=migration_test_admin_2026" `
        -e "AUTH_DB_PASSWORD=migration_test_auth_2026" `
        -e "SESSION_DB_PASSWORD=migration_test_session_2026" `
        -e "RESPONSE_DB_PASSWORD=migration_test_response_2026" `
        -p "127.0.0.1:${port}:5432" `
        --mount "type=bind,source=$initPath,target=/docker-entrypoint-initdb.d,readonly" `
        postgres:17

    Assert-ExitCode `
        $LASTEXITCODE `
        "Unable to create migration test container."

    $createdContainer = $true

    # Wait for PostgreSQL initialization.

    $ready = $false

    for ($attempt = 1; $attempt -le 60; $attempt++) {

        docker exec $container pg_isready `
            -h 127.0.0.1 `
            -U postgres `
            -d $database

        if ($LASTEXITCODE -eq 0) {
            $ready = $true
            break
        }

        Start-Sleep -Seconds 2
    }

    if (-not $ready) {
        throw "PostgreSQL initialization timed out."
    }

    # Confirm all three schemas exist.

    $schemas = [int](Invoke-Query @"
SELECT COUNT(*)
FROM information_schema.schemata
WHERE schema_name IN ('auth', 'session', 'response');
"@)

    if ($schemas -ne 3) {
        throw "Database initialization is incomplete."
    }

    # TEST 01: Apply all migrations.

    Write-Host "`nMT-01: APPLY MIGRATIONS" `
        -ForegroundColor Yellow

    foreach ($service in $services) {
        Invoke-Migration $service "migration:run"
    }

    Assert-MigrationState $true

    Write-Host "MT-01 PASS" -ForegroundColor Green

    # TEST 02: Rollback in reverse dependency order.

    Write-Host "`nMT-02: ROLLBACK MIGRATIONS" `
        -ForegroundColor Yellow

    for ($i = $services.Count - 1; $i -ge 0; $i--) {

        $service = $services[$i]

        for ($j = 0; $j -lt $service.Count; $j++) {
            Invoke-Migration $service "migration:revert"
        }
    }

    Assert-MigrationState $false

    Write-Host "MT-02 PASS" -ForegroundColor Green

    # TEST 03: Reapply migrations.

    Write-Host "`nMT-03: REAPPLY MIGRATIONS" `
        -ForegroundColor Yellow

    foreach ($service in $services) {
        Invoke-Migration $service "migration:run"
    }

    Assert-MigrationState $true

    Write-Host "MT-03 PASS" -ForegroundColor Green

    # TEST 04: Repeated migration execution.

    Write-Host "`nMT-04: REPEATED MIGRATION RUN" `
        -ForegroundColor Yellow

    foreach ($service in $services) {
        Invoke-Migration $service "migration:run"
    }

    Assert-MigrationState $true

    Write-Host "MT-04 PASS" -ForegroundColor Green

    # TEST 05: Verify final database constraints.

    Write-Host "`nMT-05: FINAL CONSTRAINT VERIFICATION" `
        -ForegroundColor Yellow

    $foreignKeys = [int](Invoke-Query @"
SELECT COUNT(*)
FROM pg_constraint c
JOIN pg_namespace n
ON n.oid = c.connamespace
WHERE c.contype = 'f'
AND n.nspname IN ('auth', 'session', 'response');
"@)

    $indexes = [int](Invoke-Query @"
SELECT COUNT(*)
FROM pg_indexes
WHERE schemaname IN ('auth', 'session', 'response')
AND tablename <> 'typeorm_migrations';
"@)

    if ($foreignKeys -ne 9) {
        throw "Expected 9 foreign keys. Found: $foreignKeys"
    }

    if ($indexes -ne 18) {
        throw "Expected 18 indexes. Found: $indexes"
    }

    Write-Host "Foreign Keys: $foreignKeys"
    Write-Host "Business Indexes: $indexes"

    Write-Host "MT-05 PASS" -ForegroundColor Green

    Write-Host ""
    Write-Host "ALL FIVE MIGRATION TEST GROUPS PASSED" `
        -ForegroundColor Green

    $exitCode = 0
}
catch {

    Write-Host ""
    Write-Host "MIGRATION VERIFICATION FAILED" `
        -ForegroundColor Red

    Write-Host $_.Exception.Message `
        -ForegroundColor Red

    $exitCode = 1
}
finally {

    # Restore original environment variables.

    foreach ($key in $envKeys) {

        [Environment]::SetEnvironmentVariable(
            $key,
            $originalEnv[$key],
            "Process"
        )
    }

    # Remove only the disposable container created here.

    if ($createdContainer) {

        Write-Host "`nCleaning migration test container..."

        docker rm -f -v $container

        if ($LASTEXITCODE -ne 0) {
            Write-Host "Container cleanup failed." `
                -ForegroundColor Red

            $exitCode = 1
        }
    }
}

exit $exitCode