# Real-Time Live Polling & Feedback Platform

An event-driven full-stack platform for live polling,
quizzes, participant feedback, real-time notifications,
leaderboards, and session analytics.

**Developer:** Aniket Gosavi
**Organization:** Tekdi Technologies
**Project Type:** Individual Internship Assignment
**Role:** Full-Stack Engineer Intern
**Last Updated:** 13 December 2026
**Status:** In Development — Day 9 Implementation

---

## Overview

The platform allows hosts to create live sessions,
configure polls and quizzes, and collect participant
responses.

Participants join sessions using unique join codes
and submit answers to active polls.

Apache Kafka separates response acceptance from
asynchronous response processing.

Socket.IO delivers real-time notifications to
authorized hosts and participants.

PostgreSQL provides persistent storage, response
aggregation, quiz scoring, leaderboards, and
session analytics.

The platform consists of two assignment parts:

- Part 1: Real-Time Live Polling & Feedback Platform.
- Part 2: API Optimization of Production Applications.

Part 2 implementation depends on Part 1 review,
acceptance, and production repository access.

---

## Development Status

| Component | Status |
|---|---|
| Requirements Analysis | Completed |
| System Architecture | Initial design completed |
| NestJS Backend Foundation | Implemented |
| PostgreSQL Database Foundation | Implemented |
| Authentication and Authorization | Implemented |
| Session Management | Implemented |
| Participant Joining | Implemented |
| Poll and Quiz Management | Implemented |
| Kafka Infrastructure | Implemented |
| Asynchronous Response Processing | Implemented |
| Duplicate Submission Protection | Implemented |
| Consumer Idempotency | Implemented |
| Quiz Scoring | Implemented |
| Retry and Dead-Letter Handling | Implemented with limitations |
| WebSocket Authentication | Implemented |
| Real-Time Room Authorization | Implemented |
| Real-Time Notifications | Implemented |
| JWT Expiration Handling | Implemented |
| Manual Reconnection and State Recovery | Verified |
| Poll Results API | Implemented |
| Quiz Leaderboard API | Implemented |
| Real-Time Leaderboard | Implemented |
| Poll Analytics API | Implemented |
| Session Analytics API | Implemented |
| Analytics Filtering and Pagination | Implemented |
| SQL Performance Optimization | Implemented and benchmarked |
| Swagger Response Schemas | Implementation provided; final verification pending |
| React Frontend | Pending |
| CSV Export | Pending |
| Full Application Docker Deployment | Pending |
| 200+ Participant Load Testing | Pending |
| Part 2 API Optimization | Awaiting Part 1 acceptance |

Implementation status does not imply complete
production readiness or exhaustive verification.

---

## Features

### Authentication and Authorization

- User registration and login.
- RS256 JWT authentication.
- bcrypt password hashing.
- Role-based access control.
- ADMIN, HOST, and PARTICIPANT roles.
- Protected API endpoints.
- Request validation.
- Authentication rate limiting.
- Public-key token verification across services.

Public registration creates PARTICIPANT accounts.

Host and administrator provisioning policies remain
subject to requirement clarification.

### Session Management

- Create, retrieve, update, and delete sessions.
- Unique session join codes.
- Host ownership validation.
- Session search, filtering, and pagination.
- Session lifecycle management.
- Participant membership management.
- Concurrent membership protection.
- Late participant joining.
- Session state recovery.

Session lifecycle:

    DRAFT → LIVE → ENDED

### Poll and Quiz Management

Supported poll types:

- SINGLE_CHOICE
- MULTIPLE_CHOICE
- RATING
- SHORT_TEXT

Implemented functionality:

- Poll creation and configuration.
- Poll retrieval and updates.
- Poll deletion.
- Poll search and filtering.
- Poll pagination.
- Choice-based quiz configuration.
- Correct answer validation.
- Quiz points configuration.
- Poll opening and closing.
- Transactional option persistence.
- Participant-safe poll information.

Poll lifecycle:

    DRAFT → OPEN → CLOSED

### Asynchronous Response Processing

- Participant membership validation.
- Active session validation.
- Open poll validation.
- Answer configuration validation.
- One submission per participant and poll.
- Transactional submission acceptance.
- Kafka-based asynchronous processing.
- Transactional response persistence.
- Duplicate event protection.
- Quiz score calculation.
- Submission processing status tracking.
- Retry and dead-letter infrastructure.

The transactional outbox approach is implemented
but remains subject to mentor confirmation against
the original project requirements.

### Real-Time Communication

- Authenticated Socket.IO connections.
- WebSocket-only transport.
- Origin allowlisting.
- Session room authorization.
- Host-specific rooms.
- Private user rooms.
- Session lifecycle notifications.
- Poll lifecycle notifications.
- Result update notifications.
- Leaderboard update notifications.
- Private submission processing notifications.
- JWT expiration handling.
- Manual reconnection and session state recovery.

WebSocket notifications indicate that data has changed.

Clients can retrieve updated results and leaderboard
snapshots through authorized REST APIs.

### Poll Results

- Aggregated response counts.
- Total eligible participants.
- Poll participation rate.
- Option-wise vote distribution.
- Option-wise vote percentages.
- Rating distribution.
- Weighted average rating.
- Support for zero-response polls.
- Participant-safe result visibility.
- Host and participant authorization.

Only successfully persisted responses contribute
to poll results.

Participants cannot access open quiz results.

### Quiz Leaderboard

- Participant ranking.
- Total quiz score.
- Attempted questions.
- Correct answers.
- Average response time.
- Pagination.
- Equal-score ranking using DENSE_RANK.
- Deterministic ordering.
- Support for participants with zero scores.
- Real-time leaderboard update notifications.

Hosts can access open and closed quiz scores.

Participants can access closed quiz scores only.

