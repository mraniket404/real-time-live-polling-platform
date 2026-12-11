
# Real-Time Live Polling & Feedback Platform

An event-driven full-stack platform for live polling, quizzes, participant feedback, real-time results, and session analytics.

**Developer:** Aniket Gosavi
**Organization:** Tekdi Technologies
**Role:** Full-Stack Engineer Intern
**Project Type:** Individual Internship Project
**Status:** In Development
**Current Phase:** Kafka Integration
**Last Updated:** 11 December 2026

---

## 1. Project Overview

The Real-Time Live Polling & Feedback Platform enables hosts to create and manage live sessions, conduct polls and quizzes, collect participant responses, and visualize results.

The system is designed to support concurrent participant submissions through asynchronous event processing, database-level integrity constraints, and real-time communication.

The internship assignment consists of two parts:

- **Part 1:** Real-Time Live Polling & Feedback Platform.
- **Part 2:** API Optimization of Production Applications.

Part 2 will begin after Part 1 review and repository access approval.

## 2. Development Progress

| Module | Status |
|---|---|
| Requirements Analysis | Implemented |
| System Architecture | Initial Design Completed |
| NestJS Backend Foundation | Implemented |
| PostgreSQL Database Foundation | Implemented |
| Authentication and Authorization | Implemented |
| Session Management | Implemented |
| Participant Joining | Implemented |
| Poll and Quiz Management | Implemented |
| Kafka Infrastructure | Next Phase |
| Response Submission API | Planned |
| Kafka Producer and Consumer | Planned |
| Duplicate Submission Prevention | Planned |
| Consumer Idempotency | Planned |
| Retry and Dead Letter Queue | Planned |
| Real-Time WebSocket Communication | Planned |
| Quiz Scoring and Leaderboard | Planned |
| React Frontend | Planned |
| Analytics and CSV Export | Planned |
| Complete Docker Deployment | Planned |
| 200+ Participant Load Testing | Planned |
| Production API Optimization | Awaiting Part 1 Review |

Implementation status does not imply that all regression tests or production-readiness checks have been completed.

## 3. Features

### 3.1 Authentication and Authorization

- User registration and login.
- Secure password hashing using bcrypt.
- RS256 JWT authentication.
- Role-based access control.
- Admin, Host, and Participant roles.
- Authenticated user profile retrieval.
- Duplicate email registration protection.
- Configurable rate limiting.
- Helmet security headers.
- CORS configuration.
- Standardized API error responses.

Public registration creates Participant accounts only.

Host provisioning and administrative permissions remain subject to policy confirmation.

### 3.2 Session Management

- Session creation, retrieval, update, and deletion.
- Host-specific session ownership.
- Cryptographically secure join codes.
- Session search, filtering, and pagination.
- Controlled session lifecycle.
- Concurrent operation protection.
- Automatic closure of open polls when a session ends.

### 3.3 Participant Management

- Join sessions using unique join codes.
- Idempotent participant membership.
- Concurrent joining protection.
- Late-joiner support.
- Active poll retrieval.
- Participant-safe session snapshots.
- State recovery for existing participants.

### 3.4 Poll and Quiz Management

- Single-choice polls.
- Multiple-choice polls.
- Rating polls.
- Short-text polls.
- Quiz configuration.
- Correct-answer configuration.
- Configurable quiz points.
- Poll creation, retrieval, update, and deletion.
- Poll opening and closing.
- Search, filtering, and pagination.
- Host ownership validation.
- Transactional poll and option persistence.
- Concurrent poll creation protection.
- Participant-safe response mapping.
- Batch option retrieval to avoid N+1 queries.

### 3.5 Event-Driven Response Processing — Planned

- Apache Kafka producer and consumer.
- Asynchronous participant response processing.
- Duplicate response prevention.
- Idempotent event processing.
- Consumer offset management.
- Retry processing.
- Dead Letter Queue.
- Automated quiz scoring.

### 3.6 Real-Time Communication — Planned

- WebSocket-based live updates.
- Live poll lifecycle notifications.
- Real-time result distribution.
- Connection status monitoring.
- Automatic reconnection.
- State recovery after reconnection.

### 3.7 Analytics — Planned

- Poll participation rates.
- Session participation rates.
- Option distribution.
- Average response time.
- Average ratings.
- Quiz leaderboards.
- Top scorers.
- CSV export.

## 4. Technology Stack

