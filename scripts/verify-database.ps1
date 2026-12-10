$ErrorActionPreference = "Stop"

$root = Split-Path -Parent $PSScriptRoot

$container = "live-polling-postgres-test"
$database = "live_polling_test_db"

$startedAt = Get-Date

$services = @(
    "auth-service",
    "session-service",
    "response-service"
)

$passedChecks = New-Object `
    'System.Collections.Generic.List[string]'


# ========================================
# HELPER FUNCTIONS
# ========================================

function Write-Section {

    param([string]$Title)

    Write-Host ""
    Write-Host "========================================"
    Write-Host $Title -ForegroundColor Cyan
    Write-Host "========================================"

}


function Assert-ExitCode {

    param(
        [int]$ExitCode,
        [string]$Message
    )

    if ($ExitCode -ne 0) {
        throw "$Message Exit code: $ExitCode"
    }

}


function Add-PassedCheck {

    param([string]$Name)

    $passedChecks.Add($Name)

    Write-Host "PASS: $Name" -ForegroundColor Green

}


function Invoke-DatabaseQuery {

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


function Invoke-SqlTest {

    param(
        [string]$FileName,
        [string]$TestName
    )

    $filePath = Join-Path `
        $root "database/tests/$FileName"

    if (-not (Test-Path $filePath -PathType Leaf)) {
        throw "Missing SQL file: $filePath"
    }

    Write-Section $TestName

    Get-Content $filePath -Raw |
        docker exec -i $container psql `
            -X `
            -v ON_ERROR_STOP=1 `
            -U postgres `
            -d $database

    Assert-ExitCode `
        $LASTEXITCODE `
        "$TestName failed."

    Add-PassedCheck $TestName

}


# ========================================
# MAIN VERIFICATION
# ========================================