### Poll Analytics

- Total responses.
- Eligible participants.
- Unanswered participants.
- Participation rate.
- Option and rating distributions.
- Minimum response time.
- Maximum response time.
- Average response time.
- Quiz accuracy.
- Correct and incorrect response counts.
- Minimum, maximum, and average quiz scores.
- Short-text answer length statistics.

Poll analytics are restricted to the poll-owning host.

Raw short-text answers are not exposed through
aggregate analytics endpoints.

### Session Analytics

- Total session participants.
- Active and inactive participants.
- Total polls.
- Total responses.
- Eligible response opportunities.
- Overall participation rate.
- Poll type distribution.
- Poll status distribution.
- Response time statistics.
- Quiz performance statistics.
- Top scorers.
- Paginated poll-wise analytics.

Supported filters:

- Poll type.
- Poll status.
- Poll opening date range.
- Pagination.
- Top scorer limit.

Date filters apply to poll opening timestamps.

Session analytics are restricted to the session owner.

### Analytics Performance Optimization

- Native PostgreSQL enum comparisons.
- Reusable participant eligibility calculations.
- Participant-level response aggregation.
- Paginated poll eligibility calculations.
- Parameterized SQL queries.
- Consistent analytics snapshots using REPEATABLE READ.
- Restricted cross-schema database permissions.
- Execution-plan analysis using EXPLAIN ANALYZE.
- Before-and-after SQL performance benchmarking.

Redis caching and pre-aggregated analytics are
deferred until additional workload evidence
justifies their complexity.

---

## Technology Stack

| Layer | Technology |
|---|---|
| Backend | NestJS |
| Programming Language | TypeScript |
| Database | PostgreSQL 17 |
| ORM | TypeORM |
| Analytics | PostgreSQL SQL, CTEs, Window Functions |
| Message Broker | Apache Kafka |
| Kafka Client | KafkaJS |
| Authentication | Passport, JWT RS256 |
| Password Hashing | bcrypt |
| Real-Time Communication | Socket.IO |
| Request Validation | class-validator |
| Event Validation | Zod |
| API Documentation | Swagger / OpenAPI |
| Unit Testing | Jest |
| HTTP Integration Testing | Supertest |
| Functional Testing | Node.js and PowerShell scripts |
| SQL Benchmarking | EXPLAIN ANALYZE and BUFFERS |
| Code Quality | Oxlint |
| Infrastructure | Docker Compose |
| Version Control | Git and GitHub |
| Frontend | React and TypeScript — Planned |
| Load Testing | k6 or Artillery — Planned |

---

## System Architecture

```mermaid
flowchart LR
    C[Host and Participant Clients]
    A[Auth Service - 3001]
    S[Session Service - 3002]
    O[Transactional Outbox]
    K[Apache Kafka]
    R[Response Service - 3003]
    D[(PostgreSQL)]
    W[Socket.IO Gateway]
    AN[Analytics Module]

    C -->|Authentication| A
    C -->|Session and Poll APIs| S
    C -->|Results and Analytics APIs| R

    A --> D
    S --> D

    S --> O
    O --> K
    K --> R

    R --> D
    R -->|Processing Status| K
    K -->|Status Consumer| S

    R --> AN
    AN -->|Aggregation Queries| D

    R --> W
    W <-->|WebSocket| C
```

The client layer currently represents local test
clients and the planned React frontend.

The backend consists of three independently
runnable NestJS services.

---

## Backend Services

| Service | Port | Responsibility |
|---|---:|---|
| Auth Service | 3001 | Authentication, users, JWT issuance |
| Session Service | 3002 | Sessions, polls, membership, submission acceptance |
| Response Service | 3003 | Response processing, scoring, results, leaderboards, analytics, real-time notifications |
| PostgreSQL | 5432 | Persistent application data |
| Kafka | 9092 | Asynchronous event communication |
| React Frontend | 5173 | Planned user interface |

---

## Repository Structure

```text
real-time-live-polling-platform/
├── services/
│   ├── auth-service/
│   ├── session-service/
│   └── response-service/
│       └── src/
│           ├── analytics/
│           │   ├── controllers/
│           │   ├── dto/
│           │   ├── interfaces/
│           │   ├── queries/
│           │   ├── services/
│           │   └── analytics.module.ts
│           ├── auth/
│           ├── kafka/
│           └── realtime/
├── frontend/
├── database/
│   ├── init/
│   └── tests/
├── scripts/
├── docs/
│   ├── requirements.md
│   ├── user-stories.md
│   ├── architecture.md
│   ├── database-design.md
│   ├── authentication-design.md
│   ├── session-management-design.md
│   ├── poll-management-design.md
│   ├── kafka-integration-design.md
│   ├── realtime-websocket-design.md
│   ├── analytics-design.md
│   ├── analytics-performance-report.md
│   ├── testing-performance-report.md
│   ├── ai-utilization-report.md
│   └── openapi/
├── load-tests/
│   ├── baselines/
│   └── results/
├── postman/
├── compose.yaml
├── .env.example
├── .gitignore
├── AI_LOG.md
└── README.md
```

The structure includes local benchmark directories
and Day 9 documentation files.

Generated benchmark results may be excluded from
version control according to repository rules.

Frontend, load testing, and Postman directories
are reserved for subsequent implementation where
their contents are not yet available.

---

## Getting Started

### Prerequisites

- Node.js 24.
- npm.
- Git.
- Docker Desktop.
- Docker Compose.
- Windows PowerShell or equivalent shell.
- Visual Studio Code or another editor.

Verify installation:

```powershell
node --version
npm --version
git --version
docker --version
docker compose version
```

### 1. Clone Repository

```powershell
git clone https://github.com/mraniket404/real-time-live-polling-platform.git

cd real-time-live-polling-platform
```