| Category | Technology |
|---|---|
| Frontend | React, TypeScript |
| Backend | NestJS, TypeScript |
| Database | PostgreSQL 17 |
| ORM | TypeORM |
| Event Broker | Apache Kafka |
| Kafka Client | KafkaJS |
| Real-Time Communication | Socket.IO |
| Authentication | JWT RS256, Passport.js |
| Password Hashing | bcrypt |
| API Documentation | Swagger / OpenAPI |
| Unit Testing | Jest |
| Integration Testing | Supertest |
| Database Testing | SQL |
| Functional Testing | Node.js |
| Load Testing | k6 |
| Static Analysis | Oxlint |
| Infrastructure | Docker, Docker Compose |
| Version Control | Git, GitHub |

Kafka, KafkaJS, Socket.IO, React, and k6 represent planned implementation milestones.

## 5. System Architecture

The application follows a service-oriented architecture with three independently runnable backend services.

```mermaid
flowchart TD
    FE[React Frontend - Planned]

    A[Auth Service]
    S[Session Service]
    R[Response Service]

    K[Apache Kafka - Planned]
    W[Socket.IO Gateway - Planned]

    FE -.-> A
    FE -.-> S
    FE -.-> R

    S -.-> K
    K -.-> R
    R -.-> W
    W -.-> FE

    subgraph DB[PostgreSQL]
        AS[Auth Schema]
        SS[Session Schema]
        RS[Response Schema]
    end

    A --> AS
    S --> SS
    R --> RS
```

Dashed connections represent planned functionality.

### Service Responsibilities

| Service | Responsibility | Port |
|---|---|---:|
| Auth Service | Identity management and authentication | 3001 |
| Session Service | Sessions, polls, quizzes and participant memberships | 3002 |
| Response Service | Database foundation and planned response processing | 3003 |
| Frontend | Planned React user interface | 5173 |
| PostgreSQL | Relational data persistence | 5432 |
| Kafka | Planned asynchronous event processing | 9092 |

For detailed architecture decisions, refer to:

[System Architecture](docs/architecture.md)

## 6. Repository Structure

```text
real-time-live-polling-platform/
├── services/
│   ├── auth-service/
│   │   ├── src/
│   │   │   ├── auth/
│   │   │   ├── common/
│   │   │   ├── config/
│   │   │   ├── database/
│   │   │   ├── health/
│   │   │   └── users/
│   │   ├── scripts/
│   │   └── test/
│   │
│   ├── session-service/
│   │   ├── src/
│   │   │   ├── auth/
│   │   │   ├── common/
│   │   │   ├── config/
│   │   │   ├── database/
│   │   │   ├── health/
│   │   │   ├── sessions/
│   │   │   ├── polls/
│   │   │   ├── options/
│   │   │   └── session-participants/
│   │   └── test/
│   │
│   └── response-service/
│       ├── src/
│       │   ├── common/
│       │   ├── config/
│       │   ├── database/
│       │   ├── health/
│       │   ├── responses/
│       │   └── response-options/
│       └── test/
│
├── database/
│   ├── init/
│   └── tests/
├── scripts/
├── docs/
├── frontend/
├── load-tests/
├── postman/
├── compose.yaml
├── .env.example
├── .gitignore
├── AI_LOG.md
└── README.md
```

Frontend, load-tests, and postman directories are reserved for subsequent milestones and may not yet contain tracked files.

## 7. Prerequisites

Install the following tools:

- Node.js 24 LTS.
- npm.
- Git.
- Docker Desktop.
- Docker Compose.
- Windows PowerShell.
- Visual Studio Code or another code editor.

### Development Environment

| Tool | Version |
|---|---|
| Node.js | 24.15.0 |
| npm | 11.12.1 |
| PostgreSQL | 17 |
| Docker Engine | 29.10.1 |
| Docker Compose | 5.8.1 |

Verify installation:

```powershell
node --version
npm --version
git --version
docker --version
docker compose version
```

## 8. Installation and Setup

### 8.1 Clone the Repository

```powershell
git clone https://github.com/mraniket404/real-time-live-polling-platform.git

cd real-time-live-polling-platform
```

Repository access may be required.

### 8.2 Install Backend Dependencies

From the repository root:

```powershell
$services = @(
    "auth-service",
    "session-service",
    "response-service"
)

foreach ($service in $services) {
    Push-Location "services/$service"

    try {
        npm ci

        if ($LASTEXITCODE -ne 0) {
            throw "Installation failed: $service"
        }
    }
    finally {
        Pop-Location
    }
}
```

