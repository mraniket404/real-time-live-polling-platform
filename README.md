# Real-Time Live Polling & Feedback Platform

An event-driven full-stack platform for live polling,
quizzes, participant feedback, real-time notifications,
leaderboards, and session analytics.

**Developer:** Aniket Gosavi
**Organization:** Tekdi Technologies
**Project Type:** Individual Internship Assignment
**Role:** Full-Stack Engineer Intern
**Last Updated:** 17 December 2026
**Status:** Part 1 — Final Verification and Documentation

---

## 1. Project Overview

The platform enables hosts to create and manage live
sessions, configure polls and quizzes, collect participant
responses, and monitor results in real time.

Participants join sessions using unique join codes and
submit answers to active polls.

Apache Kafka separates response acceptance from
asynchronous response processing.

PostgreSQL provides persistent storage, response
aggregation, quiz scoring, leaderboards, and analytics.

Socket.IO delivers real-time notifications to authorized
hosts and participants.

The React frontend provides responsive interfaces for
session management, participation, and analytics.

The internship assignment consists of two parts:

- Part 1: Real-Time Live Polling & Feedback Platform.
- Part 2: API Optimization of Production Applications.

Part 2 depends on Part 1 acceptance and production
repository access.

---

## 2. Development Status

| Component | Status |
|---|---|
| Requirements Analysis | Completed |
| System Architecture | Implemented |
| Backend Foundation | Implemented |
| PostgreSQL Database | Implemented |
| Authentication and Authorization | Implemented |
| Session Management | Implemented |
| Participant Joining | Implemented |
| Poll and Quiz Management | Implemented |
| Kafka Infrastructure | Implemented |
| Transactional Outbox | Implemented |
| Asynchronous Response Processing | Implemented |
| Duplicate Submission Protection | Implemented |
| Consumer Idempotency | Implemented |
| Quiz Scoring | Implemented |
| Retry and Dead-Letter Handling | Implemented with limitations |
| WebSocket Authentication | Implemented |
| Real-Time Notifications | Implemented |
| Poll Results | Implemented |
| Quiz Leaderboard | Implemented |
| Poll Analytics | Implemented |
| Session Analytics | Implemented |
| Analytics Filtering and Pagination | Implemented |
| SQL Performance Optimization | Benchmarked |
| React Frontend | Implemented |
| Host Dashboard | Implemented |
| Participant Dashboard | Implemented |
| Responsive User Interface | Implemented |
| CSV Export | Implemented |
| Docker Deployment | Verified locally |
| 250 Concurrent Participant Test | Executed |
| Load Test Latency Target | Not achieved |
| Refresh Token Authentication | Implemented |
| Automatic Token Renewal | Manually reported successful |
| Hard Refresh Session Persistence | Verified |
| WebSocket Credential Renewal | Implemented |
| Final Documentation | In progress |
| Part 1 Mentor Acceptance | Pending |
| Part 2 API Optimization | Awaiting access |

Implementation status does not imply exhaustive
verification or production readiness.

---

## 3. Features

### 3.1 Authentication and Authorization

- User registration and login.
- RS256 JWT authentication.
- bcrypt password hashing.
- Role-based access control.
- ADMIN, HOST, and PARTICIPANT roles.
- Protected REST APIs.
- Request validation.
- Authentication rate limiting.
- Public-key verification across services.
- Automatic access token renewal.
- Refresh token rotation.
- Database-backed refresh token revocation.
- Authentication persistence across browser reloads.

Public registration creates PARTICIPANT accounts.

Host and administrator provisioning policies remain
subject to requirement clarification.

### 3.2 Authentication Session Persistence

During manual testing, users were observed to be logged
out after the 15-minute JWT access token expired.

The authentication system was enhanced with a refresh
token mechanism instead of simply increasing the
access token lifetime.

Implemented features:

- Short-lived JWT access tokens.
- 15-minute access token lifetime.
- Seven-day refresh session lifetime.
- Cryptographically generated opaque refresh tokens.
- SHA-256 refresh token hashing.
- HttpOnly cookies.
- SameSite Strict cookie configuration.
- Refresh token rotation.
- Token family tracking.
- Refresh token reuse detection.
- Refresh token revocation during logout.
- Trusted origin validation.
- Automatic frontend token renewal.
- Concurrent refresh request coordination.
- WebSocket credential renewal.

The refresh token mechanism is an engineering
enhancement beyond the explicit JWT authentication
requirement in the project brief.

### 3.3 Session Management

- Create, retrieve, update, and delete sessions.
- Unique session join codes.
- Host ownership validation.
- Session search, filtering, and pagination.
- Session scheduling.
- Session lifecycle management.
- Participant membership management.
- Concurrent membership protection.
- Late participant joining.
- Session state recovery.

Session lifecycle:

    DRAFT → LIVE → ENDED

### 3.4 Poll and Quiz Management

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

### 3.5 Participant Experience

- Join sessions using a unique join code.
- Retrieve the current session state.
- View active polls.
- Submit answers to supported poll types.
- Receive submission acceptance confirmation.
- Track asynchronous submission status.
- View authorized poll results.
- View quiz leaderboards.
- Recover session state after reconnection.
- Receive session and poll lifecycle notifications.

### 3.6 Asynchronous Response Processing

- Participant membership validation.
- Active session validation.
- Open poll validation.
- Answer configuration validation.
- One submission per participant and poll.
- Transactional submission acceptance.
- Transactional outbox persistence.
- Kafka-based asynchronous processing.
- Transactional response persistence.
- Duplicate event protection.
- Quiz score calculation.
- Submission processing status tracking.
- Retry and dead-letter infrastructure.

The transactional outbox design remains subject to
mentor confirmation against the original requirements.

### 3.7 Real-Time Communication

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
- Automatic reconnection implementation.
- Session state recovery.
- Access token renewal integration.

