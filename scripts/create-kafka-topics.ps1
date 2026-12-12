
$ErrorActionPreference = "Stop"

$containerName = "live-polling-kafka"
$bootstrapServer = "localhost:29092"
$partitions = 3
$replicationFactor = 1

$topics = @(
    "poll.response.submitted.v1",
    "poll.response.retry.v1",
    "poll.response.dlq.v1",
    "session.lifecycle.v1",
    "poll.response.status.v1"
)

Write-Host ""
Write-Host "Kafka Topic Initialization" -ForegroundColor Cyan
Write-Host "==========================" -ForegroundColor Cyan

$health = docker inspect `
    --format "{{.State.Health.Status}}" `
    $containerName

if ($LASTEXITCODE -ne 0) {
    throw "Kafka container was not found."
}

if ($health -ne "healthy") {
    throw "Kafka container is not healthy."
}

foreach ($topic in $topics) {

    Write-Host ""
    Write-Host "Creating topic: $topic" -ForegroundColor Yellow

    docker exec $containerName `
        /opt/kafka/bin/kafka-topics.sh `
        --bootstrap-server $bootstrapServer `
        --create `
        --if-not-exists `
        --topic $topic `
        --partitions $partitions `
        --replication-factor $replicationFactor

    if ($LASTEXITCODE -ne 0) {
        throw "Failed to create topic: $topic"
    }

    Write-Host "Topic available: $topic" -ForegroundColor Green
}

Write-Host ""
Write-Host "Available Kafka Topics" -ForegroundColor Cyan

docker exec $containerName `
    /opt/kafka/bin/kafka-topics.sh `
    --bootstrap-server $bootstrapServer `
    --list

if ($LASTEXITCODE -ne 0) {
    throw "Failed to retrieve Kafka topics."
}

Write-Host ""
Write-Host "Kafka topic initialization completed." -ForegroundColor Green