### 2. Install Backend Dependencies

Run from the repository root:

```powershell
foreach ($service in @(
    "auth-service",
    "session-service",
    "response-service"
)) {
    Push-Location "services/$service"

    npm ci

    $exitCode = $LASTEXITCODE

    Pop-Location

    if ($exitCode -ne 0) {
        throw "Dependency installation failed: $service"
    }
}
```

### 3. Configure Environment Variables

Create local environment files using the provided
examples.

Do not overwrite existing local configuration.

```powershell
$directories = @(
    ".",
    "services/auth-service",
    "services/session-service",
    "services/response-service"
)

foreach ($directory in $directories) {
    $example = Join-Path $directory ".env.example"
    $target = Join-Path $directory ".env"

    if (!(Test-Path $target)) {
        Copy-Item $example $target
    }
}
```

Replace placeholder credentials with local
development values.

Database credentials must match the values used
during PostgreSQL initialization.

Never commit actual environment files.

### 4. Start PostgreSQL and Kafka

```powershell
docker compose up -d postgres kafka

docker compose ps
```

Inspect infrastructure logs if required:

```powershell
docker compose logs postgres

docker compose logs kafka
```

The current Docker Compose configuration starts
the database and Kafka infrastructure.

Full application containerization remains pending.

### 5. Generate JWT Keys

Run from the Auth Service directory:

```powershell
cd services/auth-service

node scripts/generate-jwt-keys.cjs
```

Generate keys only when existing keys are absent.

Return to the repository root:

```powershell
cd ../..
```

Create public-key directories if required:

```powershell
New-Item -ItemType Directory `
    -Path "services/session-service/keys" `
    -Force

New-Item -ItemType Directory `
    -Path "services/response-service/keys" `
    -Force
```

Copy the Auth Service public key:

```powershell
Copy-Item `
    "services/auth-service/keys/public.pem" `
    "services/session-service/keys/public.pem" `
    -Force

Copy-Item `
    "services/auth-service/keys/public.pem" `
    "services/response-service/keys/public.pem" `
    -Force
```

The private signing key must remain within the
Auth Service during normal operation.

### 6. Apply Database Migrations

Run migrations in dependency order:

```powershell
cd services/auth-service

npm run migration:run

cd ../session-service

npm run migration:run

cd ../response-service

npm run migration:run

cd ../..
```

Migration order is important because some database
relationships and permissions cross service schemas.

Analytics queries require the latest cross-schema
read permission migrations.

### 7. Create Kafka Topics

Run from the repository root:

```powershell
powershell.exe -NoProfile `
    -ExecutionPolicy Bypass `
    -File scripts/create-kafka-topics.ps1
```

Verify Kafka infrastructure:

```powershell
powershell.exe -NoProfile `
    -ExecutionPolicy Bypass `
    -File scripts/test-kafka-smoke.ps1
```

### 8. Seed Development Data

Optional development data can be generated using
the existing seed script.

Configure the required seed environment variables
before execution.

```powershell
powershell.exe -NoProfile `
    -ExecutionPolicy Bypass `
    -File scripts/seed.ps1
```

Seeded responses are development fixtures and do
not represent Kafka integration test evidence.

### 9. Start Backend Services

Open three separate terminals.

Terminal 1:

```powershell
cd services/auth-service

npm run start:dev
```

Terminal 2:

```powershell
cd services/session-service

npm run start:dev
```

Terminal 3:

```powershell
cd services/response-service

npm run start:dev
```

Wait until all services have initialized.

### 10. Access API Documentation

- Auth Service: http://localhost:3001/docs
- Session Service: http://localhost:3002/docs
- Response Service: http://localhost:3003/docs

Authenticate through the Auth Service and use
the returned access token for protected APIs.

---

## Environment Configuration

### Common Database Configuration

| Variable | Description |
|---|---|
| DB_HOST | PostgreSQL host |
| DB_PORT | PostgreSQL port |
| DB_NAME | Database name |
| DB_USERNAME | Service-specific database user |
| DB_PASSWORD | Service-specific password |
| DB_SCHEMA | Service-owned database schema |

### JWT Configuration

| Variable | Development Value |
|---|---|
| JWT_PRIVATE_KEY_PATH | keys/private.pem — Auth only |
| JWT_PUBLIC_KEY_PATH | keys/public.pem |
| JWT_ISSUER | live-polling-auth |
| JWT_AUDIENCE | live-polling-platform |
| JWT_ACCESS_TOKEN_TTL | 900 seconds — Auth Service |

### Kafka Configuration

| Variable | Description |
|---|---|
| KAFKA_BROKERS | Kafka broker addresses |
| KAFKA_CLIENT_ID | Service-specific Kafka client ID |
| KAFKA_CONSUMER_GROUP_ID | Service-specific consumer group |
| KAFKA_LIFECYCLE_GROUP_ID | Lifecycle consumer group |
| KAFKA_CONNECTION_TIMEOUT | Connection timeout |
| KAFKA_REQUEST_TIMEOUT | Request timeout |
| KAFKA_RETRY_COUNT | Kafka client retry configuration |
| KAFKA_RETRY_INITIAL_TIME | Initial retry delay |

Development Kafka broker:

    localhost:9092

### WebSocket Configuration

Response Service:

| Variable | Development Value |
|---|---|
| WS_ALLOWED_ORIGINS | http://localhost:5173 |
| WS_PING_INTERVAL | 25000 |
| WS_PING_TIMEOUT | 20000 |
| WS_MAX_HTTP_BUFFER_SIZE | 100000 |

The heartbeat values are expressed in milliseconds.

The incoming message size limit is expressed in bytes.

Service-specific .env.example files remain the
primary configuration reference.

---