WebSocket notifications indicate that data has changed.

Clients retrieve updated snapshots through authorized
REST APIs rather than continuous polling loops.

### 3.8 Poll Results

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

### 3.9 Quiz Leaderboard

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

### 3.10 Poll Analytics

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

### 3.11 Session Analytics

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

### 3.12 CSV Export

- Poll analytics export.
- Session analytics export.
- Export of filtered analytics.
- Client-side CSV generation.
- Pagination-aware data retrieval.
- CSV value escaping.
- Spreadsheet formula injection protection.
- UTF-8 compatible export.

CSV export uses authorized analytics APIs.

### 3.13 Analytics Performance Optimization

- Native PostgreSQL enum comparisons.
- Reusable participant eligibility calculations.
- Participant-level response aggregation.
- Paginated poll eligibility calculations.
- Parameterized SQL queries.
- Consistent analytics snapshots using REPEATABLE READ.
- Restricted cross-schema database permissions.
- EXPLAIN ANALYZE execution-plan analysis.
- Before-and-after SQL benchmarking.

Redis caching and pre-aggregated analytics are deferred
until additional workload evidence justifies their
complexity.

---

## 4. Technology Stack

| Layer | Technology |
|---|---|
| Frontend | React |
| Frontend Language | TypeScript |
| Frontend Build Tool | Vite |
| Styling | Tailwind CSS |
| Routing | React Router |
| Server State | TanStack Query |
| HTTP Client | Axios |
| Form Management | React Hook Form |
| Schema Validation | Zod |
| Data Visualization | Recharts |
| Icons | Lucide React |
| Notifications | Sonner |
| Backend | NestJS |
| Backend Language | TypeScript |
| Database | PostgreSQL 17 |
| ORM | TypeORM |
| Analytics | PostgreSQL SQL, CTEs, Window Functions |
| Message Broker | Apache Kafka |
| Kafka Client | KafkaJS |
| Authentication | Passport, JWT RS256 |
| Password Hashing | bcrypt |
| Refresh Token Hashing | SHA-256 |
| Cookie Parsing | cookie-parser |
| Real-Time Communication | Socket.IO |
| Request Validation | class-validator |
| Event Validation | Zod |
| API Documentation | Swagger / OpenAPI |
| Unit Testing | Jest |
| HTTP Integration Testing | Supertest |
| Load Testing | Grafana k6 |
| SQL Benchmarking | EXPLAIN ANALYZE and BUFFERS |
| Code Quality | Oxlint |
| Reverse Proxy | Nginx |
| Containerization | Docker |
| Container Orchestration | Docker Compose |
| Version Control | Git and GitHub |

---

## 5. System Architecture

```mermaid
flowchart LR
    U[Host and Participant]
    F[React Frontend]
    N[Nginx Reverse Proxy]

    A[Auth Service]
    S[Session Service]
    O[Transactional Outbox]
    K[Apache Kafka]
    R[Response Service]
    D[(PostgreSQL)]
    W[Socket.IO Gateway]
    AN[Analytics Module]

    U --> F
    F --> N

    N -->|Authentication| A
    N -->|Session and Poll APIs| S
    N -->|Results and Analytics| R

    A --> D
    S --> D

    S --> O
    O --> K
    K --> R

    R --> D
    R -->|Processing Status| K
    K -->|Status Consumer| S

    R --> AN
    AN --> D

    R --> W
    W <-->|WebSocket| N
```

The backend consists of three independently runnable
NestJS services.

The local Docker deployment uses Nginx to provide a
single frontend origin and reverse-proxy access to
backend APIs and WebSocket connections.

### Architecture Principles

- Separation of service responsibilities.
- Event-driven response processing.
- Database-backed consistency.
- Idempotent message consumption.
- Resource-level authorization.
- Independent service execution.
- Restricted database access.
- Explicit failure handling.
- Event-driven frontend updates.
- Evidence-based performance optimization.

---

## 6. Backend Services

| Service | Port | Responsibility |
|---|---:|---|
| Auth Service | 3001 | Authentication, users, JWT issuance, refresh tokens |
| Session Service | 3002 | Sessions, polls, membership, submission acceptance |
| Response Service | 3003 | Response processing, scoring, results, analytics, notifications |
| PostgreSQL | 5432 | Persistent application data |
| Kafka | 9092 | Asynchronous event communication |
| React Development Server | 5173 | Frontend development |
| Nginx Frontend | 8080 | Containerized application |

### Auth Service

Responsible for:

- User registration.
- User authentication.
- Password verification.
- Access token generation.
- Refresh token rotation.
- Refresh session revocation.
- User profile retrieval.

### Session Service

Responsible for:

- Session lifecycle management.
- Poll and quiz management.
- Participant membership.
- Submission validation.
- Submission reservation.
- Transactional outbox publishing.
- Submission status synchronization.

### Response Service

Responsible for:

- Kafka event consumption.
- Idempotent response persistence.
- Quiz scoring.
- Poll results.
- Leaderboard calculation.
- Session and poll analytics.
- Real-time notifications.

---

## 7. Repository Structure

```text
real-time-live-polling-platform/
├── services/
│   ├── auth-service/
│   │   ├── src/
│   │   ├── scripts/
│   │   ├── Dockerfile
│   │   └── .env.example
│   ├── session-service/
│   │   ├── src/
│   │   ├── Dockerfile
│   │   └── .env.example
│   └── response-service/
│       ├── src/
│       ├── Dockerfile
│       └── .env.example
├── frontend/
│   ├── src/
│   │   ├── api/
│   │   ├── components/
│   │   ├── config/
│   │   ├── constants/
│   │   ├── features/
│   │   ├── hooks/
│   │   ├── lib/
│   │   ├── types/
│   │   └── utils/
│   ├── Dockerfile
│   ├── nginx.conf
│   └── .env.example
├── database/
│   ├── init/
│   └── tests/
├── scripts/
├── docs/
├── load-tests/
│   ├── baselines/
│   ├── scripts/
│   ├── data/
│   └── results/
├── postman/
├── compose.yaml
├── .env.example
├── .gitignore
├── AI_LOG.md
└── README.md
```

