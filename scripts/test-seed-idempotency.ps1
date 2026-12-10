$ErrorActionPreference = "Stop"

$root = Split-Path -Parent $PSScriptRoot

$container = "live-polling-postgres-test"
$database = "live_polling_test_db"

$services = @(
    @{
        Name = "auth-service"
        Schema = "auth"
        Username = "auth_user"
        PasswordKey = "AUTH_DB_PASSWORD"
    },
    @{
        Name = "session-service"
        Schema = "session"
        Username = "session_service_user"
        PasswordKey = "SESSION_DB_PASSWORD"
    },
    @{
        Name = "response-service"
        Schema = "response"
        Username = "response_user"
        PasswordKey = "RESPONSE_DB_PASSWORD"
    }
)

$envKeys = @(
    "NODE_ENV",
    "DB_HOST",
    "DB_PORT",
    "DB_NAME",
    "DB_SCHEMA",
    "DB_USERNAME",
    "DB_PASSWORD",
    "SEED_ENABLED",
    "SEED_PASSWORD"
)

$originalEnv = @{}
$exitCode = 1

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

function Invoke-Query {
    param([string]$Sql)

    $result = docker exec $container psql `
        -X -q -A -t `
        -v ON_ERROR_STOP=1 `
        -U postgres `
        -d $database `
        -c $Sql

    Assert-ExitCode $LASTEXITCODE "SQL query failed."

    return $result
}

function Get-DatabaseSnapshot {

    $sql = @"
BEGIN TRANSACTION ISOLATION LEVEL REPEATABLE READ READ ONLY;

SELECT
    'auth.users',
    COUNT(*),
    MD5(COALESCE(
        STRING_AGG(TO_JSONB(t)::text, '|' ORDER BY id),
        ''
    ))
FROM auth.users t

UNION ALL

SELECT
    'session.sessions',
    COUNT(*),
    MD5(COALESCE(
        STRING_AGG(TO_JSONB(t)::text, '|' ORDER BY id),
        ''
    ))
FROM session.sessions t

UNION ALL

SELECT
    'session.polls',
    COUNT(*),
    MD5(COALESCE(
        STRING_AGG(TO_JSONB(t)::text, '|' ORDER BY id),
        ''
    ))
FROM session.polls t

UNION ALL

SELECT
    'session.options',
    COUNT(*),
    MD5(COALESCE(
        STRING_AGG(TO_JSONB(t)::text, '|' ORDER BY id),
        ''
    ))
FROM session.options t

UNION ALL

SELECT
    'session.session_participants',
    COUNT(*),
    MD5(COALESCE(
        STRING_AGG(TO_JSONB(t)::text, '|' ORDER BY id),
        ''
    ))
FROM session.session_participants t

UNION ALL

SELECT
    'response.responses',
    COUNT(*),
    MD5(COALESCE(
        STRING_AGG(TO_JSONB(t)::text, '|' ORDER BY id),
        ''
    ))
FROM response.responses t

UNION ALL

SELECT
    'response.response_options',
    COUNT(*),
    MD5(COALESCE(
        STRING_AGG(
            TO_JSONB(t)::text,
            '|' ORDER BY response_id, option_id
        ),
        ''
    ))
FROM response.response_options t

ORDER BY 1;

COMMIT;
"@

    $snapshot = @(Invoke-Query $sql)

    if ($snapshot.Count -ne 7) {
        throw "Unexpected snapshot row count."
    }

    return ($snapshot -join "`n")
}