## Database Architecture

The application uses PostgreSQL with separate
service-owned schemas.

| Schema | Owner |
|---|---|
| auth | auth_user |
| session | session_service_user |
| response | response_user |

### Main Database Tables

| Schema | Table |
|---|---|
| auth | users |
| session | sessions |
| session | polls |
| session | options |
| session | session_participants |
| session | submission_requests |
| session | outbox_events |
| response | responses |
| response | response_options |

Database protections include:

- Primary keys.
- Foreign keys.
- Unique constraints.
- Check constraints.
- Database indexes.
- Transactional operations.
- Restricted schema permissions.
- Duplicate response protection.

Database schema synchronization is disabled.

Schema changes are managed through migrations.

### Analytics Database Access

The Response Service receives restricted read
permissions for required columns in the Auth
and Session schemas.

Analytics queries require access to selected
user, session, poll, option, and participant
membership information.

The Response Service must not receive unrestricted
access to user credentials or unrelated data.

Analytics queries use parameterized SQL and
REPEATABLE READ transactions.

PostgreSQL remains the source of truth.

See [Database Design](docs/database-design.md)
and [Analytics Design](docs/analytics-design.md)
for detailed implementation information.

---

## Kafka Architecture

### Topics

| Topic | Purpose |
|---|---|
| poll.response.submitted.v1 | Accepted response events |
| poll.response.retry.v1 | Response retry events |
| poll.response.dlq.v1 | Invalid and failed response events |
| session.lifecycle.v1 | Session and poll lifecycle events |
| poll.response.status.v1 | Response processing status |

### Consumer Groups

| Consumer Group | Responsibility |
|---|---|
| response-processing-group | Response and retry processing |
| session-lifecycle-group | Lifecycle notifications |
| submission-status-group | Submission status synchronization |

### Partition Keys

Response events:

    pollId:participantId

Session lifecycle events:

    sessionId

The development Kafka configuration uses three
partitions per business topic and replication
factor one.

This single-broker configuration is not highly
available.

### Response Processing Workflow

```mermaid
sequenceDiagram
    participant P as Participant
    participant S as Session Service
    participant K as Kafka
    participant R as Response Service
    participant D as PostgreSQL
    participant W as WebSocket Gateway

    P->>S: Submit response
    S->>S: Validate and reserve submission
    S->>S: Store transactional outbox event
    S-->>P: 202 Accepted
    S->>K: Publish response event
    K->>R: Consume response
    R->>D: Persist response and score
    D-->>R: Commit transaction
    R->>K: Publish processing status
    R->>W: Broadcast notifications
    W-->>P: Private submission notification
    R->>K: Commit consumer offset
```

HTTP 202 indicates that a submission has been
accepted for asynchronous processing.

It does not indicate that response persistence
has already completed.

The exhausted transient retry path requires
additional implementation and verification.

---

## REST API Reference

Base API prefix:

    /api/v1

### Authentication APIs

Auth Service:

    http://localhost:3001

| Method | Endpoint | Description |
|---|---|---|
| POST | /api/v1/auth/register | Register participant |
| POST | /api/v1/auth/login | Authenticate user |
| GET | /api/v1/auth/me | Retrieve authenticated profile |

### Session APIs

Session Service:

    http://localhost:3002

| Method | Endpoint | Description |
|---|---|---|
| POST | /api/v1/sessions | Create session |
| GET | /api/v1/sessions | List sessions |
| GET | /api/v1/sessions/:id | Retrieve session |
| PATCH | /api/v1/sessions/:id | Update session |
| DELETE | /api/v1/sessions/:id | Delete draft session |
| POST | /api/v1/sessions/:id/start | Start session |
| POST | /api/v1/sessions/:id/end | End session |
| POST | /api/v1/sessions/join | Join using code |
| GET | /api/v1/sessions/:id/state | Retrieve session state |

### Poll APIs

| Method | Endpoint | Description |
|---|---|---|
| POST | /api/v1/sessions/:id/polls | Create poll |
| GET | /api/v1/sessions/:id/polls | List polls |
| GET | /api/v1/polls/:id | Retrieve poll |
| PATCH | /api/v1/polls/:id | Update draft poll |
| DELETE | /api/v1/polls/:id | Delete draft poll |
| POST | /api/v1/polls/:id/open | Open poll |
| POST | /api/v1/polls/:id/close | Close poll |

### Submission APIs

| Method | Endpoint | Description |
|---|---|---|
| POST | /api/v1/polls/:id/responses | Submit response |
| GET | /api/v1/submissions/:id/status | Retrieve own submission status |

Submission status values:

- QUEUED
- PUBLISHED
- PROCESSED
- FAILED

### Results and Analytics APIs

Response Service:

    http://localhost:3003

| Method | Endpoint | Authorized Roles |
|---|---|---|
| GET | /api/v1/polls/:pollId/results | Host, Participant |
| GET | /api/v1/sessions/:sessionId/leaderboard | Host, Participant |
| GET | /api/v1/polls/:pollId/analytics | Host |
| GET | /api/v1/sessions/:sessionId/analytics | Host |

Resource-level authorization is enforced in
addition to role-based authorization.

Hosts must own the requested session.

Participants must belong to the requested session
and satisfy applicable result visibility rules.

### Leaderboard Query Parameters

| Parameter | Default | Description |
|---|---:|---|
| page | 1 | Page number |
| limit | 10 | Entries per page, maximum 100 |

Example:

```http
GET /api/v1/sessions/{sessionId}/leaderboard?page=1&limit=10
```

### Session Analytics Query Parameters