Generated dependencies, build artifacts, private keys,
local environment files, and sensitive load-test data
must not be committed.

The structure above represents the main project
directories rather than every individual source file.

---

## 8. Getting Started

### 8.1 Prerequisites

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

### 8.2 Clone Repository

```powershell
git clone https://github.com/mraniket404/real-time-live-polling-platform.git

cd real-time-live-polling-platform
```

Repository access may be required.

### 8.3 Install Dependencies

Run from the repository root:

```powershell
$directories = @(
    "services/auth-service",
    "services/session-service",
    "services/response-service",
    "frontend"
)

foreach ($directory in $directories) {
    Push-Location $directory

    npm ci

    $exitCode = $LASTEXITCODE

    Pop-Location

    if ($exitCode -ne 0) {
        throw "Installation failed: $directory"
    }
}
```

### 8.4 Configure Environment Variables

Create local environment files from the available
examples without overwriting existing configuration.

```powershell
$directories = @(
    ".",
    "services/auth-service",
    "services/session-service",
    "services/response-service",
    "frontend"
)

foreach ($directory in $directories) {
    $example = Join-Path $directory ".env.example"
    $target = Join-Path $directory ".env"

    if ((Test-Path $example) -and !(Test-Path $target)) {
        Copy-Item $example $target
    }
}
```

Replace placeholder credentials with local development
values.

Database credentials must match the PostgreSQL roles
created during database initialization.

Never commit actual environment secrets.

### 8.5 Generate JWT Keys

Generate a key pair only if the required keys do not
already exist.

```powershell
cd services/auth-service

node scripts/generate-jwt-keys.cjs

cd ../..
```

Create public-key directories:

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

The private signing key must remain restricted to
the Auth Service.

Replacing an existing key pair invalidates tokens
signed using the previous private key.

---

## 9. Docker Deployment

### 9.1 Start Complete Application

After configuring environment variables and JWT keys:

```powershell
docker compose up -d --build
```

### 9.2 Verify Container Status

```powershell
docker compose ps -a
```

Expected service status:

| Service | Expected Status |
|---|---|
| postgres | Healthy |
| kafka | Healthy |
| kafka-init | Exited (0) |
| auth-migrate | Exited (0) |
| session-migrate | Exited (0) |
| response-migrate | Exited (0) |
| auth-service | Healthy |
| session-service | Healthy |
| response-service | Healthy |
| frontend | Healthy |

Migration and initialization containers are one-shot
services. Exited (0) indicates successful execution.

### 9.3 Access Application

Frontend:

    http://localhost:8080

Backend Swagger documentation:

    http://localhost:3001/docs
    http://localhost:3002/docs
    http://localhost:3003/docs

### 9.4 Reverse Proxy Configuration

| Frontend Route | Destination |
|---|---|
| /gateway/auth/ | Auth Service |
| /gateway/session/ | Session Service |
| /gateway/response/ | Response Service |
| /socket.io/ | Response Service WebSocket Gateway |

Nginx provides:

- Frontend static file serving.
- SPA routing fallback.
- Backend API reverse proxying.
- WebSocket upgrade forwarding.
- Same-origin frontend API access.

### 9.5 Restart Application

```powershell
docker compose restart
```

### 9.6 Stop Application

```powershell
docker compose down
```

Do not use docker compose down -v during routine
development or troubleshooting.

Removing volumes deletes persistent database and
Kafka data.

### 9.7 Inspect Logs

```powershell
docker compose logs --tail=100 auth-service

docker compose logs --tail=100 session-service

docker compose logs --tail=100 response-service

docker compose logs --tail=100 frontend
```

### 9.8 Deployment Verification

Verified on 17 December 2026:

- Docker image compilation completed.
- All six long-running services were healthy.
- All four initialization and migration services
  exited successfully.
- Refresh token database table was present.
- Frontend was accessible through localhost:8080.
- Authentication survived a hard browser refresh.

Fresh-install reproducibility and public HTTPS
deployment require additional verification.

---

## 10. Local Development Without Full Containerization

Start PostgreSQL and Kafka:

```powershell
docker compose up -d postgres kafka
```

Apply migrations in dependency order:

```powershell
cd services/auth-service

npm run migration:run

cd ../session-service

npm run migration:run

cd ../response-service

npm run migration:run

cd ../..
```

Create Kafka topics:

```powershell
powershell.exe -NoProfile `
    -ExecutionPolicy Bypass `
    -File scripts/create-kafka-topics.ps1
```

Start the backend services in separate terminals.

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

Terminal 4:

```powershell
cd frontend

npm run dev
```

Development frontend:

    http://localhost:5173

Do not run local services on ports already occupied
by the corresponding Docker containers.

### Development Seed Data

Configure the required seed environment variables.

```powershell
powershell.exe -NoProfile `
    -ExecutionPolicy Bypass `
    -File scripts/seed.ps1
```

Seeded responses are development fixtures and do not
represent Kafka integration or load-testing evidence.

---

## 11. Environment Configuration

### Database Configuration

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
| JWT_PRIVATE_KEY_PATH | keys/private.pem |
| JWT_PUBLIC_KEY_PATH | keys/public.pem |
| JWT_ISSUER | live-polling-auth |
| JWT_AUDIENCE | live-polling-platform |
| JWT_ACCESS_TOKEN_TTL | 900 seconds |

### Refresh Token Configuration

The Auth Service supports configuration for:

- Refresh token lifetime.
- Refresh cookie name.
- Secure cookie behavior.
- Trusted browser origins.

