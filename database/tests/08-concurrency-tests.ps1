$ErrorActionPreference = "Stop"

$container = "live-polling-postgres-test"
$database = "live_polling_test_db"

$root = (Resolve-Path "$PSScriptRoot/../..").Path

$pollId = "00000002-0000-4000-8000-000000000001"

$testParticipants = @(
    "00000000-0000-4000-8000-000000000010",
    "00000000-0000-4000-8000-000000000011",
    "00000000-0000-4000-8000-000000000012",
    "00000000-0000-4000-8000-000000000013"
)

$runId = [guid]::NewGuid().ToString()

$allResponseIds = New-Object `
    'System.Collections.Generic.List[string]'


function Invoke-DatabaseQuery {
    param(
        [Parameter(Mandatory = $true)]
        [string]$Sql
    )

    $result = docker exec $container psql `
        -X -q -A -t `
        -v ON_ERROR_STOP=1 `
        -U postgres `
        -d $database `
        -c $Sql

    if ($LASTEXITCODE -ne 0) {
        throw "Database query failed."
    }

    return $result
}


function Invoke-ConcurrentInsertions {
    param(
        [string]$TestId,
        [array]$Requests,
        [int]$ExpectedInserted
    )

    $jobs = @()
    $results = @()

    # Give workers time to start before submitting.

    $startAt = [DateTime]::UtcNow.AddSeconds(20)

    try {

        foreach ($request in $Requests) {

            $allResponseIds.Add($request.ResponseId)

            $jobs += Start-Job -ArgumentList @(
                $container,
                $database,
                $request.ResponseId,
                $request.EventId,
                $pollId,
                $request.ParticipantId,
                $startAt
            ) -ScriptBlock {

                param(
                    $Container,
                    $Database,
                    $ResponseId,
                    $EventId,
                    $PollId,
                    $ParticipantId,
                    $StartAt
                )

                while ([DateTime]::UtcNow -lt $StartAt) {
                    Start-Sleep -Milliseconds 50
                }

                $sql = @"
BEGIN;

SET LOCAL lock_timeout = '15s';
SET LOCAL statement_timeout = '30s';

WITH inserted AS (
    INSERT INTO response.responses (
        id,
        event_id,
        poll_id,
        participant_id,
        score,
        submitted_at
    )
    VALUES (
        '$ResponseId',
        '$EventId',
        '$PollId',
        '$ParticipantId',
        0,
        CURRENT_TIMESTAMP
    )
    ON CONFLICT DO NOTHING
    RETURNING id
)
SELECT CASE
    WHEN EXISTS (SELECT 1 FROM inserted)
    THEN 'INSERTED'
    ELSE 'DUPLICATE'
END;

SELECT pg_sleep(0.5);

COMMIT;
"@

                $output = docker exec $Container psql `
                    -X -q -A -t `
                    -v ON_ERROR_STOP=1 `
                    -U postgres `
                    -d $Database `
                    -c $sql 2>&1

                $exitCode = $LASTEXITCODE

                $status = "ERROR"

                if ($exitCode -eq 0) {

                    if ($output -contains "INSERTED") {
                        $status = "INSERTED"
                    }
                    elseif ($output -contains "DUPLICATE") {
                        $status = "DUPLICATE"
                    }

                }

                [PSCustomObject]@{
                    ResponseId = $ResponseId
                    EventId = $EventId
                    ParticipantId = $ParticipantId
                    Status = $status
                    ExitCode = $exitCode
                    Output = ($output -join "`n")
                }

            }

        }

        $null = Wait-Job -Job $jobs -Timeout 120

        $unfinished = @(
            $jobs | Where-Object {
                $_.State -ne "Completed"
            }
        )

        if ($unfinished.Count -gt 0) {
            throw "$TestId failed: workers did not complete."
        }

        foreach ($job in $jobs) {
            $results += Receive-Job -Job $job
        }

        $inserted = @(
            $results | Where-Object {
                $_.Status -eq "INSERTED"
            }
        ).Count

        $duplicates = @(
            $results | Where-Object {
                $_.Status -eq "DUPLICATE"
            }
        ).Count

        $errors = @(
            $results | Where-Object {
                $_.Status -eq "ERROR"
            }
        ).Count

        $expectedDuplicates = `
            $Requests.Count - $ExpectedInserted

        if (
            $results.Count -ne $Requests.Count -or
            $inserted -ne $ExpectedInserted -or
            $duplicates -ne $expectedDuplicates -or
            $errors -ne 0
        ) {

            $results | Format-Table -AutoSize

            throw "$TestId failed: unexpected results."

        }

        # Verify actual persisted database records.

        $ids = (
            $Requests | ForEach-Object {
                "'$($_.ResponseId)'"
            }
        ) -join ","

        $persisted = [int](Invoke-DatabaseQuery `
            "SELECT COUNT(*) FROM response.responses
             WHERE id IN ($ids);")

        if ($persisted -ne $ExpectedInserted) {
            throw "$TestId failed: incorrect persisted count."
        }

        Write-Host ""
        Write-Host "$TestId PASS" -ForegroundColor Green

        Write-Host "Requests:   $($Requests.Count)"
        Write-Host "Inserted:   $inserted"
        Write-Host "Duplicates: $duplicates"
        Write-Host "Errors:     $errors"
        Write-Host "Persisted:  $persisted"

    }
    finally {

        foreach ($job in $jobs) {

            if ($job.State -eq "Running") {
                Stop-Job -Job $job
            }

            Remove-Job -Job $job -Force

        }

    }

}