| Parameter | Default | Description |
|---|---|---|
| pollType | None | Filter by poll type |
| pollStatus | None | Filter by poll status |
| from | None | Inclusive poll opening start timestamp |
| to | None | Inclusive poll opening end timestamp |
| page | 1 | Poll analytics page |
| limit | 10 | Polls per page, maximum 100 |
| topLimit | 5 | Top scorers, maximum 20 |

Example:

```http
GET /api/v1/sessions/{sessionId}/analytics?pollType=RATING&pollStatus=CLOSED&page=1&limit=10
```

### CSV Export

CSV export remains planned for the upcoming
analytics dashboard implementation phase.

---

## Analytics Calculation Rules

### Poll Participation Rate

    participationRate =
        totalResponses / eligibleParticipants × 100

A zero denominator produces a participation rate
of zero.

Participants joining after a poll closes are not
included in that poll's eligible participant count.

### Session Participation Rate

    overallParticipationRate =
        totalResponses / eligibleResponseOpportunities × 100

Eligible response opportunities are calculated
across the selected polls.

Draft polls contribute zero eligible response
opportunities.

### Option Distribution

    optionPercentage =
        optionVotes / totalResponses × 100

For multiple-choice polls, the sum of option
percentages may exceed 100 percent because a
participant can select multiple options.

### Response Time

    responseTime =
        submittedAt - openedAt

Response time is measured in milliseconds.

Minimum, maximum, and average response times
are calculated from valid persisted responses.

### Quiz Accuracy

    accuracyRate =
        correctResponses / totalQuizResponses × 100

A zero denominator produces an accuracy rate
of zero.

### Leaderboard Ranking

DENSE_RANK assigns equal ranks to participants
with equal total scores.

Secondary ordering uses:

1. Total score descending.
2. Correct answers descending.
3. Average response time ascending.
4. Participant identifier ascending.

Secondary ordering provides deterministic display
order without changing equal-score ranks.

---

## WebSocket API

WebSocket server:

    http://localhost:3003

Transport:

    websocket

### Connection Example

```typescript
import { io } from 'socket.io-client';

const socket = io('http://localhost:3003', {
  transports: ['websocket'],
  auth: {
    token: accessToken,
  },
});
```

This example assumes a valid access token and
an allowed browser origin.

Node.js test clients must provide an allowed
Origin header.

### Join Session Room

```typescript
socket.emit(
  'session:join',
  {
    sessionId: sessionId,
  },
  (response) => {
    console.log(response);
  },
);
```

### Leave Session Room

```typescript
socket.emit(
  'session:leave',
  {
    sessionId: sessionId,
  },
  (response) => {
    console.log(response);
  },
);
```

### Room Structure

| Room | Purpose |
|---|---|
| session:{sessionId} | Session-wide notifications |
| host:{sessionId} | Reserved host-specific notifications |
| user:{userId} | Private user notifications |

### Server Events

| Event | Description |
|---|---|
| session:updated | Session lifecycle update |
| session:ended | Session ended |
| poll:opened | Poll opened |
| poll:closed | Poll closed |
| results:updated | Poll results changed |
| leaderboard:updated | Leaderboard changed |
| submission:processed | Private successful submission notification |
| submission:failed | Private failed submission notification |
| auth:expired | Access token expired |

### Listen for Events

```typescript
socket.on('poll:opened', (event) => {
  console.log('Poll opened:', event);
});

socket.on('results:updated', (event) => {
  console.log('Results changed:', event);
});

socket.on('leaderboard:updated', (event) => {
  console.log('Leaderboard changed:', event);
});

socket.on('submission:processed', (event) => {
  console.log('Submission processed:', event);
});

socket.on('auth:expired', () => {
  console.log('Authentication expired');
});
```

### Real-Time Analytics Strategy

WebSocket events notify authorized clients that
results or leaderboard data has changed.

Clients retrieve updated data through authorized
REST endpoints.

This approach avoids broadcasting sensitive quiz
scores or unrestricted analytics information.

Frontend event-driven query invalidation,
deduplication, and request coordination remain
part of the upcoming frontend implementation.

### Reconnection Strategy

1. Reconnect using a valid JWT.
2. Rejoin the authorized session room.
3. Retrieve the latest session state through REST.
4. Restore active polls.
5. Retrieve the latest authorized analytics snapshots.
6. Resume receiving notifications.

Manual reconnection and state recovery have been
verified through integration testing.

Automatic frontend recovery and event deduplication
remain pending.

WebSocket notifications are best-effort messages.

PostgreSQL remains the source of truth.

---

## Swagger Documentation

| Service | URL |
|---|---|
| Auth Service | http://localhost:3001/docs |
| Session Service | http://localhost:3002/docs |
| Response Service | http://localhost:3003/docs |

OpenAPI JSON:

- http://localhost:3001/docs-json
- http://localhost:3002/docs-json
- http://localhost:3003/docs-json

Day 9 analytics response schema definitions:

- PollResultsResponseDto
- LeaderboardResponseDto
- PollAnalyticsResponseDto
- SessionAnalyticsResponseDto

Final generated OpenAPI schema verification
remains part of Day 9 completion.

Existing exported OpenAPI snapshots may require
refreshing after recent implementation changes.

---

## Health Check Endpoints

| Service | Liveness | Readiness |
|---|---|---|
| Auth | localhost:3001/health/live | localhost:3001/health/ready |
| Session | localhost:3002/health/live | localhost:3002/health/ready |
| Response | localhost:3003/health/live | localhost:3003/health/ready |

Example:

```powershell
Invoke-RestMethod `
    http://localhost:3001/health/ready

Invoke-RestMethod `
    http://localhost:3002/health/ready

Invoke-RestMethod `
    http://localhost:3003/health/ready