Each backend service maintains its own dependency configuration and lockfile.

## 9. Environment Configuration

Create missing environment files without overwriting existing configuration.

```powershell
if (!(Test-Path .env)) {
    Copy-Item .env.example .env
}

$services = @(
    "auth-service",
    "session-service",
    "response-service"
)

foreach ($service in $services) {
    $directory = "services/$service"

    if (!(Test-Path "$directory/.env")) {
        Copy-Item "$directory/.env.example" "$directory/.env"
    }
}
```

### 9.1 Root Environment Variables

File: `.env`

```env
POSTGRES_DB=live_polling_db
POSTGRES_USER=postgres
POSTGRES_PASSWORD=replace_with_local_admin_password
POSTGRES_PORT=5432

AUTH_DB_PASSWORD=replace_with_auth_password
SESSION_DB_PASSWORD=replace_with_session_password
RESPONSE_DB_PASSWORD=replace_with_response_password
```

### 9.2 Auth Service Environment

File: `services/auth-service/.env`

```env
PORT=3001
NODE_ENV=development

DB_HOST=127.0.0.1
DB_PORT=5432
DB_NAME=live_polling_db
DB_USERNAME=auth_user
DB_PASSWORD=replace_with_auth_password
DB_SCHEMA=auth

JWT_PRIVATE_KEY_PATH=keys/private.pem
JWT_PUBLIC_KEY_PATH=keys/public.pem
JWT_ACCESS_TOKEN_TTL=900
JWT_ISSUER=live-polling-auth
JWT_AUDIENCE=live-polling-platform

CORS_ORIGINS=http://localhost:5173

RATE_LIMIT_TTL=60000
RATE_LIMIT_MAX=100
AUTH_LOGIN_RATE_LIMIT=5
AUTH_REGISTER_RATE_LIMIT=5

SEED_ENABLED=false
SEED_PASSWORD=replace_with_local_seed_password
```

### 9.3 Session Service Environment

File: `services/session-service/.env`

```env
PORT=3002
NODE_ENV=development

DB_HOST=127.0.0.1
DB_PORT=5432
DB_NAME=live_polling_db
DB_USERNAME=session_service_user
DB_PASSWORD=replace_with_session_password
DB_SCHEMA=session

JWT_PUBLIC_KEY_PATH=keys/public.pem
JWT_ISSUER=live-polling-auth
JWT_AUDIENCE=live-polling-platform

CORS_ORIGINS=http://localhost:5173

RATE_LIMIT_TTL=60000
RATE_LIMIT_MAX=100
SESSION_JOIN_RATE_LIMIT=10

SEED_ENABLED=false
```

### 9.4 Response Service Environment

File: `services/response-service/.env`

```env
PORT=3003
NODE_ENV=development

DB_HOST=127.0.0.1
DB_PORT=5432
DB_NAME=live_polling_db
DB_USERNAME=response_user
DB_PASSWORD=replace_with_response_password
DB_SCHEMA=response

SEED_ENABLED=false
```

Service database passwords must match the corresponding PostgreSQL role passwords.

Use the latest service-specific `.env.example` files as the configuration reference.

Never commit actual environment files, credentials, or private signing keys.

## 10. JWT Key Configuration

Generate the RSA signing and verification keys during initial setup.

```powershell
cd services/auth-service

node scripts/generate-jwt-keys.cjs

cd ../..
```

Copy the public verification key into the Session Service.

```powershell
New-Item -ItemType Directory `
    -Path services/session-service/keys `
    -Force

Copy-Item `
    services/auth-service/keys/public.pem `
    services/session-service/keys/public.pem
```

The Auth Service signs JWT access tokens using its private key.

The Session Service verifies access tokens using the corresponding public key.

Never copy the private signing key into other services.

Existing keys must not be regenerated unnecessarily.

## 11. PostgreSQL Setup

Ensure Docker Desktop is running.

Start PostgreSQL:

```powershell
docker compose up -d postgres
```

Verify container status:

```powershell
docker compose ps
```

Verify database readiness:

```powershell
docker exec live-polling-postgres pg_isready -U postgres -d live_polling_db
```

Inspect database logs:

```powershell
docker compose logs postgres
```

The database initialization script is located at:

```text
database/init/01-initialize-database.sh
```

Initialization scripts execute only when PostgreSQL initializes a fresh database volume.