# Safety verification

$actualDatabase = Invoke-DatabaseQuery `
    "SELECT current_database();"

if ($actualDatabase -ne "live_polling_test_db") {
    throw "Unsafe database. Tests aborted."
}

Write-Host "Concurrency test run: $runId"

$baseline = [int](Invoke-DatabaseQuery `
    "SELECT COUNT(*) FROM response.responses;")

if ($baseline -ne 30) {
    throw "Expected exactly 30 seed responses."
}

$participantList = (
    $testParticipants | ForEach-Object {
        "'$_'"
    }
) -join ","

$existing = [int](Invoke-DatabaseQuery `
    "SELECT COUNT(*) FROM response.responses
     WHERE poll_id = '$pollId'
     AND participant_id IN ($participantList);")

if ($existing -ne 0) {
    throw "Test participants already have responses."
}


try {

    # CC-01: Same participant, different events

    $requests = @(
        1..10 | ForEach-Object {

            [PSCustomObject]@{
                ResponseId = [guid]::NewGuid().ToString()
                EventId = [guid]::NewGuid().ToString()
                ParticipantId = $testParticipants[0]
            }

        }
    )

    Invoke-ConcurrentInsertions `
        -TestId "CC-01" `
        -Requests $requests `
        -ExpectedInserted 1

    $ids = (
        $requests | ForEach-Object {
            "'$($_.ResponseId)'"
        }
    ) -join ","

    Invoke-DatabaseQuery `
        "DELETE FROM response.responses
         WHERE id IN ($ids);" | Out-Null


    # CC-02: Same event, same participant

    $sharedEventId = [guid]::NewGuid().ToString()

    $requests = @(
        1..10 | ForEach-Object {

            [PSCustomObject]@{
                ResponseId = [guid]::NewGuid().ToString()
                EventId = $sharedEventId
                ParticipantId = $testParticipants[0]
            }

        }
    )

    Invoke-ConcurrentInsertions `
        -TestId "CC-02" `
        -Requests $requests `
        -ExpectedInserted 1

    $ids = (
        $requests | ForEach-Object {
            "'$($_.ResponseId)'"
        }
    ) -join ","

    Invoke-DatabaseQuery `
        "DELETE FROM response.responses
         WHERE id IN ($ids);" | Out-Null


    # CC-03: Different participants

    $requests = @(
        $testParticipants | ForEach-Object {

            [PSCustomObject]@{
                ResponseId = [guid]::NewGuid().ToString()
                EventId = [guid]::NewGuid().ToString()
                ParticipantId = $_
            }

        }
    )

    Invoke-ConcurrentInsertions `
        -TestId "CC-03" `
        -Requests $requests `
        -ExpectedInserted 4

}
finally {

    # Cleanup only records created by this test run.

    if ($allResponseIds.Count -gt 0) {

        $cleanupIds = (
            $allResponseIds | ForEach-Object {
                "'$_'"
            }
        ) -join ","

        Invoke-DatabaseQuery `
            "DELETE FROM response.responses
             WHERE id IN ($cleanupIds);" | Out-Null

    }

}


# CC-04: Verify cleanup

$finalCount = [int](Invoke-DatabaseQuery `
    "SELECT COUNT(*) FROM response.responses;")

if ($finalCount -ne $baseline) {
    throw "CC-04 failed: seed response count changed."
}

$cleanupIds = (
    $allResponseIds | ForEach-Object {
        "'$_'"
    }
) -join ","

$remaining = [int](Invoke-DatabaseQuery `
    "SELECT COUNT(*) FROM response.responses
     WHERE id IN ($cleanupIds);")

if ($remaining -ne 0) {
    throw "CC-04 failed: temporary records remain."
}

Write-Host "CC-04 PASS: Test records removed." `
    -ForegroundColor Green


# CC-05: Verify seed integrity

$verifyFile = Join-Path `
    $root "database/tests/verify-seed.sql"

Get-Content $verifyFile -Raw |
    docker exec -i $container psql `
        -X `
        -v ON_ERROR_STOP=1 `
        -U postgres `
        -d $database

if ($LASTEXITCODE -ne 0) {
    throw "CC-05 failed: seed integrity verification failed."
}

Write-Host "CC-05 PASS: Seed integrity verified." `
    -ForegroundColor Green

Write-Host ""
Write-Host "All five concurrency test groups passed." `
    -ForegroundColor Green