```

Health endpoints include the configured health
indicators. They do not independently guarantee
complete end-to-end Kafka processing health.

---

## Testing

### Backend Unit Tests

Run inside the required service directory:

```powershell
npm test -- --runInBand
```

### Build Verification

```powershell
npm run build
```

### Lint Verification

```powershell
npm run lint
```

### Production Dependency Audit

```powershell
npm audit --omit=dev
```

### Kafka Integration Testing

Run from the repository root:

```powershell
node scripts/test-kafka-integration.cjs
```

### WebSocket Authentication Testing

```powershell
node scripts/test-websocket-auth.cjs
```

### WebSocket Integration Testing

```powershell
node scripts/test-websocket-integration.cjs
```

### JWT Expiration Testing

```powershell
node scripts/test-websocket-expiry.cjs
```

### Reconnection Testing

```powershell
node scripts/test-websocket-reconnection.cjs
```

### Poll Results Testing

```powershell
node scripts/test-poll-results.cjs
```

### Participant Results Authorization

```powershell
node scripts/test-participant-results-access.cjs
```

### Leaderboard Integration

```powershell
node scripts/test-leaderboard-integration.cjs
```

### Real-Time Leaderboard

```powershell
node scripts/test-leaderboard-realtime.cjs
```

### Poll Analytics Integration

```powershell
node scripts/test-poll-analytics.cjs
```

### Session Analytics Integration

```powershell
node scripts/test-session-analytics.cjs
```

### Analytics Snapshot Consistency

```powershell
node scripts/test-analytics-consistency.cjs
```

Integration scripts require running services,
local test fixtures, and appropriate test credentials.

Configure required variables such as:

- TEST_HOST_EMAIL
- TEST_HOST_PASSWORD
- TEST_SECOND_HOST_EMAIL
- TEST_SECOND_HOST_PASSWORD
- TEST_OTHER_HOST_EMAIL
- TEST_OTHER_HOST_PASSWORD

Use the variable names required by each
individual test script.

Do not commit test passwords.

Some integration scripts create persistent
development fixtures.

Run them against the intended local development
environment, never against production data.

---

## Verified Test Results

### Day 8 — Backend and WebSocket Verification

Execution date: 12 December 2026.

| Test Category | Passed | Failed |
|---|---:|---:|
| Session Service unit tests | 131 | 0 |
| Response Service unit tests | 20 | 0 |
| WebSocket authentication | 7 | 0 |
| WebSocket integration | 15 | 0 |
| JWT expiration | 4 | 0 |
| Reconnection | 6 | 0 |
| Total | 183 | 0 |

### Day 9 — Analytics Integration Verification

Execution date: 13 December 2026.

| Test Category | Passed | Failed |
|---|---:|---:|
| Poll Results Integration | 13 | 0 |
| Participant Results Access | 15 | 0 |
| Leaderboard Integration | 30 | 0 |
| Real-Time Leaderboard | 10 | 0 |
| Poll Analytics Integration | 30 | 0 |
| Session Analytics Integration | 40 | 0 |
| Analytics Snapshot Consistency | 12 | 0 |
| Total | 150 | 0 |

These totals represent previously verified successful
executions of individual test categories.

They do not represent a single uninterrupted run
or a complete final regression test after all
Day 9 SQL and documentation changes.

### Historical Backend Quality Results

| Check | Session Service | Response Service |
|---|---|---|
| Build | PASS | PASS |
| Lint | PASS | PASS |
| Lint warnings | 0 | 0 |
| Lint errors | 0 | 0 |
| Unit suites | 8/8 | 4/4 |
| Production audit vulnerabilities | 0 | 0 |

These results were recorded during Day 8.

Final Day 9 build, lint, and dependency verification
must be recorded separately when available.

### Earlier Kafka Verification

| Test | Result |
|---|---|
| Kafka smoke tests | 5/5 PASS |
| Kafka submission integration | 22/22 PASS |

Historical test results are recorded separately
in the testing and performance report.

---

## Analytics Performance Optimization

### Benchmark Objective

The objective was to reduce PostgreSQL analytics
query execution latency without changing:

- API response contracts.
- Analytics calculation semantics.
- Database constraints.
- Production memory configuration.
- Existing database indexes.

### Benchmark Dataset

| Parameter | Value |
|---|---:|
| Participants | 2,000 |
| Total polls | 50 |
| Quiz polls | 10 |
| Rating polls | 40 |
| Responses | 100,000 |
| Measured SQL executions | 240 |

Synthetic benchmark data was generated inside
an isolated test database transaction.

The benchmark transaction was rolled back
after execution.

Synthetic data was inserted directly for SQL
benchmarking and does not represent Kafka
processing throughput.

### Identified Bottlenecks

PostgreSQL execution-plan analysis identified:

- Large intermediate participant eligibility joins.
- External sorting.
- Temporary storage usage.
- Inaccurate cardinality estimates.
- Expensive distinct-participant aggregation.

### Implemented Optimizations

#### Native Enum Filtering

Replaced text casts on poll type and status
columns with native PostgreSQL enum comparisons.

#### Participant Eligibility Reuse

Introduced eligibility calculations based on
distinct session and cutoff timestamp combinations.

#### Participant-Level Aggregation

Introduced participant-level response aggregation
to reduce expensive distinct counting.

Weighted response-time calculations preserve
the intended aggregation semantics.

#### Paginated Poll Analytics

Restricted eligibility calculations to the
selected page of polls.

### Before and After — Average Query Latency

| Query | Original (ms) | Optimized (ms) | Reduction |
|---|---:|---:|---:|
| Session Analytics Summary | 424.036 | 310.007 | 26.891% |
| Filtered Rating Analytics | 244.340 | 139.044 | 43.094% |
| Filtered Quiz Analytics | 58.606 | 49.608 | 15.353% |
| Session Poll Analytics | 37.204 | 30.173 | 18.899% |
| Session Poll Analytics Page 2 | 39.449 | 32.145 | 18.515% |
| Session Top Scorers | 38.004 | 39.406 | -3.689% |

### Before and After — P95 Query Latency

| Query | Original (ms) | Optimized (ms) | Reduction |
|---|---:|---:|---:|
| Session Analytics Summary | 632.168 | 471.720 | 25.381% |
| Filtered Rating Analytics | 334.414 | 165.705 | 50.449% |
| Filtered Quiz Analytics | 71.022 | 56.638 | 20.253% |
| Session Poll Analytics | 42.874 | 32.739 | 23.639% |
| Session Poll Analytics Page 2 | 49.969 | 40.225 | 19.500% |
| Session Top Scorers | 45.688 | 49.035 | -7.326% |

Negative reduction percentages indicate
increased execution latency.

### Temporary Storage Usage

| Query | Original Temp Blocks Written | Optimized Temp Blocks Written |
|---|---:|---:|
| Session Analytics Summary | 1,815 | 0 |
| Filtered Rating Analytics | 1,453 | 0 |

Temporary block writes were eliminated in both
affected benchmark scenarios.

### Performance Summary

- Five of six measured query scenarios improved.
- Maximum average latency reduction: 43.094%.
- Maximum P95 latency reduction: 50.449%.
- Temporary block writes eliminated in two scenarios.
- No additional database indexes introduced.
- No production memory configuration changes.

The Top Scorers query showed a small regression
of 3.689% in average latency and 7.326% in P95 latency.

This remains a documented performance trade-off.

### Memory Configuration Experiment

Transaction-local work_mem values of 4MB and
16MB were compared using the same synthetic dataset.

Increasing work_mem reduced temporary storage
usage for expensive aggregation queries but did
not consistently improve every query scenario.

The production memory configuration was not changed.

Increasing work_mem can increase memory consumption
across concurrent queries and execution-plan operations.

### Benchmark Reproduction

The isolated test database must be running with
all required migrations and permissions applied.

Configure the required test database credentials
before running benchmark scripts.

Build the Response Service first:

```powershell
cd services/response-service