Changing environment variables does not automatically modify passwords for existing PostgreSQL roles.

## 12. Database Architecture

The project uses one PostgreSQL database with three service-owned schemas.

| Schema | Database Role |
|---|---|
| auth | auth_user |
| session | session_service_user |
| response | response_user |

### Business Tables

| Table | Responsibility |
|---|---|
| auth.users | User identities and roles |
| session.sessions | Live session information |
| session.polls | Poll and quiz configuration |
| session.options | Poll answer options |
| session.session_participants | Participant memberships |
| response.responses | Participant responses |
| response.response_options | Selected response options |

### Database Design Principles

- UUID-based identifiers.
- Normalized relational schema.
- Primary key constraints.
- Foreign key constraints.
- Unique constraints.
- Check constraints.
- Explicit indexes.
- Restricted cross-schema permissions.
- Transactional persistence.
- Pessimistic row-level locking.
- Disabled automatic schema synchronization.

Detailed documentation:

[Database Design](docs/database-design.md)

## 13. Database Migrations

Migrations must execute in dependency order:

1. Auth Service.
2. Session Service.
3. Response Service.

### Auth Service

```powershell
cd services/auth-service

npm run migration:run
npm run migration:show

cd ../..
```

### Session Service

```powershell
cd services/session-service

npm run migration:run
npm run migration:show

cd ../..
```

### Response Service

```powershell
cd services/response-service

npm run migration:run
npm run migration:show

cd ../..
```

Stop immediately if any migration fails.

Migration rollback must follow the reverse dependency order.

Rollback and reapplication should be tested against an isolated test database.

## 14. Development Seed Data

Seed scripts provide synthetic data for local development and testing.

Before execution:

- Set `SEED_ENABLED=true` in all three service environment files.
- Configure a valid local `SEED_PASSWORD` in the Auth Service.
- Ensure all migrations have completed.
- Verify that the database is a permitted local development database.

Execute:

```powershell
powershell.exe -NoProfile -ExecutionPolicy Bypass -File .\scripts\seed.ps1
```

### Seed Dataset

| Entity | Records |
|---|---:|
| Users | 13 |
| Sessions | 3 |
| Polls | 6 |
| Options | 16 |
| Session Participants | 20 |
| Responses | 30 |
| Response Options | 24 |
| Total | 112 |

Existing development records may increase these totals.

### Development Accounts

| Role | Email |
|---|---|
| Admin | admin@example.com |
| Host | host1@example.com |
| Host | host2@example.com |
| Participant | participant1@example.com |

Passwords are supplied through local environment configuration.

Seeded responses are direct database fixtures, not Kafka-generated responses.

Disable seed execution after use:

```env
SEED_ENABLED=false
```

Never execute development seed scripts against a production database.

## 15. Running Backend Services

Open three separate terminals from the repository root.

### Terminal 1 — Auth Service

```powershell
cd services/auth-service

npm run start:dev
```

### Terminal 2 — Session Service

```powershell
cd services/session-service

npm run start:dev
```

### Terminal 3 — Response Service

```powershell
cd services/response-service

npm run start:dev
```

### Verify Service Readiness

```powershell
Invoke-RestMethod http://localhost:3001/health/ready

Invoke-RestMethod http://localhost:3002/health/ready

Invoke-RestMethod http://localhost:3003/health/ready
```

All services require valid database configuration.

## 16. API Reference

All business APIs use the following version prefix:

```text
/api/v1
```

Protected endpoints require:

```http
Authorization: Bearer <access_token>
Content-Type: application/json
```

### 16.1 Authentication API

Base URL:

```text
http://localhost:3001/api/v1
```

| Method | Endpoint | Access | Success Status |
|---|---|---|---|
| POST | /auth/register | Public | 201 |
| POST | /auth/login | Public | 200 |
| GET | /auth/me | Authenticated | 200 |

### Registration Example

```json
{
  "name": "Example Participant",
  "email": "participant@example.com",
  "password": "ExamplePassword@123"
}
```

Public registration does not allow clients to assign Host or Admin roles.

### Login Example

```json
{
  "email": "participant@example.com",
  "password": "ExamplePassword@123"
}
```

Successful login returns an access token, token type, expiration duration, and safe user profile.

### 16.2 Session Management API

Base URL:

```text
http://localhost:3002/api/v1
```

