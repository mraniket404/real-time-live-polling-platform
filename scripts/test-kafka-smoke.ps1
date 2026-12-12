
$ErrorActionPreference = "Stop"

$containerName = "live-polling-kafka"
$bootstrapServer = "localhost:29092"
$topic = "dev.smoke-test.v1"

$testId = [Guid]::NewGuid().ToString()
$groupId = "smoke-test-$testId"

$message = "KAFKA_SMOKE_TEST_$testId"

Write-Host ""
Write-Host "Kafka Smoke Testing" -ForegroundColor Cyan
Write-Host "===================" -ForegroundColor Cyan

# Step 1: Verify Kafka health

$health = docker inspect `
    --format "{{.State.Health.Status}}" `
    $containerName

if ($LASTEXITCODE -ne 0 -or $health -ne "healthy") {
    throw "Kafka broker is not healthy."
}

Write-Host "[PASS] Kafka broker is healthy" -ForegroundColor Green

# Step 2: Create isolated smoke test topic

docker exec $containerName `
    /opt/kafka/bin/kafka-topics.sh `
    --bootstrap-server $bootstrapServer `
    --create `
    --if-not-exists `
    --topic $topic `
    --partitions 3 `
    --replication-factor 1

if ($LASTEXITCODE -ne 0) {
    throw "Smoke test topic creation failed."
}

Write-Host "[PASS] Smoke test topic available" -ForegroundColor Green

# Step 3: Publish test message

Write-Host ""
Write-Host "Publishing message: $message" -ForegroundColor Yellow

$message | docker exec -i $containerName `
    /opt/kafka/bin/kafka-console-producer.sh `
    --bootstrap-server $bootstrapServer `
    --topic $topic `
    --producer-property acks=all

if ($LASTEXITCODE -ne 0) {
    throw "Kafka producer failed."
}

Write-Host "[PASS] Message published" -ForegroundColor Green

# Step 4: Consume messages

Write-Host ""
Write-Host "Consuming messages..." -ForegroundColor Yellow

$receivedMessages = docker exec $containerName `
    /opt/kafka/bin/kafka-console-consumer.sh `
    --bootstrap-server $bootstrapServer `
    --topic $topic `
    --group $groupId `
    --from-beginning `
    --timeout-ms 10000 `
    --consumer-property enable.auto.commit=false

# Step 5: Verify the exact message

$matchedMessage = $receivedMessages |
    Where-Object { $_.Trim() -eq $message }

if (!$matchedMessage) {
    throw "Published message was not received."
}

Write-Host "[PASS] Message consumed" -ForegroundColor Green
Write-Host "[PASS] Message integrity verified" -ForegroundColor Green

Write-Host ""
Write-Host "Published: $message"
Write-Host "Received:  $matchedMessage"

Write-Host ""
Write-Host "===================" -ForegroundColor Cyan
Write-Host "Total Checks: 5"
Write-Host "Passed:       5" -ForegroundColor Green
Write-Host "Failed:       0" -ForegroundColor Green
Write-Host "Kafka smoke test completed successfully."