npm run build

cd ../..
```

Run benchmark scripts:

```powershell
node scripts/benchmark-analytics-queries.cjs

node scripts/benchmark-large-analytics.cjs

node scripts/benchmark-sql-optimization.cjs
```

Generate the performance report:

```powershell
node scripts/generate-analytics-performance-report.cjs
```

The original SQL baseline must be available at:

    load-tests/baselines/session-analytics.baseline.ts

Benchmark evidence is generated under:

    load-tests/results/

### Benchmark Limitations

- Synthetic single-session dataset.
- Dense participant response coverage.
- Shared poll closing timestamps.
- Sequential SQL measurements.
- EXPLAIN ANALYZE instrumentation overhead.
- Potential cache and background activity effects.
- No concurrent HTTP workload measurement.
- No Kafka throughput measurement.
- Additional sparse-response and varied-cutoff
  verification remains deferred.

Final optimized-query correctness acceptance
requires appropriate regression verification.

These results must not be represented as
production API response times.

---

## Application Load Testing

The project requires load testing with at least
200 concurrent participants.

Planned performance measurements include:

- Request throughput.
- HTTP p95 latency.
- Response processing latency.
- WebSocket notification latency.
- Error rate.
- Kafka consumer lag.
- Database query performance.
- CPU and memory utilization.

Actual concurrent application load testing
results remain pending.

SQL benchmarks do not replace mandatory
application load testing.

Unit test execution times are not production
performance measurements.

No production-scale performance claims are made.

---

## Security

Implemented security controls include:

- RS256 JWT authentication.
- bcrypt password hashing.
- Role-based access control.
- Session ownership validation.
- Participant membership validation.
- Request and event validation.
- Authentication rate limiting.
- Submission rate limiting.
- WebSocket origin allowlisting.
- WebSocket payload size limits.
- JWT expiration enforcement.
- Private notification isolation.
- Restricted database permissions.
- Parameterized analytics queries.
- Host-only analytics access.
- Protected open quiz result visibility.
- Restricted short-text analytics exposure.
- Environment-based configuration.

Security requirements:

- Never commit environment secrets.
- Never commit private signing keys.
- Never expose password hashes.
- Never log sensitive credentials.
- Restore normal rate limits after local testing.
- Use TLS in production.
- Review dependencies and application security.

A successful dependency audit does not guarantee
complete application security.

---

## Known Limitations

- React frontend implementation is pending.
- CSV export is pending.
- Automatic frontend reconnection is pending.
- Event deduplication and snapshot reconciliation
  are pending.
- Dedicated real-time unit tests remain incomplete.
- WebSocket message rate limiting requires review.
- Token revocation is not implemented.
- Host and administrator provisioning requires
  requirement clarification.
- Multi-instance WebSocket coordination is pending.
- Session-end automatic room eviction is deferred.
- Kafka retry exhaustion requires further work.
- Remaining Kafka recovery evidence is incomplete.
- Transactional outbox design requires mentor
  confirmation.
- Top Scorers showed a small benchmark regression.
- SQL benchmark coverage is limited to synthetic
  workloads.
- Final optimized-query regression verification
  remains pending.
- Redis caching and pre-aggregated analytics are
  not implemented.
- Final Swagger schema verification is pending.
- Full application containerization is pending.
- Load testing with 200 or more participants
  is pending.

The platform is under active development.

---

## Troubleshooting

### PostgreSQL or Kafka Is Not Ready

```powershell
docker compose ps

docker compose logs postgres