| Method | Endpoint | Role | Success Status |
|---|---|---|---|
| POST | /sessions | HOST | 201 |
| GET | /sessions | HOST | 200 |
| GET | /sessions/:id | HOST | 200 |
| PATCH | /sessions/:id | HOST | 200 |
| DELETE | /sessions/:id | HOST | 204 |
| POST | /sessions/:id/start | HOST | 200 |
| POST | /sessions/:id/end | HOST | 200 |
| POST | /sessions/join | PARTICIPANT | 200 |
| GET | /sessions/:id/state | PARTICIPANT | 200 |

### Create Session Example

```json
{
  "title": "JavaScript Fundamentals Workshop",
  "description": "Interactive live polling session"
}
```

### Join Session Example

```json
{
  "joinCode": "JS2026"
}
```

The example join code requires the corresponding seeded session to be available.

### Session Search and Pagination

```http
GET /api/v1/sessions?search=JavaScript&status=DRAFT&page=1&limit=10
```

Supported parameters:

| Parameter | Description |
|---|---|
| search | Search session title and description |
| status | Filter by session status |
| page | Page number |
| limit | Records per page |

Only sessions owned by the authenticated host are returned.

### 16.3 Poll Management API

Base URL:

```text
http://localhost:3002/api/v1
```

| Method | Endpoint | Role | Success Status |
|---|---|---|---|
| POST | /sessions/:id/polls | HOST | 201 |
| GET | /sessions/:id/polls | HOST | 200 |
| GET | /polls/:id | HOST | 200 |
| PATCH | /polls/:id | HOST | 200 |
| DELETE | /polls/:id | HOST | 204 |
| POST | /polls/:id/open | HOST | 200 |
| POST | /polls/:id/close | HOST | 200 |

All poll management endpoints require a valid JWT, the HOST role, and appropriate resource ownership.

## 17. Poll Types and Configuration

| Poll Type | Description |
|---|---|
| SINGLE_CHOICE | Select one option |
| MULTIPLE_CHOICE | Select multiple options |
| RATING | Submit a numeric rating |
| SHORT_TEXT | Submit a text response |

### Single-Choice Poll

```json
{
  "question": "Which programming language do you prefer?",
  "type": "SINGLE_CHOICE",
  "options": [
    {
      "text": "JavaScript"
    },
    {
      "text": "Java"
    },
    {
      "text": "Python"
    }
  ]
}
```

### Multiple-Choice Poll

```json
{
  "question": "Which technologies have you used?",
  "type": "MULTIPLE_CHOICE",
  "options": [
    {
      "text": "React"
    },
    {
      "text": "Node.js"
    },
    {
      "text": "PostgreSQL"
    }
  ]
}
```

### Rating Poll

```json
{
  "question": "How would you rate this session?",
  "type": "RATING",
  "ratingMin": 1,
  "ratingMax": 5
}
```

### Short-Text Poll

```json
{
  "question": "What did you learn from this session?",
  "type": "SHORT_TEXT"
}
```

### Quiz Configuration

```json
{
  "question": "What does REST stand for?",
  "type": "SINGLE_CHOICE",
  "isQuiz": true,
  "points": 10,
  "options": [
    {
      "text": "Representational State Transfer",
      "isCorrect": true
    },
    {
      "text": "Remote Execution State Transfer",
      "isCorrect": false
    }
  ]
}
```

### Poll Validation Rules

- Questions contain 3 to 500 characters.
- Choice polls require 2 to 10 options.
- Option text contains 1 to 200 characters.
- Duplicate options are rejected.
- Rating boundaries are between 1 and 10.
- Rating minimum must be less than rating maximum.
- Rating and short-text polls cannot contain options.
- Quiz points are between 1 and 100.
- Single-choice quizzes require exactly one correct answer.
- Multiple-choice quizzes require at least one correct answer.
- Normal polls cannot contain correct answers.
- Normal polls must have zero points.

These are current implementation rules and remain subject to project requirement review.

## 18. Poll Search, Filtering and Pagination

Endpoint:

```http
GET /api/v1/sessions/:id/polls
```

| Parameter | Description | Default |
|---|---|---|
| search | Search poll questions | None |
| type | Filter by poll type | None |
| status | Filter by poll status | None |
| isQuiz | Filter quizzes or normal polls | None |
| page | Page number | 1 |
| limit | Records per page | 10 |

Maximum page size: 100.

Example:

```http
GET /api/v1/sessions/:id/polls?type=SINGLE_CHOICE&isQuiz=true&page=1&limit=10
```