try {

    # CHECK 01: Required project files

    Write-Section "Required Project Files"

    $requiredFiles = @(
        "compose.yaml",
        ".env.example",
        ".env.test",
        "database/init/01-initialize-database.sh",
        "database/tests/verify-seed.sql",
        "database/tests/01-primary-key-tests.sql",
        "database/tests/02-foreign-key-tests.sql",
        "database/tests/03-unique-constraint-tests.sql",
        "database/tests/04-check-constraint-tests.sql",
        "database/tests/05-permission-tests.sql",
        "database/tests/06-transaction-tests.sql",
        "database/tests/07-index-analysis.sql",
        "database/tests/08-concurrency-tests.ps1",
        "scripts/seed.ps1",
        "scripts/test-seed-idempotency.ps1",
        "scripts/test-e2e.ps1"
    )

    foreach ($file in $requiredFiles) {

        $path = Join-Path $root $file

        if (-not (Test-Path $path -PathType Leaf)) {
            throw "Required file missing: $file"
        }

        if ((Get-Item $path).Length -eq 0) {
            throw "Required file is empty: $file"
        }

        Write-Host "Found: $file"

    }

    Add-PassedCheck "Required project files"


    # CHECK 02: Docker availability

    Write-Section "Docker Availability"

    docker info --format '{{.ServerVersion}}'

    Assert-ExitCode `
        $LASTEXITCODE `
        "Docker Engine is unavailable."

    Add-PassedCheck "Docker availability"


    # CHECK 03: Test database availability

    Write-Section "Test PostgreSQL Availability"

    docker exec $container pg_isready `
        -U postgres `
        -d $database

    Assert-ExitCode `
        $LASTEXITCODE `
        "Test PostgreSQL is unavailable."

    $actualDatabase = Invoke-DatabaseQuery `
        "SELECT current_database();"

    if ($actualDatabase -ne $database) {
        throw "Unsafe database configuration."
    }

    Add-PassedCheck "Test database availability"


    # CHECK 04: Database migrations

    Write-Section "Database Migration Verification"

    $authMigrations = [int](Invoke-DatabaseQuery `
        "SELECT COUNT(*) FROM auth.typeorm_migrations;")

    $sessionMigrations = [int](Invoke-DatabaseQuery `
        "SELECT COUNT(*) FROM session.typeorm_migrations;")

    $responseMigrations = [int](Invoke-DatabaseQuery `
        "SELECT COUNT(*) FROM response.typeorm_migrations;")

    if (
        $authMigrations -ne 2 -or
        $sessionMigrations -ne 3 -or
        $responseMigrations -ne 2
    ) {
        throw "Unexpected migration count. Auth=$authMigrations Session=$sessionMigrations Response=$responseMigrations"
    }

    Write-Host "Auth migrations: $authMigrations"
    Write-Host "Session migrations: $sessionMigrations"
    Write-Host "Response migrations: $responseMigrations"

    Add-PassedCheck "Migration history counts"


    # CHECK 05: Business tables

    Write-Section "Business Table Verification"

    $tableCount = [int](Invoke-DatabaseQuery @"
SELECT COUNT(*)
FROM pg_tables
WHERE schemaname IN (
    'auth',
    'session',
    'response'
)
AND tablename <> 'typeorm_migrations';
"@)

    if ($tableCount -ne 7) {
        throw "Expected seven business tables. Found: $tableCount"
    }

    Write-Host "Business tables: $tableCount"

    Add-PassedCheck "Business table inventory"


    # CHECK 06: Initial seed integrity

    Invoke-SqlTest `
        "verify-seed.sql" `
        "Initial seed integrity"


    # CHECK 07: Primary Keys

    Invoke-SqlTest `
        "01-primary-key-tests.sql" `
        "Primary Key tests"


    # CHECK 08: Foreign Keys

    Invoke-SqlTest `
        "02-foreign-key-tests.sql" `
        "Foreign Key tests"


    # CHECK 09: Unique Constraints

    Invoke-SqlTest `
        "03-unique-constraint-tests.sql" `
        "Unique constraint tests"


    # CHECK 10: Check Constraints

    Invoke-SqlTest `
        "04-check-constraint-tests.sql" `
        "Check constraint tests"


    # CHECK 11: Database Security

    Invoke-SqlTest `
        "05-permission-tests.sql" `
        "Database permission tests"


    # CHECK 12: Transactions

    Invoke-SqlTest `
        "06-transaction-tests.sql" `
        "Transaction and rollback tests"


    # CHECK 13: Index Analysis

    Invoke-SqlTest `
        "07-index-analysis.sql" `
        "Index and query analysis"


    # CHECK 14: Concurrency

    Write-Section "Concurrent Insertion Tests"

    $concurrencyScript = Join-Path `
        $root "database/tests/08-concurrency-tests.ps1"

    Push-Location $root

    try {

        powershell.exe `
            -NoProfile `
            -ExecutionPolicy Bypass `
            -File $concurrencyScript

        Assert-ExitCode `
            $LASTEXITCODE `
            "Concurrency tests failed."

    }
    finally {
        Pop-Location
    }

    Add-PassedCheck "Concurrency tests"


    # CHECK 15-26: Backend service verification

    foreach ($service in $services) {

        Write-Section "Verifying $service"

        $servicePath = Join-Path `
            $root "services/$service"

        if (-not (Test-Path $servicePath -PathType Container)) {
            throw "Service directory missing: $servicePath"
        }

        Push-Location $servicePath -ErrorAction Stop

        try {

            # Build verification

            Write-Host ""
            Write-Host "Running build..." `
                -ForegroundColor Yellow

            npm run build

            Assert-ExitCode `
                $LASTEXITCODE `
                "$service build failed."

            Add-PassedCheck "$service build"


            # Unit tests

            Write-Host ""
            Write-Host "Running unit tests..." `
                -ForegroundColor Yellow

            npm run test -- --runInBand --no-cache

            Assert-ExitCode `
                $LASTEXITCODE `
                "$service unit tests failed."

            Add-PassedCheck "$service unit tests"


            # Lint verification

            Write-Host ""
            Write-Host "Running lint..." `
                -ForegroundColor Yellow

            npm run lint

            Assert-ExitCode `
                $LASTEXITCODE `
                "$service lint failed."

            Add-PassedCheck "$service lint"


            # Production dependency audit

            Write-Host ""
            Write-Host "Running production dependency audit..." `
                -ForegroundColor Yellow

            npm audit --omit=dev

            Assert-ExitCode `
                $LASTEXITCODE `
                "$service production audit failed."

            Add-PassedCheck "$service production audit"

        }
        finally {

            Pop-Location

        }

    }


    # CHECK 27: NestJS E2E Tests

    Write-Section "NestJS E2E Tests"

    $e2eScript = Join-Path `
        $root "scripts/test-e2e.ps1"

    powershell.exe `
        -NoProfile `
        -ExecutionPolicy Bypass `
        -File $e2eScript

    Assert-ExitCode `
        $LASTEXITCODE `
        "E2E tests failed."

    Add-PassedCheck "NestJS E2E tests"


    # CHECK 28: Final seed integrity

    Invoke-SqlTest `
        "verify-seed.sql" `
        "Final seed integrity"


    # CHECK 29: Git secrets protection

    Write-Section "Git Secrets Protection"

    Push-Location $root -ErrorAction Stop

    try {

        $secretFiles = @(
            ".env",
            ".env.test",
            "services/auth-service/.env",
            "services/session-service/.env",
            "services/response-service/.env"
        )

        foreach ($file in $secretFiles) {

            git check-ignore -q -- $file

            if ($LASTEXITCODE -ne 0) {
                throw "Secret file is not ignored: $file"
            }

            Write-Host "Ignored: $file"

        }

        $trackedSecrets = @(
            git ls-files -- `
                ".env" `
                ".env.test" `
                "services/*/.env"
        )

        Assert-ExitCode `
            $LASTEXITCODE `
            "Git tracked file check failed."

        if ($trackedSecrets.Count -gt 0) {
            throw "Secret files are tracked by Git."
        }

        Add-PassedCheck "Git secrets protection"


        # CHECK 30: Git whitespace verification

        Write-Section "Git Diff Verification"

        git --no-pager diff --check

        Assert-ExitCode `
            $LASTEXITCODE `
            "Unstaged Git diff contains errors."

        git --no-pager diff --cached --check

        Assert-ExitCode `
            $LASTEXITCODE `
            "Staged Git diff contains errors."

        Add-PassedCheck "Git diff verification"

    }
    finally {

        Pop-Location

    }


    # ========================================
    # FINAL VERIFICATION SUMMARY
    # ========================================

    $duration = (Get-Date) - $startedAt

    Write-Section "FINAL VERIFICATION SUMMARY"

    foreach ($check in $passedChecks) {

        Write-Host "[PASS] $check" `
            -ForegroundColor Green

    }

    Write-Host ""
    Write-Host "Expected checks: 30"
    Write-Host "Passed checks: $($passedChecks.Count)"

    Write-Host (
        "Duration: {0:N2} seconds" -f `
        $duration.TotalSeconds
    )

    if ($passedChecks.Count -ne 30) {
        throw "Incomplete verification."
    }

    Write-Host ""
    Write-Host "DATABASE FOUNDATION VERIFICATION PASSED" `
        -ForegroundColor Green

    exit 0

}
catch {

    Write-Host ""
    Write-Host "========================================"
    Write-Host "DATABASE VERIFICATION FAILED" `
        -ForegroundColor Red
    Write-Host "========================================"

    Write-Host $_.Exception.Message `
        -ForegroundColor Red

    Write-Host "Checks passed before failure: $($passedChecks.Count)"

    exit 1

}