function Invoke-Seed {

    foreach ($service in $services) {

        $env:NODE_ENV = "development"
        $env:DB_HOST = "127.0.0.1"
        $env:DB_PORT = "5433"
        $env:DB_NAME = $database
        $env:DB_SCHEMA = $service.Schema
        $env:DB_USERNAME = $service.Username
        $env:DB_PASSWORD = $config[$service.PasswordKey]
        $env:SEED_ENABLED = "true"
        $env:SEED_PASSWORD = "LocalTestPassword@2026"

        Write-Host ""
        Write-Host "Seeding $($service.Name)" `
            -ForegroundColor Cyan

        Push-Location (
            Join-Path $root "services/$($service.Name)"
        ) -ErrorAction Stop

        try {

            npm.cmd run seed

            Assert-ExitCode `
                $LASTEXITCODE `
                "Seed failed for $($service.Name)."

        }
        finally {
            Pop-Location
        }
    }
}

function Test-SeedIntegrity {

    $sqlPath = Join-Path `
        $root `
        "database/tests/verify-seed.sql"

    Get-Content $sqlPath -Raw |
        docker exec -i $container psql `
            -X `
            -v ON_ERROR_STOP=1 `
            -U postgres `
            -d $database

    Assert-ExitCode `
        $LASTEXITCODE `
        "Seed integrity verification failed."
}

try {

    Write-Host "SEED IDEMPOTENCY TESTING STARTED" `
        -ForegroundColor Cyan

    # Check isolated test database.

    docker exec $container pg_isready `
        -U postgres `
        -d $database

    Assert-ExitCode `
        $LASTEXITCODE `
        "Test database is unavailable."

    $actualDatabase = Invoke-Query `
        "SELECT current_database();"

    if ($actualDatabase -ne $database) {
        throw "Incorrect database selected."
    }

    # Load local test credentials.

    $config = @{}

    $envPath = Join-Path $root ".env.test"

    if (-not (Test-Path $envPath)) {
        throw ".env.test file is missing."
    }

    foreach ($line in Get-Content $envPath) {

        if ($line -match '^\s*([A-Za-z_][A-Za-z0-9_]*)=(.*)$') {

            $config[$matches[1]] = $matches[2].Trim()
        }
    }

    foreach ($service in $services) {

        if (
            -not $config.ContainsKey($service.PasswordKey) -or
            [string]::IsNullOrWhiteSpace(
                $config[$service.PasswordKey]
            )
        ) {
            throw "Missing test credential: $($service.PasswordKey)"
        }
    }

    # TEST 01: Establish valid baseline.

    Write-Host "`nSI-01: BASELINE VERIFICATION" `
        -ForegroundColor Yellow

    Invoke-Seed

    Test-SeedIntegrity

    $baseline = Get-DatabaseSnapshot

    Write-Host "SI-01 PASS" -ForegroundColor Green

    # TEST 02: Execute seed again.

    Write-Host "`nSI-02: SECOND SEED EXECUTION" `
        -ForegroundColor Yellow

    Invoke-Seed

    $secondSnapshot = Get-DatabaseSnapshot

    if ($baseline -cne $secondSnapshot) {
        throw "Database changed after second seed execution."
    }

    Write-Host "SI-02 PASS" -ForegroundColor Green

    # TEST 03: Execute seed a third time.

    Write-Host "`nSI-03: THIRD SEED EXECUTION" `
        -ForegroundColor Yellow

    Invoke-Seed

    $thirdSnapshot = Get-DatabaseSnapshot

    if ($baseline -cne $thirdSnapshot) {
        throw "Database changed after third seed execution."
    }

    Write-Host "SI-03 PASS" -ForegroundColor Green

    # TEST 04: Verify final seed integrity.

    Write-Host "`nSI-04: FINAL INTEGRITY CHECK" `
        -ForegroundColor Yellow

    Test-SeedIntegrity

    Write-Host "SI-04 PASS" -ForegroundColor Green

    Write-Host ""
    Write-Host "ALL FOUR SEED IDEMPOTENCY TEST GROUPS PASSED" `
        -ForegroundColor Green

    $exitCode = 0
}
catch {

    Write-Host ""
    Write-Host "SEED IDEMPOTENCY TESTING FAILED" `
        -ForegroundColor Red

    Write-Host $_.Exception.Message `
        -ForegroundColor Red

    $exitCode = 1
}
finally {

    foreach ($key in $envKeys) {

        [Environment]::SetEnvironmentVariable(
            $key,
            $originalEnv[$key],
            "Process"
        )
    }
}

exit $exitCode