Example empty response:

```json
{
  "data": [],
  "meta": {
    "page": 1,
    "limit": 10,
    "total": 0,
    "totalPages": 0,
    "hasNextPage": false,
    "hasPreviousPage": false
  }
}
```

The listing endpoint returns a paginated object.

Individual poll retrieval returns a single poll response object.

## 19. Lifecycle Management

### Session Lifecycle

```mermaid
stateDiagram-v2
    [*] --> DRAFT
    DRAFT --> LIVE: Start session
    LIVE --> ENDED: End session
```

| Operation | DRAFT | LIVE | ENDED |
|---|---|---|---|
| Update session | Allowed | Rejected | Rejected |
| Delete session | Allowed | Rejected | Rejected |
| Start session | Allowed | Rejected | Rejected |
| End session | Rejected | Allowed | Rejected |
| Participant joining | Rejected | Allowed | Rejected |
| Member state recovery | Rejected | Allowed | Allowed |

Deletion remains subject to database integrity constraints.

### Poll Lifecycle

```mermaid
stateDiagram-v2
    [*] --> DRAFT
    DRAFT --> OPEN: Open poll
    OPEN --> CLOSED: Close poll
    CLOSED --> [*]
```

Lifecycle rules:

- Newly created polls have DRAFT status.
- Only draft polls can be modified or deleted.
- Polls can be opened only within live sessions.
- Closed polls cannot be reopened.
- Ending a session automatically closes its open polls.

## 20. Concurrency and Data Consistency

The system uses database-level protections rather than relying only on frontend restrictions.

Implemented mechanisms include:

- Unique email constraints.
- Unique participant membership constraints.
- Unique session join codes.
- Transactional poll and option persistence.
- Session-first pessimistic row-level locking.
- Consistent database snapshots for poll retrieval.
- Batch option retrieval.
- Parameterized database queries.

The planned response processing pipeline will additionally use:

- Unique event identifiers.
- Unique participant and poll response constraints.
- Kafka consumer idempotency.
- Consumer offset commits after database transactions.
- Retry and Dead Letter Queue processing.

Database response uniqueness constraints exist, but the Kafka-based response submission workflow is not yet implemented.

## 21. Swagger Documentation

| Service | Swagger UI | OpenAPI JSON |
|---|---|---|
| Auth Service | http://localhost:3001/docs | http://localhost:3001/docs-json |
| Session Service | http://localhost:3002/docs | http://localhost:3002/docs-json |
| Response Service | http://localhost:3003/docs | http://localhost:3003/docs-json |

Use the Swagger Authorize option to provide a valid JWT access token.

Export the Session Service OpenAPI specification:

```powershell
Invoke-WebRequest `
    -Uri "http://localhost:3002/docs-json" `
    -OutFile "docs/openapi/session-service.openapi.json"
```

## 22. Health Monitoring

Each backend service exposes:

```http
GET /health/live
GET /health/ready
```

Liveness indicates application availability.

Readiness verifies database connectivity.

Database-dependent readiness is expected to return HTTP 503 when PostgreSQL is unavailable.

## 23. Testing and Quality Assurance

### Unit Tests

Execute within the relevant backend service:

```powershell
npm test -- --runInBand
```

### Production Build

```powershell
npm run build
```

### Static Analysis

```powershell
npm run lint -- --deny-warnings
```

### Production Dependency Audit

```powershell
npm audit --omit=dev
```

Audit results depend on the installed dependencies and current vulnerability database.

### Isolated Test Database

| Configuration | Value |
|---|---|
| Container | live-polling-postgres-test |
| Database | live_polling_test_db |
| Host | 127.0.0.1 |
| Port | 5433 |

Create a local `.env.test` file:

```env
POSTGRES_DB=live_polling_test_db
POSTGRES_USER=postgres
POSTGRES_PASSWORD=replace_with_test_admin_password

AUTH_DB_PASSWORD=replace_with_test_auth_password
SESSION_DB_PASSWORD=replace_with_test_session_password
RESPONSE_DB_PASSWORD=replace_with_test_response_password
```

Start a new isolated test container if one does not already exist:

```powershell
$initPath = (Resolve-Path database/init).Path

docker run -d `
    --name live-polling-postgres-test `
    --env-file .env.test `
    -p 127.0.0.1:5433:5432 `
    --mount "type=bind,source=$initPath,target=/docker-entrypoint-initdb.d,readonly" `
    postgres:17