docker compose logs kafka
```

Verify that the required containers are running
and healthy.

Do not delete database volumes during routine
troubleshooting.

### Database Connection Failure

Verify:

- Database host and port.
- Database username and password.
- Database name and schema.
- Service-specific database permissions.
- Applied migrations.

### JWT Authentication Failure

Verify:

- Matching public and private key pair.
- JWT issuer.
- JWT audience.
- Token expiration.
- Public key file location.

### WebSocket Connection Rejected

Verify:

- Response Service is running.
- Client uses WebSocket transport.
- Access token is valid.
- Connection origin is allowed.
- Session ownership or membership is valid.

### Real-Time Notifications Not Received

Verify:

- Kafka broker availability.
- Kafka consumer initialization.
- RealtimeModule integration.
- Lifecycle and response broadcast integration.
- Client room membership.
- Event listener registration.

### Analytics API Returns HTTP 403

Verify:

- JWT role.
- Session ownership.
- Participant membership.
- Requested poll status.
- Quiz result visibility restrictions.
- Host-only analytics authorization.

HTTP 403 may represent expected access control
behavior rather than an application error.

### Analytics Database Permission Error

Verify:

- Latest Auth Service migrations.
- Latest Session Service migrations.
- Latest Response Service migrations.
- Required cross-schema SELECT permissions.
- Correct Response Service database user.
- Correct target database.

Do not grant unrestricted database permissions
to resolve individual analytics access errors.

### Analytics Endpoint Returns HTTP 404

Verify:

- Response Service is running.
- Correct API prefix is used.
- AnalyticsModule is imported.
- Analytics controller is registered.
- Requested resource exists.
- Latest source code has been built or restarted.

### HTTP 429 During Testing

Authentication rate limiting may reject repeated
test login requests.

Allow the configured rate-limit window to reset
before executing another integration script.

Do not disable security controls merely to make
tests pass.

### Benchmark Execution Failure

Verify:

- Isolated test database is running.
- Test database credentials are configured.
- Required migrations are applied.
- Response Service has been built.
- Original SQL baseline is available.
- Benchmark output directory is writable.

Never execute synthetic large-dataset benchmark
scripts against production databases.

---

## Technical Documentation

| Document | Purpose |
|---|---|
| [Requirements](docs/requirements.md) | Functional and non-functional requirements |
| [User Stories](docs/user-stories.md) | User stories and acceptance criteria |
| [Architecture](docs/architecture.md) | System architecture and technical design |
| [Database Design](docs/database-design.md) | Database structure and constraints |
| [Authentication Design](docs/authentication-design.md) | Authentication and authorization |
| [Session Management](docs/session-management-design.md) | Session lifecycle and membership |
| [Poll Management](docs/poll-management-design.md) | Poll and quiz configuration |
| [Kafka Integration](docs/kafka-integration-design.md) | Asynchronous response processing |
| [Realtime Design](docs/realtime-websocket-design.md) | WebSocket architecture and security |
| [Analytics Design](docs/analytics-design.md) | Results, leaderboard, and analytics architecture |
| [Analytics Performance Report](docs/analytics-performance-report.md) | SQL benchmark methodology and measurements |
| [Testing Report](docs/testing-performance-report.md) | Actual test results and performance plan |
| [AI Utilization](docs/ai-utilization-report.md) | AI assistance and validation |
| [AI Log](AI_LOG.md) | Significant AI interactions |

---

## Development Workflow

The project follows a feature-based Git workflow.

Development process:

1. Analyze requirements.
2. Understand and design the feature.
3. Create a feature branch.
4. Implement the feature.
5. Execute necessary automated tests.
6. Review security and code quality.
7. Update documentation.
8. Commit changes.
9. Create a pull request.
10. Review and merge.

Testing is prioritized according to business
criticality, security requirements, integration
risk, and assignment evaluation criteria.

Sensitive configuration files must not be included
in commits.

---

## AI Utilization

ChatGPT has provided substantial assistance with
architecture, implementation code, debugging,
testing scripts, SQL optimization, performance
analysis, and documentation.

AI-generated suggestions require local verification
and independent technical review.

Observed test results are recorded separately
from expected results.

Unverified functionality and performance metrics
are explicitly marked as pending.

Significant AI interactions are recorded in AI_LOG.md
and the AI Utilization Report.

Developer reflection and independent understanding
must be completed before final evaluation.

---

## Development Roadmap

| Phase | Status |
|---|---|
| Day 1 — Requirements and Architecture | Completed |
| Day 2 — Backend Foundation | Completed |
| Day 3 — PostgreSQL Foundation | Implemented |
| Day 4 — Authentication | Implemented |
| Day 5 — Session Management | Implemented |
| Day 6 — Poll and Quiz Management | Implemented |
| Day 7 — Kafka Response Processing | Implemented |
| Day 8 — Real-Time WebSocket Integration | Implemented |
| Day 9 — Results, Leaderboard and Analytics | Implemented; final verification and PR pending |
| Day 10 — React Frontend Foundation | Next |
| Day 11 — Host and Participant Interfaces | Pending |
| Day 12 — Analytics Dashboard and CSV Export | Pending |
| Day 13 — Docker Deployment and Load Testing | Pending |
| Day 14 — Final Documentation and Demonstration | Pending |
| Part 2 — Production API Optimization | Awaiting access |

### Target Schedule

| Milestone | Target Date |
|---|---|
| Part 1 implementation | 19 December 2026 |
| Part 1 review and Part 2 access | Subject to mentor approval |
| Part 2 completion | 28 December 2026 |
| Final evaluation | 29 December 2026 |

The schedule depends on successful implementation,
mandatory testing, documentation, mentor review,
and production repository access.

---

## Author

**Aniket Gosavi**

Final-Year Computer Science and Engineering Student

Full-Stack Engineer Intern

Tekdi Technologies

GitHub:

https://github.com/mraniket404

---

Real-Time Live Polling & Feedback Platform

Individual Full-Stack Engineering Internship Project