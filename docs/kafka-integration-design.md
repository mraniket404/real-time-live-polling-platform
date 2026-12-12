# Kafka Integration — Technical Design

Status: implemented with outstanding verification and mentor decisions. Updated 12 December 2026.

## Responsibilities and event contracts

Session Service validates JWT role, membership, LIVE session, OPEN poll and answer shape. A transaction inserts a submission reservation and outbox event; HTTP 202 means durable acceptance, not completed processing. Response Service validates the event, calculates score and writes final responses and selected options transactionally.

| Topic | Key | Consumer group |
|---|---|---|
| poll.response.submitted.v1 | pollId:participantId | response-processing-group |
| poll.response.retry.v1 | pollId:participantId | response-processing-group |
| poll.response.dlq.v1 | Response identity when available | No application consumer specified |
| session.lifecycle.v1 | sessionId | session-lifecycle-group |
| poll.response.status.v1 | pollId:participantId | submission-status-group |

All five topics use three partitions and replication factor one locally. KRaft single broker, internal listener kafka:29092, external localhost:9092; plaintext is development-only. Automatic topic creation is disabled. KafkaJS producer uses idempotence and acks=-1. Consumers commit offsets manually after required processing and publication.

Response event fields: eventId, eventType (poll.response.submitted), eventVersion (1), sessionId, pollId, participantId, submittedAt, pollType and answer. Choice answers contain optionIds; rating answers contain ratingValue; text answers contain textAnswer. Retry envelopes contain originalEvent, retryAttempt, errorCode, failedAt and nextRetryAt. Status events contain originalEventId, sessionId, pollId, participantId, processedAt and PROCESSED with responseId or FAILED with errorCode. Lifecycle events contain eventId, eventVersion, sessionId, occurredAt and eventType; poll events also include pollId.

## Processing sequence

```mermaid
sequenceDiagram
 participant P as Participant
 participant S as Session Service
 participant D as PostgreSQL
 participant K as Kafka
 participant R as Response Service
 P->>S: POST response
 S->>D: Validate and insert reservation + outbox
 S-->>P: 202 QUEUED
 S->>K: Publish pending outbox event
 K->>R: Deliver response event
 R->>D: Persist response and score transactionally
 R->>K: Publish processing status
 R->>K: Commit consumed offset
 K->>S: Deliver status
 S->>D: Update tracking record
```

## Consistency and concurrency

The session.submission_requests table has unique event_id and (poll_id, participant_id) constraints. session.outbox_events stores id, topic, partition_key, JSONB payload, attempts, created_at, next_attempt_at and published_at. Pending events are indexed. Publisher selects pending rows with FOR UPDATE SKIP LOCKED, retries publication with bounded backoff and marks published only after broker acknowledgment. A crash between acknowledgment and database commit can replay events.

The response schema independently enforces unique event_id and (poll_id, participant_id). A duplicate matching the existing identity returns the existing response ID. Quiz scoring awards full points for an exact correct-option set, otherwise zero; non-quiz responses score zero. Shared session/poll locks serialize acceptance against closure. Accepted-before-close events may be processed after closure; consumer validates submission timestamp against poll timestamps.

Lifecycle events (session.started, poll.opened, poll.closed, session.ended) are inserted with state changes in the same transaction. Session ID keys and ordered pending outbox selection are intended to preserve order within a session. The lifecycle consumer currently validates and logs events, not WebSocket broadcasts. Ordering under retries and automatic poll closure requires retained test evidence.

## Failure policy

| Scenario | Current behavior / limitation |
|---|---|
| Kafka unavailable | Outbox retains accepted events; cold startup requires broker connectivity |
| Consumer offline | Kafka retains events; consumer resumes from committed offsets |
| Duplicate event | Idempotent database persistence; status events may repeat |
| Invalid response event | DLQ without sensitive original payload |
| Permanent processing error | DLQ and FAILED status |
| Transient processing error | Retry topic with 1/2/4 second delays; heartbeat while waiting |
| Retry exhaustion | Current implementation throws and preserves uncommitted offset; terminal policy incomplete |
| Invalid lifecycle event | Logged and skipped; separate DLQ not implemented |

At-least-once delivery is not exactly-once delivery. Status publication is not atomically committed with response persistence. Outbox retention, malformed status handling, broker security, multi-broker resilience and final load testing remain open. Mentor approval is needed for durable outbox acceptance before Kafka acknowledgment.

## Verification and debugging

Kafka smoke tests 5/5; Session unit tests 131/131 (7.678 s), earlier Response unit tests 20/20; latest API integration 22/22. Session lint zero warnings/errors. A failed session start exposed PostgreSQL parameter ambiguity (text versus varchar); explicit casts fixed it. Runtime TypeORM configuration was updated to disable automatic extension installation and use pgcrypto UUID generation. The subsequent integration run passed and a two-minute PostgreSQL log inspection returned no matching errors. Recovery, DLQ, retry exhaustion and final lifecycle ordering evidence remain outstanding. See [testing report](testing-performance-report.md).