```

If the container already exists:

```powershell
docker start live-polling-postgres-test
```

Apply migrations and seed the isolated database using test-specific service credentials and environment variables before executing integration tests.

### End-to-End Testing

From the repository root:

```powershell
powershell.exe -NoProfile -ExecutionPolicy Bypass -File .\scripts\test-e2e.ps1
```

### Authentication E2E Testing

```powershell
powershell.exe -NoProfile -ExecutionPolicy Bypass -File .\scripts\test-auth-e2e.ps1
```

### Database Verification

```powershell
powershell.exe -NoProfile -ExecutionPolicy Bypass -File .\scripts\verify-database.ps1
```

The database test suite is located in:

```text
database/tests/
```

It includes primary key, foreign key, unique constraint, check constraint, permission, transaction, index, concurrency, and seed integrity verification.

### Session API Testing

Run the following scripts individually from the project root:

```powershell
node scripts/test-session-crud.cjs

node scripts/test-session-lifecycle.cjs

node scripts/test-session-joining.cjs

node scripts/test-session-state.cjs

node scripts/test-late-joiner.cjs

node scripts/test-session-swagger.cjs
```

### Poll API Testing

```powershell
node scripts/test-poll-creation.cjs

node scripts/test-poll-retrieval.cjs

node scripts/test-poll-update-delete.cjs

node scripts/test-poll-lifecycle.cjs

node scripts/test-poll-pagination.cjs

node scripts/test-poll-swagger.cjs
```

Allow rate-limit windows to reset between functional test suites when required:

```powershell
Start-Sleep -Seconds 65
```

Run security testing separately using the original configured rate limits:

```powershell
node scripts/test-session-security.cjs
```

Functional tests require local seed accounts and running backend services.

Restore temporary testing configuration after execution.

Some test scripts retain temporary database fixtures for inspection.

Do not execute development regression scripts against a production database.

## 24. Recorded Testing Results

The following results represent recorded historical test executions.

| Verification | Result |
|---|---|
| Authentication Unit Tests | 83/83 Passed |
| Authentication E2E Tests | 120/120 Passed |
| Session Unit Tests | 9/9 Passed |
| Session CRUD Tests | 20/20 Passed |
| Session Lifecycle Tests | 18/18 Passed |
| Participant Joining Tests | 18/18 Passed |
| Session Swagger Tests | 20/20 Passed |
| Poll Management | Functional testing performed; final regression evidence pending |
| 200+ Participant Load Testing | Pending |

These results do not represent a fresh consolidated regression run.

Detailed test outcomes, failures, corrections, and pending verification requirements are maintained in:

[Testing and Performance Report](docs/testing-performance-report.md)

## 25. Security Practices

The project implements:

- Environment-based credential configuration.
- Git exclusion of local secrets.
- Separate PostgreSQL service roles.
- Restricted cross-schema permissions.
- bcrypt password hashing with cost factor 12.
- Password validation with a 72-byte UTF-8 maximum.
- RS256 JWT access tokens.
- Default access token expiration of 15 minutes.
- JWT signature, issuer, audience, and expiration validation.
- Role-based access control.
- Resource ownership validation.
- Participant membership validation.
- Request DTO validation.
- UUID validation.
- Parameterized database queries.
- Explicit API response mapping.
- Helmet security headers.
- CORS restrictions.
- Configurable rate limiting.
- Standardized error responses.

Correct-answer information is excluded from participant-facing active poll responses.

### Default Rate Limits

| Operation | Limit |
|---|---|
| Authentication Login | 5 requests/minute |
| Authentication Registration | 5 requests/minute |
| General Protected Endpoints | 100 requests/minute |
| Participant Joining | 10 requests/minute |

Rate limiting currently uses local in-memory storage.

Distributed rate limiting remains a future consideration.

## 26. Current Limitations

- Kafka infrastructure and event processing are pending.
- Participant response submission is pending.
- Real-time WebSocket broadcasting is pending.
- Automated quiz scoring is pending.
- Analytics and leaderboard functionality are pending.
- React frontend development is pending.
- Full application deployment through Docker Compose is pending.
- Production-scale performance measurements are pending.
- Services share one physical PostgreSQL instance.
- Runtime and migration database credentials are not separated.
- Refresh tokens and immediate token revocation are not implemented.
- Host provisioning and Admin permissions require policy confirmation.
- Some development test fixtures require cleanup.
- Final regression, migration rollback, and seed idempotency verification remain outstanding where evidence is incomplete.

## 27. Troubleshooting

### Docker Engine Unavailable

Ensure Docker Desktop is running.

```powershell
docker info
```

### Database Connection Failure

```powershell
docker compose ps