Development session lifetime:

    Access token: 15 minutes
    Refresh session: 7 days

Local HTTP development may use a non-Secure cookie.

Production deployment must use HTTPS and Secure
refresh cookies.

Refer to the Auth Service environment configuration
and refresh token configuration module for exact
supported environment variable names.

### Kafka Configuration

| Variable | Description |
|---|---|
| KAFKA_BROKERS | Kafka broker addresses |
| KAFKA_CLIENT_ID | Service-specific client ID |
| KAFKA_CONSUMER_GROUP_ID | Consumer group |
| KAFKA_LIFECYCLE_GROUP_ID | Lifecycle consumer group |
| KAFKA_CONNECTION_TIMEOUT | Connection timeout |
| KAFKA_REQUEST_TIMEOUT | Request timeout |
| KAFKA_RETRY_COUNT | Kafka client retry configuration |
| KAFKA_RETRY_INITIAL_TIME | Initial retry delay |

Local development broker:

    localhost:9092

Docker internal broker:

    kafka:29092

### WebSocket Configuration

| Variable | Development Value |
|---|---|
| WS_ALLOWED_ORIGINS | Allowed frontend origins |
| WS_PING_INTERVAL | 25000 |
| WS_PING_TIMEOUT | 20000 |
| WS_MAX_HTTP_BUFFER_SIZE | 100000 |

Heartbeat values are expressed in milliseconds.

### Frontend Configuration

| Variable | Development Value |
|---|---|
| VITE_APP_NAME | LivePoll |
| VITE_AUTH_API_URL | http://localhost:3001/api/v1 |
| VITE_SESSION_API_URL | http://localhost:3002/api/v1 |
| VITE_RESPONSE_API_URL | http://localhost:3003/api/v1 |
| VITE_SOCKET_URL | http://localhost:3003 |
| VITE_API_TIMEOUT | 10000 |

Docker production builds use relative reverse-proxy
paths for API requests.

Service-specific environment examples remain the
primary configuration reference.

---

## 12. Database Architecture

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
| auth | refresh_tokens |
| session | sessions |
| session | polls |
| session | options |
| session | session_participants |
| session | submission_requests |
| session | outbox_events |
| response | responses |
| response | response_options |

### Database Relationships

```mermaid
erDiagram
    USERS ||--o{ REFRESH_TOKENS : owns
    USERS ||--o{ SESSIONS : hosts
    USERS ||--o{ SESSION_PARTICIPANTS : joins

    SESSIONS ||--o{ POLLS : contains
    SESSIONS ||--o{ SESSION_PARTICIPANTS : includes

    POLLS ||--o{ OPTIONS : contains
    POLLS ||--o{ RESPONSES : receives
    POLLS ||--o{ SUBMISSION_REQUESTS : accepts

    USERS ||--o{ RESPONSES : submits
    USERS ||--o{ SUBMISSION_REQUESTS : requests

    RESPONSES ||--o{ RESPONSE_OPTIONS : selects
    OPTIONS ||--o{ RESPONSE_OPTIONS : references
```

The diagram represents the principal logical
relationships between domain entities.

### Database Protections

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

### Refresh Token Table

| Column | Purpose |
|---|---|
| id | Unique token identifier |
| user_id | Associated user |
| token_hash | SHA-256 token hash |
| family_id | Refresh session family |
| expires_at | Token expiration |
| revoked_at | Token revocation timestamp |
| replaced_by_token_id | Replacement token reference |
| created_at | Creation timestamp |

Indexes support user, token family, and expiration
lookups.

Raw refresh tokens are not stored in PostgreSQL.

### Analytics Database Access

The Response Service receives restricted read
permissions for required columns in the Auth and
Session schemas.

The Response Service must not receive unrestricted
access to user credentials or unrelated data.

Analytics queries use parameterized SQL and
REPEATABLE READ transactions.

PostgreSQL remains the source of truth.

---

## 13. Authentication Architecture

### Login and Token Renewal

```mermaid
sequenceDiagram
    participant C as React Client
    participant A as Auth Service
    participant D as PostgreSQL
    participant W as WebSocket Gateway

    C->>A: Login credentials
    A->>D: Verify user
    A->>D: Store refresh token hash
    A-->>C: Access token and HttpOnly cookie

    C->>W: Connect using access token

    Note over C: Access token approaches expiry

    C->>A: POST /auth/refresh
    A->>D: Validate and rotate refresh token
    A-->>C: New access token and refresh cookie

    C->>W: Reconnect using renewed token

    C->>A: POST /auth/logout
    A->>D: Revoke refresh token family
    A-->>C: Clear refresh cookie
```

### Access Token

- RS256 signed JWT.
- 15-minute lifetime.
- User identity and role claims.
- Issuer and audience validation.
- Public-key verification across services.

### Refresh Token

- Cryptographically generated opaque token.
- SHA-256 hashed database representation.
- Seven-day refresh session lifetime.
- HttpOnly cookie transport.
- SameSite Strict configuration.
- Rotation after successful renewal.
- Token family tracking.
- Reuse detection.
- Revocation during logout.

### Frontend Renewal Strategy

- Refresh before access token expiration.
- Coordinate concurrent refresh requests.
- Renew credentials when required.
- Retry eligible read requests after authentication
  recovery.
- Avoid automatically replaying failed mutations.
- Reconnect WebSocket using renewed credentials.
- Clear authentication state when the session is
  no longer valid.

Existing access tokens remain valid until their
expiration even after refresh session revocation.

---

## 14. Kafka Architecture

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

The single-broker configuration is not highly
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
    S->>S: Persist transactional outbox event
    S-->>P: 202 Accepted

    S->>K: Publish response event
    K->>R: Consume response event

    R->>D: Persist response and score
    D-->>R: Commit transaction

    R->>K: Publish processing status
    R->>W: Broadcast notifications
    W-->>P: Private submission notification

    R->>K: Commit consumer offset