docker compose logs postgres
```

Verify the database host, port, schema, username, and password.

### Service Unreachable

Start the corresponding backend service and inspect its terminal logs.

### Port Already in Use

```powershell
Get-NetTCPConnection -LocalPort 3001 -ErrorAction SilentlyContinue
```

Inspect the owning process before stopping it.

### Missing Database Tables

```powershell
npm run migration:show
```

Apply missing migrations in the required dependency order.

### HTTP 401 Unauthorized

Verify:

- Access token expiration.
- JWT signature.
- Matching public verification key.
- Token issuer and audience.
- Required authentication headers.

### HTTP 429 Too Many Requests

Allow the configured rate-limit window to reset.

Perform functional regression and security testing separately.

### E2E Tests Aborted

Verify the isolated database identity, port, credentials, migrations, and required test configuration.

### Stop PostgreSQL

```powershell
docker compose stop postgres
```

Avoid deleting persistent database volumes unless data deletion is explicitly intended.

## 28. Git Development Workflow

Development follows a feature branch and Pull Request workflow.

### Branch Examples

```text
main
docs/requirements-analysis
docs/system-architecture
feat/backend-foundation
feat/database-foundation
feat/authentication-authorization
feat/session-management
feat/poll-quiz-management
```

### Commit Examples

```text
feat: implement PostgreSQL database foundation
feat: implement authentication and role-based authorization
feat: implement session management and participant joining
feat: implement poll and quiz management
test: add automated API regression tests
fix: resolve request validation issue
docs: update technical documentation
```

Before merging changes:

- Review implementation changes.
- Execute relevant tests.
- Verify code quality.
- Check staged files for credentials.
- Update technical documentation.
- Complete the required Pull Request review.

Production application optimization changes must follow the assigned repository approval process.

## 29. Technical Documentation

| Document | Description |
|---|---|
| [Requirements](docs/requirements.md) | Functional and non-functional requirements |
| [User Stories](docs/user-stories.md) | User stories and acceptance criteria |
| [System Architecture](docs/architecture.md) | Architecture and technical decisions |
| [Database Design](docs/database-design.md) | Database schema and implementation |
| [Authentication Design](docs/authentication-design.md) | Authentication and authorization |
| [Session Management Design](docs/session-management-design.md) | Session lifecycle and participant joining |
| [Poll Management Design](docs/poll-management-design.md) | Poll and quiz implementation |
| [Testing and Performance Report](docs/testing-performance-report.md) | Test evidence and performance measurements |
| [AI Utilization Report](docs/ai-utilization-report.md) | AI assistance and justification |
| [AI Usage Log](AI_LOG.md) | Significant AI interactions and validation |

The Part 2 optimization report will be prepared after production repository access and API auditing.

## 30. AI Utilization

AI assistance has been substantial across:

- Technical explanations.
- Architecture drafts.
- Implementation guidance.
- Code generation.
- Automated test generation.
- Debugging.
- Documentation drafts.

Significant AI interactions, implementation decisions, identified defects, corrections, validation activities, and learning reflections are documented in:

- [AI Usage Log](AI_LOG.md)
- [AI Utilization and Justification Report](docs/ai-utilization-report.md)

AI-generated suggestions require independent developer review, understanding, and actual execution before being treated as verified implementation.

No unverified performance measurements are claimed.

## 31. Next Development Phase

The next development phase focuses on Apache Kafka integration and asynchronous response processing.

Planned implementation:

- Kafka KRaft infrastructure.
- Kafka topic configuration.
- Event payload contracts.
- Participant response submission API.
- Duplicate submission prevention.
- Kafka producer.
- Response Service consumer.
- Consumer idempotency.
- Retry and Dead Letter Queue.
- Quiz scoring.
- Integration and failure testing.

## 32. Author

**Aniket Gosavi**

Full-Stack Engineer Intern
Tekdi Technologies

GitHub: [mraniket404](https://github.com/mraniket404)

---

This repository is under active development as part of an individual internship assignment.

Implementation progress, verified test outcomes, architectural decisions, and technical documentation will be updated throughout the development lifecycle.