```

HTTP 202 indicates acceptance for asynchronous
processing.

It does not indicate that response persistence has
already completed.

### Idempotency Strategy

Duplicate protection uses:

- Unique submission reservation per participant
  and poll.
- Unique response event identifiers.
- Unique persisted response per participant and poll.
- Transactional response persistence.
- Consumer offset commitment after durable processing.

Kafka delivery is treated as at-least-once.

Database constraints prevent duplicate final
responses when events are replayed.

### Retry and Dead-Letter Strategy

- Invalid events are handled through dead-letter
  infrastructure.
- Permanent processing errors are separated from
  transient errors.
- Transient failures use retry events and backoff.
- Consumer offsets are not committed before the
  required processing operation succeeds.

The exhausted transient retry path requires further
implementation and verification.

---

## 15. REST API Reference

Base API prefix:

    /api/v1

### Authentication APIs

| Method | Endpoint | Description |
|---|---|---|
| POST | /api/v1/auth/register | Register participant |
| POST | /api/v1/auth/login | Authenticate user |
| POST | /api/v1/auth/refresh | Renew access token |
| POST | /api/v1/auth/logout | Revoke refresh session |
| GET | /api/v1/auth/me | Retrieve authenticated profile |
| GET | /api/v1/auth/admin/users/statistics | Retrieve read-only user role statistics (ADMIN only) |
| GET | /api/v1/auth/admin/users | Search, filter and paginate registered users (ADMIN only) |

Refresh and logout requests use the configured
refresh cookie and trusted origin validation.

### Session APIs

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

| Method | Endpoint | Authorized Roles |
|---|---|---|
| GET | /api/v1/polls/:pollId/results | Host, Participant |
| GET | /api/v1/sessions/:sessionId/leaderboard | Host, Participant |
| GET | /api/v1/polls/:pollId/analytics | Host |
| GET | /api/v1/sessions/:sessionId/analytics | Host |

Resource-level authorization is enforced in addition
to role-based authorization.

Hosts must own the requested session.

Participants must belong to the requested session
and satisfy applicable result visibility rules.

### Leaderboard Query Parameters

| Parameter | Default | Description |
|---|---:|---|
| page | 1 | Page number |
| limit | 10 | Entries per page, maximum 100 |

### Session Analytics Query Parameters

| Parameter | Default | Description |
|---|---|---|
| pollType | None | Filter by poll type |
| pollStatus | None | Filter by poll status |
| from | None | Inclusive opening start timestamp |
| to | None | Inclusive opening end timestamp |
| page | 1 | Poll analytics page |
| limit | 10 | Polls per page, maximum 100 |
| topLimit | 5 | Top scorers, maximum 20 |

CSV export is generated by the frontend using
authorized analytics responses.

---

## 16. WebSocket API

Development WebSocket server:

    http://localhost:3003

Docker frontend origin:

    http://localhost:8080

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

The connection requires a valid access token and
an allowed browser origin.

### Client Events

| Event | Purpose |
|---|---|
| session:join | Join authorized session room |
| session:leave | Leave session room |

### Join Session Room

```typescript
socket.emit(
  'session:join',
  {
    sessionId,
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
| host:{sessionId} | Host-specific notifications |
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
| submission:processed | Successful submission notification |
| submission:failed | Failed submission notification |
| auth:expired | Access token expired |

### Reconnection Strategy

1. Obtain a valid access token.
2. Reconnect using the valid JWT.
3. Rejoin the authorized session room.
4. Retrieve the latest session state.
5. Restore active polls.
6. Retrieve authorized results and analytics.
7. Resume receiving notifications.

The frontend implements event deduplication,
query invalidation, and automatic reconnection.

Complete automated verification of all reconnect
and token renewal scenarios remains pending.

WebSocket notifications are best-effort messages.

PostgreSQL remains the source of truth.

---

## 17. Frontend Architecture

The frontend is implemented using React and
TypeScript with a feature-based structure.

### Authentication Interface

- Login page.
- Registration page.
- Protected routes.
- Role-based navigation.
- Session restoration.
- Automatic access token renewal.
- Logout handling.

### Host Interface

- Host dashboard.
- Session creation and management.
- Session search and filtering.
- Session studio.
- Poll and quiz builder.
- Poll lifecycle controls.
- Live poll results.
- Quiz leaderboard.
- Poll analytics.
- Session analytics.
- CSV export.

### Participant Interface

- Join session dashboard.
- Session code validation.
- Live participation interface.
- Single-choice answers.
- Multiple-choice answers.
- Rating answers.
- Short-text answers.
- Submission status display.
- Poll results.
- Quiz leaderboard.

### State Management

TanStack Query manages:

- Server state.
- Query caching.
- Request coordination.
- Mutation state.
- Event-driven invalidation.
- Loading and error states.

React Context manages authentication state.

### User Interface Design

The frontend uses a consistent design system with:

- Responsive layouts.
- Reusable components.
- Accessible form controls.
- Loading states.
- Empty states.
- Error states.
- Connection status indicators.
- Mobile-friendly navigation.
- Data visualization.

Responsive layouts are implemented, but exhaustive
cross-device and accessibility audits remain pending.

---

## 18. Analytics Calculation Rules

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
percentages may exceed 100 percent.

### Response Time

    responseTime =
        submittedAt - openedAt

Response time is measured in milliseconds.

### Quiz Accuracy

    accuracyRate =
        correctResponses / totalQuizResponses × 100

A zero denominator produces an accuracy rate of zero.

### Leaderboard Ranking

DENSE_RANK assigns equal ranks to participants with
equal total scores.

Secondary ordering uses:

1. Total score descending.
2. Correct answers descending.
3. Average response time ascending.
4. Participant identifier ascending.

Secondary ordering provides deterministic display
without changing equal-score ranks.

---

## 19. Analytics Performance Optimization

### Benchmark Objective

Reduce PostgreSQL analytics query execution latency
without changing:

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

Synthetic data was generated inside an isolated
test database transaction.

The benchmark transaction was rolled back after
execution.

These measurements represent SQL execution
performance, not end-to-end HTTP or Kafka latency.

### Identified Bottlenecks

- Large intermediate participant eligibility joins.
- External sorting.
- Temporary storage usage.
- Inaccurate cardinality estimates.
- Expensive distinct-participant aggregation.

### Implemented Optimizations

- Native enum filtering.
- Participant eligibility reuse.
- Participant-level aggregation.
- Paginated poll eligibility calculations.

### Average Query Latency

| Query | Original (ms) | Optimized (ms) | Reduction |
|---|---:|---:|---:|
| Session Analytics Summary | 424.036 | 310.007 | 26.891% |
| Filtered Rating Analytics | 244.340 | 139.044 | 43.094% |
| Filtered Quiz Analytics | 58.606 | 49.608 | 15.353% |
| Session Poll Analytics | 37.204 | 30.173 | 18.899% |
| Session Poll Analytics Page 2 | 39.449 | 32.145 | 18.515% |
| Session Top Scorers | 38.004 | 39.406 | -3.689% |

### P95 Query Latency

| Query | Original (ms) | Optimized (ms) | Reduction |
|---|---:|---:|---:|
| Session Analytics Summary | 632.168 | 471.720 | 25.381% |
| Filtered Rating Analytics | 334.414 | 165.705 | 50.449% |
| Filtered Quiz Analytics | 71.022 | 56.638 | 20.253% |
| Session Poll Analytics | 42.874 | 32.739 | 23.639% |
| Session Poll Analytics Page 2 | 49.969 | 40.225 | 19.500% |
| Session Top Scorers | 45.688 | 49.035 | -7.326% |

Negative reductions indicate increased latency.

### Temporary Storage Usage

| Query | Original Temp Blocks | Optimized Temp Blocks |
|---|---:|---:|
| Session Analytics Summary | 1815 | 0 |
| Filtered Rating Analytics | 1453 | 0 |

### Performance Summary

- Five of six measured query scenarios improved.
- Maximum average latency reduction: 43.094%.
- Maximum P95 latency reduction: 50.449%.
- Temporary block writes eliminated in two scenarios.
- No additional database indexes introduced.
- No production memory configuration changes.

The Top Scorers query showed a small regression.

This remains a documented performance trade-off.

### Memory Configuration Experiment

Transaction-local work_mem values of 4MB and 16MB
were compared.

Increasing work_mem reduced temporary storage usage
but did not consistently improve every scenario.

Production memory configuration was not changed.

### Benchmark Reproduction

Configure the isolated test database and build the
Response Service before executing benchmark scripts.

```powershell
node scripts/benchmark-analytics-queries.cjs

node scripts/benchmark-large-analytics.cjs

node scripts/benchmark-sql-optimization.cjs
```

Benchmark results are stored under:

    load-tests/results/

Detailed methodology is documented in the analytics
performance report.

---

## 20. Application Load Testing

### Objective

Evaluate concurrent response submission behavior
using at least 200 participants.

### Testing Tool

Grafana k6.

### Workload

- 250 virtual users.
- One submission per participant.
- Concurrent submissions against an active poll.
- HTTP acceptance validation.
- Submission status verification.
- Database persistence verification.
- Duplicate response checks.

### Recorded Test Results

| Metric | First Run | Optimization Experiment |
|---|---:|---:|
| Concurrent participants | 250 | 250 |
| Accepted submissions | 0 | 250 |
| Rejected submissions | 250 | 0 |
| Acceptance rate | 0% | 100% |
| Average HTTP latency | 633.82 ms | 816.67 ms |
| P95 HTTP latency | 1056.40 ms | 1442.66 ms |
| P99 HTTP latency | 1095.09 ms | 1501.51 ms |
| Maximum HTTP latency | 1097.50 ms | 1513.61 ms |
| Error rate | 100% | 0% |

The first run was unsuccessful.

The second run accepted all 250 submissions but
did not satisfy the configured P95 latency target
of 500 milliseconds.

### Database Persistence Verification

Following the successful acceptance run:

| Metric | Observed Result |
|---|---:|
| Persisted responses | 250 |
| Unique participants | 250 |
| Unique event identifiers | 250 |
| Duplicate responses | 0 |
| Processed submissions | 250 |

### Optimization Experiment

The experiment included:

- Increased database connection pool capacity.
- Combined submission and outbox persistence queries.

The measured P95 latency increased during the
experiment.

Because the two runs had different acceptance
outcomes, they are not directly comparable as a
controlled performance benchmark.

The experimental code changes were reverted.

A fresh successful load test of the reverted
implementation has not been recorded.

### Performance Conclusion

The experiment demonstrated successful acceptance
and persistence of 250 concurrent submissions.

However:

- The P95 latency target was not achieved.
- The current reverted implementation requires
  additional controlled performance verification.
- No production-scale throughput claim is made.
- SQL benchmarks do not replace HTTP load testing.

---

## 21. Testing and Verification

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

### Integration Testing

Available integration scripts include:

```powershell
node scripts/test-kafka-integration.cjs

node scripts/test-websocket-auth.cjs

node scripts/test-websocket-integration.cjs

node scripts/test-websocket-expiry.cjs

node scripts/test-websocket-reconnection.cjs

node scripts/test-poll-results.cjs

node scripts/test-participant-results-access.cjs

node scripts/test-leaderboard-integration.cjs

node scripts/test-leaderboard-realtime.cjs

node scripts/test-poll-analytics.cjs

node scripts/test-session-analytics.cjs

node scripts/test-analytics-consistency.cjs
```

Integration scripts require running services,
appropriate credentials, and local test fixtures.

Never execute development test scripts against
production data.

### Historical WebSocket Verification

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

### Historical Analytics Verification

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

### Earlier Kafka Verification

| Test | Result |
|---|---|
| Kafka smoke tests | 5/5 PASS |
| Kafka submission integration | 22/22 PASS |

These results represent historical individual test
executions rather than a final uninterrupted
regression test.

### Authentication Session Persistence Verification

Execution date: 17 December 2026.

| Verification | Result |
|---|---|
| Docker image compilation | Passed |
| Database authentication | Passed |
| Database migrations | Successful |
| Refresh token table creation | Verified |
| Long-running services | 6/6 Healthy |
| Migration and initialization services | 4/4 Successful |
| Application accessibility | Verified |
| Login | Manually verified |
| Hard browser refresh | Passed |
| Automatic token renewal | Manually reported successful |
| Cookie attribute inspection | Detailed evidence pending |
| WebSocket credential renewal | Implementation completed |
| Refresh token reuse security tests | Pending |
| Dedicated automated refresh tests | Pending |

Observed results are recorded separately from
expected results.

---

## 22. Swagger and Health Checks

### Swagger Documentation

| Service | URL |
|---|---|
| Auth Service | http://localhost:3001/docs |
| Session Service | http://localhost:3002/docs |
| Response Service | http://localhost:3003/docs |

OpenAPI JSON:

    http://localhost:3001/docs-json
    http://localhost:3002/docs-json
    http://localhost:3003/docs-json

Exported OpenAPI snapshots may require refreshing
after recent authentication changes.

### Health Check Endpoints

| Service | Liveness | Readiness |
|---|---|---|
| Auth | localhost:3001/health/live | localhost:3001/health/ready |
| Session | localhost:3002/health/live | localhost:3002/health/ready |
| Response | localhost:3003/health/live | localhost:3003/health/ready |

Health endpoints verify configured health indicators.

They do not independently guarantee complete
end-to-end Kafka processing health.

---

## 23. Security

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
- Cryptographically generated refresh tokens.
- SHA-256 refresh token hashing.
- HttpOnly refresh cookie configuration.
- SameSite Strict cookie configuration.
- Trusted origin validation.
- Refresh token rotation.
- Token family reuse detection.
- Refresh session revocation.
- CSV formula injection protection.
- Environment-based configuration.

### Security Requirements

- Never commit environment secrets.
- Never commit private signing keys.
- Never expose password hashes.
- Never log access or refresh tokens.
- Never commit sensitive load-test data.
- Restore normal rate limits after local testing.
- Use HTTPS and Secure cookies in production.
- Review dependencies and application security.
- Restrict database permissions to required access.

A successful dependency audit does not guarantee
complete application security.

---

## 24. Known Limitations

- Part 1 mentor acceptance remains pending.
- Host and administrator provisioning requires
  requirement clarification.
- Transactional outbox design requires mentor
  confirmation.
- Kafka transient retry exhaustion requires
  additional work.
- Remaining Kafka recovery evidence is incomplete.
- Dedicated real-time unit tests remain incomplete.
- WebSocket message rate limiting requires review.
- Multi-instance WebSocket coordination is pending.
- Session-end automatic room eviction is deferred.
- WebSocket notifications are best-effort.
- Complete snapshot version reconciliation is
  not implemented.
- Existing JWT access tokens remain valid until
  expiration after logout.
- Strict refresh token rotation can revoke a session
  during overlapping token reuse.
- Cross-tab refresh coordination depends on browser
  support.
- Cross-tab account switching and logout coordination
  require additional review.
- Dedicated automated refresh token security tests
  remain pending.
- Production HTTPS deployment has not been verified.
- Fresh-install deployment reproducibility requires
  additional verification.
- The load-test P95 latency target was not achieved.
- The reverted submission implementation requires
  a fresh controlled load test.
- Top Scorers SQL benchmarking showed a small
  performance regression.
- SQL benchmarks use synthetic workloads.
- Redis caching and pre-aggregated analytics are
  not implemented.
- Final Swagger schema verification remains pending.
- Comprehensive accessibility and cross-browser
  verification remain pending.
- Part 2 production repository access is pending.

The platform is intended for local internship
demonstration and technical evaluation.

Production readiness is not claimed.

---

## 25. Troubleshooting

### PostgreSQL or Kafka Is Not Ready

```powershell
docker compose ps -a

docker compose logs postgres

docker compose logs kafka
```

Do not remove persistent volumes during routine
troubleshooting.

### Missing Docker Services

```powershell
docker compose config --services
```

Verify that the complete application configuration
contains all required backend, frontend, database,
Kafka, and initialization services.

### Docker Build Failure

Verify:

- Required Dockerfiles exist.
- package.json contains required dependencies.
- package-lock.json is synchronized.
- Environment configuration is available.
- TypeScript compilation succeeds.

### Database Password Authentication Failure

PostgreSQL error 28P01 indicates an authentication
failure.

Verify:

- Configured database username.
- Configured database password.
- Existing PostgreSQL role credentials.
- Docker Compose environment overrides.
- Service-specific environment files.

Synchronize the intended credentials without
deleting database volumes.

### Migration Failure

```powershell
docker compose logs --tail=100 auth-migrate

docker compose logs --tail=100 session-migrate

docker compose logs --tail=100 response-migrate
```

After correcting the underlying issue:

```powershell
docker compose up -d --no-build
```

### JWT Authentication Failure

Verify:

- Matching public and private key pair.
- JWT issuer.
- JWT audience.
- Token expiration.
- Public key file location.

### Unexpected Logout

Verify:

- Refresh cookie availability.
- Cookie configuration.
- Refresh token expiration.
- Trusted browser origin.
- Refresh API response.
- Frontend authentication state.
- Refresh token database availability.

### WebSocket Connection Rejected

Verify:

- Response Service availability.
- WebSocket transport configuration.
- Access token validity.
- Allowed connection origin.
- Session ownership or membership.
- Reverse proxy WebSocket forwarding.

### Real-Time Notifications Not Received

Verify:

- Kafka broker availability.
- Kafka consumer initialization.
- RealtimeModule integration.
- Lifecycle and response broadcasts.
- Client room membership.
- Frontend event listeners.

### Analytics API Returns HTTP 403

Verify:

- JWT role.
- Session ownership.
- Participant membership.
- Requested poll status.
- Quiz result visibility restrictions.

HTTP 403 may represent expected access control
behavior rather than an application error.

### Analytics Database Permission Error

Verify:

- Latest service migrations.
- Required cross-schema SELECT permissions.
- Correct Response Service database user.
- Correct target database.

Do not grant unrestricted database permissions
to resolve individual analytics access errors.

### HTTP 429 During Testing

Allow the configured rate-limit window to reset.

Any temporary load-test rate-limit configuration
must be restored after testing.

Do not permanently disable security controls
merely to make tests pass.

### Frontend Blank Page

Verify:

- Frontend build configuration.
- API environment variables.
- Nginx configuration.
- Browser console errors.
- Backend service availability.

### Benchmark Execution Failure

Verify:

- Isolated test database availability.
- Test database credentials.
- Required migrations.
- Response Service build.
- Original SQL baseline.
- Writable benchmark output directory.

Never execute synthetic large-dataset benchmark
scripts against production databases.

---

## 26. Technical Documentation

| Document | Purpose |
|---|---|
| [Requirements](docs/requirements.md) | Functional and non-functional requirements |
| [User Stories](docs/user-stories.md) | User stories and acceptance criteria |
| [Architecture](docs/architecture.md) | System architecture and technical design |
| [Database Design](docs/database-design.md) | Database structure and constraints |
| [Authentication Design](docs/authentication-design.md) | Authentication and authorization |
| [Authentication Session Persistence](docs/auth-session-persistence.md) | Refresh token implementation and engineering justification |
| [Session Management](docs/session-management-design.md) | Session lifecycle and membership |
| [Poll Management](docs/poll-management-design.md) | Poll and quiz configuration |
| [Kafka Integration](docs/kafka-integration-design.md) | Asynchronous response processing |
| [Realtime Design](docs/realtime-websocket-design.md) | WebSocket architecture and security |
| [Analytics Design](docs/analytics-design.md) | Results, leaderboard, and analytics |
| [Analytics Performance Report](docs/analytics-performance-report.md) | SQL benchmark methodology and measurements |
| [Frontend Design](docs/frontend-design.md) | Frontend architecture and user interface |
| [Load Testing Report](docs/load-testing-report.md) | Concurrent workload measurements |
| [Deployment Guide](docs/deployment-guide.md) | Application deployment |
| [Testing Report](docs/testing-performance-report.md) | Test results and performance evidence |
| [AI Utilization](docs/ai-utilization-report.md) | AI assistance and validation |
| [AI Log](AI_LOG.md) | Significant AI interactions |

Documentation files and exported API specifications
must be checked for completeness before submission.

---

## 27. Development Workflow and AI Utilization

### Development Workflow

The project follows a feature-based Git workflow.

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

### AI Utilization

ChatGPT has provided substantial assistance with:

- Architecture and technical design.
- Backend implementation.
- Frontend implementation.
- Database schema and migrations.
- Kafka integration.
- WebSocket integration.
- Authentication session persistence.
- Testing scripts.
- SQL optimization.
- Performance analysis.
- Docker troubleshooting.
- Technical documentation.

AI-generated suggestions require independent
technical review and local verification.

Observed results are distinguished from expected
results.

Unverified functionality and performance metrics
are explicitly marked as pending.

Significant AI interactions are recorded in AI_LOG.md
and the AI Utilization Report.

Developer reflection and independent understanding
must be completed before final evaluation.

---

## 28. Development Roadmap

| Phase | Status |
|---|---|
| Requirements and Architecture | Completed |
| Backend Foundation | Implemented |
| PostgreSQL Foundation | Implemented |
| Authentication | Implemented |
| Session Management | Implemented |
| Poll and Quiz Management | Implemented |
| Kafka Response Processing | Implemented |
| Real-Time WebSocket Integration | Implemented |
| Results, Leaderboard and Analytics | Implemented |
| SQL Performance Optimization | Benchmarked |
| React Frontend Foundation | Implemented |
| Host and Participant Interfaces | Implemented |
| Analytics Dashboard and CSV Export | Implemented |
| Docker Deployment | Verified locally |
| Concurrent Load Testing | Executed with limitations |
| Authentication Session Persistence | Implemented |
| PR #12 Documentation and Review | In progress |
| Final Part 1 Documentation | In progress |
| Part 1 Mentor Review | Pending |
| Part 2 Production API Optimization | Awaiting access |

### Target Schedule

| Milestone | Target Date |
|---|---|
| Part 1 implementation and preparation | 19 December 2026 |
| Part 1 mentor review | Subject to mentor availability |
| Part 2 repository access | Subject to Part 1 acceptance |
| Part 2 completion | 28 December 2026 |
| Final evaluation | 29 December 2026 |

The schedule depends on implementation readiness,
mandatory verification, documentation, mentor
review, and production repository access.

### Part 2 Planned Activities

- Understand the assigned production application.
- Identify key frontend and backend user flows.
- Record existing API calls.
- Identify duplicate and redundant requests.
- Identify unnecessary payloads and overfetching.
- Measure baseline API latency.
- Implement justified optimizations.
- Preserve existing application behavior.
- Compare before-and-after performance.
- Document risks and regression verification.
- Submit changes through reviewed pull requests.

Part 2 implementation has not started.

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
