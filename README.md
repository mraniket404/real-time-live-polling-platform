# Real-Time Live Polling & Feedback Platform

A full-stack, event-driven platform designed to support live polling, quizzes, participant feedback, real-time results, and session analytics.

## Project Information

| Field | Details |
|---|---|
| Developer | Aniket Gosavi |
| Project Type | Individual Internship Project |
| Organization | Tekdi Technologies |
| Domain | Full-Stack Development and Event-Driven Systems |
| Current Phase | Database Foundation |
| Project Status | In Development |

## 1. Project Overview

The platform enables hosts to create live sessions, conduct polls and quizzes, collect participant responses, and view real-time results.

The system is designed to handle concurrent participant submissions using asynchronous event processing, database-level integrity constraints, and real-time communication.

The project consists of two parts:

- Part 1: Real-Time Live Polling & Feedback Platform.
- Part 2: API Optimization of Production Applications.

Part 2 will begin after the required Part 1 review and repository access approval.

## 2. Planned Features

### Authentication and Authorization

- User registration and login.
- JWT-based authentication.
- Role-based access control.
- Admin, Host, and Participant roles.

### Session Management

- Create, update, and manage sessions.
- Unique session join codes.
- Session lifecycle management.
- Participant membership management.
- Search, filtering, and pagination.

### Poll Management

- Single-choice polls.
- Multiple-choice polls.
- Rating polls.
- Short-text polls.
- Quiz configuration and scoring.
- Poll opening and closing.

### Event-Driven Response Processing

- Apache Kafka producer and consumer.
- Asynchronous response persistence.
- Duplicate response prevention.
- Idempotent event processing.
- Retry and dead-letter queue handling.

### Real-Time Communication

- Live poll updates.
- Real-time result distribution.
- Connection status monitoring.
- Reconnection and state recovery.

### Analytics

- Participation rates.
- Option distribution.
- Average response time.
- Average ratings.
- Quiz leaderboards.
- CSV export.

## 3. Technology Stack

| Category | Technology |
|---|---|
| Frontend | React, TypeScript |
| Backend | NestJS, TypeScript |
| Database | PostgreSQL 17 |
| ORM | TypeORM |
| Event Broker | Apache Kafka |
| Real-Time Communication | Socket.IO |
| Authentication | JWT |
| Password Hashing | bcrypt |
| API Documentation | Swagger / OpenAPI |
| Testing | Jest, Supertest, SQL |
| Load Testing | k6 |
| Infrastructure | Docker, Docker Compose |
| Version Control | Git, GitHub |

Kafka, Socket.IO, frontend features, JWT authentication, and load testing are planned implementation milestones.

## 4. System Architecture

The application follows a service-oriented architecture with three independently runnable backend services.

```mermaid
flowchart TD
    FE[React Frontend - Planned]

    A[Auth Service]
    S[Session Service]
    R[Response Service]

    K[Apache Kafka - Planned]
    W[WebSocket Gateway - Planned]

    FE --> A
    FE --> S
    FE --> R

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

### Service Responsibilities

| Service | Responsibility | Port |
|---|---|---:|
| Auth Service | User management and authentication | 3001 |
| Session Service | Sessions, polls, memberships and response acceptance | 3002 |
| Response Service | Response persistence, analytics and real-time results | 3003 |
| Frontend | User interface | 5173 |
| PostgreSQL | Persistent relational storage | 5432 |
| Kafka | Asynchronous event processing | 9092 |

Frontend and Kafka ports represent planned configuration.

## 5. Repository Structure

```text
real-time-live-polling-platform/
├── services/
│   ├── auth-service/
│   │   ├── src/
│   │   │   ├── common/
│   │   │   ├── config/
│   │   │   ├── database/
│   │   │   │   ├── migrations/
│   │   │   │   └── seeds/
│   │   │   ├── health/
│   │   │   └── users/
│   │   └── test/
│   ├── session-service/
│   │   ├── src/
│   │   │   ├── common/
│   │   │   ├── config/
│   │   │   ├── database/
│   │   │   ├── health/
│   │   │   ├── sessions/
│   │   │   ├── polls/
│   │   │   ├── options/
│   │   │   └── session-participants/
│   │   └── test/
│   └── response-service/
│       ├── src/
│       │   ├── common/
│       │   ├── config/
│       │   ├── database/
│       │   ├── health/
│       │   ├── responses/
│       │   └── response-options/
│       └── test/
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

## 6. Prerequisites

Install the following tools before running the project:

- Node.js 24 LTS.
- npm.
- Git.
- Docker Desktop with Docker Compose.
- Visual Studio Code or another code editor.
- Windows PowerShell for the provided automation scripts.

Development environment used:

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

## 7. Clone the Repository

```powershell
git clone https://github.com/mraniket404/real-time-live-polling-platform.git
```

```powershell
cd real-time-live-polling-platform
```

Repository access may be required.

During development, switch to the appropriate feature branch if the required changes have not yet been merged into main.

## 8. Environment Configuration

Create the root environment file:

```powershell
Copy-Item .env.example .env
```

Create environment files for each backend service:

```powershell
Copy-Item services/auth-service/.env.example services/auth-service/.env

Copy-Item services/session-service/.env.example services/session-service/.env

Copy-Item services/response-service/.env.example services/response-service/.env
```

Do not overwrite existing environment files containing valid local configuration.

### Root Environment Variables

```env
POSTGRES_DB=live_polling_db
POSTGRES_USER=postgres
POSTGRES_PASSWORD=replace_with_local_admin_password
POSTGRES_PORT=5432

AUTH_DB_PASSWORD=replace_with_auth_password
SESSION_DB_PASSWORD=replace_with_session_password
RESPONSE_DB_PASSWORD=replace_with_response_password
```

Replace all placeholder passwords with appropriate local development values.

### Auth Service Configuration

```env
PORT=3001
NODE_ENV=development

DB_HOST=127.0.0.1
DB_PORT=5432
DB_NAME=live_polling_db
DB_USERNAME=auth_user
DB_PASSWORD=replace_with_auth_password
DB_SCHEMA=auth

SEED_ENABLED=false
SEED_PASSWORD=replace_with_local_seed_password
```

### Session Service Configuration

```env
PORT=3002
NODE_ENV=development

DB_HOST=127.0.0.1
DB_PORT=5432
DB_NAME=live_polling_db
DB_USERNAME=session_service_user
DB_PASSWORD=replace_with_session_password
DB_SCHEMA=session

SEED_ENABLED=false
```

### Response Service Configuration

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

Environment files containing credentials must never be committed to Git.

## 9. Install Backend Dependencies

Run the following commands from the repository root:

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
            throw "Dependency installation failed: $service"
        }
    }
    finally {
        Pop-Location
    }
}
```

The lockfiles are maintained to support reproducible dependency installation.

## 10. Start PostgreSQL

Ensure Docker Desktop is running.

```powershell
docker compose up -d postgres
```

Check container status:

```powershell
docker compose ps
```

Check database readiness:

```powershell
docker exec live-polling-postgres pg_isready -U postgres -d live_polling_db
```

Inspect PostgreSQL logs if required:

```powershell
docker compose logs postgres
```

The database initialization script is located at:

```text
database/init/01-initialize-database.sh
```

Initialization scripts execute only when PostgreSQL initializes a fresh database volume.

Existing database volumes must be migrated or configured explicitly. Changing environment variables does not automatically update existing database role passwords.

## 11. Database Architecture

The project uses one PostgreSQL database with three service-owned schemas.

| Schema | Database role | Tables |
|---|---|---:|
| auth | auth_user | 1 |
| session | session_service_user | 4 |
| response | response_user | 2 |

### Business Tables

- auth.users
- session.sessions
- session.polls
- session.options
- session.session_participants
- response.responses
- response.response_options

The database design uses UUID identifiers, relational constraints, schema permissions, and explicit indexes.

Automatic TypeORM schema synchronization is disabled.

See `docs/database-design.md` for detailed database documentation.

## 12. Run Database Migrations

Migrations must execute in dependency order.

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

Expected migration inventory:

| Service | Migrations |
|---|---:|
| Auth | 2 |
| Session | 3 |
| Response | 2 |
| Total | 7 |

Migration rollback must follow the reverse dependency order.

Migration rollback and reapplication should be tested against an isolated test database rather than a populated development database.

## 13. Seed Development Data

Development seed scripts provide synthetic records for testing and future feature development.

Before executing the seed scripts:

1. Set `SEED_ENABLED=true` in all three service environment files.
2. Configure a valid local `SEED_PASSWORD` in the Auth Service environment file.
3. Ensure all migrations have completed.
4. Ensure the database is a permitted local development database.

Run the centralized seed script:

```powershell
powershell.exe -NoProfile -ExecutionPolicy Bypass -File .\scripts\seed.ps1
```

Expected dataset:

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

Development users:

| Role | Example email |
|---|---|
| Admin | admin@example.com |
| Host | host1@example.com |
| Host | host2@example.com |
| Participant | participant1@example.com |

The remaining participant accounts follow the configured seed naming convention.

Seed passwords are supplied through local environment configuration and are not stored in this README.

Authentication endpoints are not yet implemented, so these accounts cannot currently be used to demonstrate login.

Seeded responses are direct database fixtures, not Kafka-generated responses.

Disable seed execution after use by setting `SEED_ENABLED=false`.

## 14. Start Backend Services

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

All three services must have valid database configuration.

## 15. API Documentation

Swagger documentation is available when the corresponding service is running.

| Service | Swagger URL |
|---|---|
| Auth | http://localhost:3001/docs |
| Session | http://localhost:3002/docs |
| Response | http://localhost:3003/docs |

OpenAPI JSON is available at `/docs-json` on each service.

The API version prefix is:

```text
/api/v1
```

Current API functionality is limited to the backend foundation and health endpoints. Business endpoints will be added during subsequent milestones.

## 16. Health Endpoints

Each backend service exposes:

```text
GET /health/live
GET /health/ready
```

Liveness indicates application availability.

Readiness checks database connectivity.

Example verification:

```powershell
Invoke-RestMethod http://localhost:3001/health/live
Invoke-RestMethod http://localhost:3001/health/ready

Invoke-RestMethod http://localhost:3002/health/live
Invoke-RestMethod http://localhost:3002/health/ready

Invoke-RestMethod http://localhost:3003/health/live
Invoke-RestMethod http://localhost:3003/health/ready
```

When PostgreSQL is unavailable, database-dependent readiness is expected to return HTTP 503.

## 17. Testing

The project includes unit tests, E2E tests, database constraint tests, transaction tests, permission tests, and concurrency tests.

### 17.1 Unit Tests

Execute within any backend service:

```powershell
npm run test -- --runInBand
```

### 17.2 Build Verification

```powershell
npm run build
```

### 17.3 Code Quality

```powershell
npm run lint
```

### 17.4 Production Dependency Audit

```powershell
npm audit --omit=dev
```

Audit results depend on the installed dependencies and current vulnerability database.

### 17.5 Isolated Test Database

The test environment uses:

| Configuration | Value |
|---|---|
| Container | live-polling-postgres-test |
| Database | live_polling_test_db |
| Host | 127.0.0.1 |
| Port | 5433 |

Create a local `.env.test` file containing:

```env
POSTGRES_DB=live_polling_test_db
POSTGRES_USER=postgres
POSTGRES_PASSWORD=replace_with_test_admin_password

AUTH_DB_PASSWORD=replace_with_test_auth_password
SESSION_DB_PASSWORD=replace_with_test_session_password
RESPONSE_DB_PASSWORD=replace_with_test_response_password
```

Use unquoted values compatible with the PowerShell environment parser.

Start a new isolated PostgreSQL test container if one does not already exist:

```powershell
$initPath = (Resolve-Path database/init).Path

docker run -d `
    --name live-polling-postgres-test `
    --env-file .env.test `
    -p 127.0.0.1:5433:5432 `
    --mount "type=bind,source=$initPath,target=/docker-entrypoint-initdb.d,readonly" `
    postgres:17
```

If the test container already exists, start it instead:

```powershell
docker start live-polling-postgres-test
```

Wait until PostgreSQL is ready.

```powershell
docker exec live-polling-postgres-test pg_isready -U postgres -d live_polling_test_db
```

Before running integration tests, apply all seven migrations and seed the isolated database using test-specific environment variables and the corresponding test database role credentials.

Do not run migrations against development configuration when preparing the test environment.

### 17.6 E2E Tests

Run from the repository root after preparing the isolated test database:

```powershell
powershell.exe -NoProfile -ExecutionPolicy Bypass -File .\scripts\test-e2e.ps1
```

The E2E tests are designed to verify:

- Root API availability.
- Application liveness.
- Database readiness.
- Global exception handling.
- TypeORM initialization.
- Database identity.
- Entity registration.
- Database table access.

### 17.7 Database Tests

The database test suite is located at:

```text
database/tests/
```

| File | Responsibility |
|---|---|
| 01-primary-key-tests.sql | Primary Key validation |
| 02-foreign-key-tests.sql | Referential integrity |
| 03-unique-constraint-tests.sql | Duplicate prevention |
| 04-check-constraint-tests.sql | Data validation |
| 05-permission-tests.sql | Database role security |
| 06-transaction-tests.sql | Transaction and rollback |
| 07-index-analysis.sql | Index and query analysis |
| 08-concurrency-tests.ps1 | Concurrent insertion |
| verify-seed.sql | Seed data integrity |

### 17.8 Final Database Verification

```powershell
powershell.exe -NoProfile -ExecutionPolicy Bypass -File .\scripts\verify-database.ps1
```

The script requires a prepared and seeded test database.

It checks migration history, business tables, database constraints, permissions, transactions, concurrency, backend builds, unit tests, E2E tests, dependency audits, and selected Git security checks.

Migration rollback and seed idempotency must also be verified separately.

Actual test outcomes are documented in `docs/testing-performance-report.md`.

## 18. Security Practices

The project follows these security practices:

- Environment-based credential configuration.
- Git exclusion of local secrets.
- Separate PostgreSQL service roles.
- Restricted cross-schema permissions.
- Password hashing.
- Input validation.
- Global exception handling.
- Localhost-bound database ports.
- Disabled automatic schema synchronization.

JWT authentication, role-based API authorization, and application-level rate limiting will be implemented in subsequent milestones.

## 19. Git Workflow

Development follows a feature branch and Pull Request workflow.

Branch examples:

```text
main
docs/requirements-analysis
docs/system-architecture
feat/backend-foundation
feat/database-foundation
```

Commit examples:

```text
docs: document database design
feat: implement PostgreSQL database foundation
test: add database integration tests
fix: resolve migration permission issue
```

Changes should be reviewed, tested, and documented before merging.

Production application optimization changes must follow the assigned repository review process.

## 20. Project Documentation

| Document | Purpose |
|---|---|
| docs/requirements.md | Functional and non-functional requirements |
| docs/user-stories.md | User stories and acceptance criteria |
| docs/architecture.md | System architecture and technical decisions |
| docs/database-design.md | Database design and implementation details |
| docs/testing-performance-report.md | Testing evidence and performance measurements |
| docs/ai-utilization-report.md | AI assistance and justification |
| AI_LOG.md | Detailed AI usage records |

The Part 2 optimization report will be prepared after production repository access and API auditing.

## 21. Development Progress

| Milestone | Status |
|---|---|
| Requirements Analysis | Completed |
| System Architecture | Initial design completed |
| NestJS Backend Foundation | Completed |
| PostgreSQL Database Foundation | Implementation and verification in progress |
| Authentication and Authorization | Pending |
| Session Management | Pending |
| Poll Management | Pending |
| Kafka Integration | Pending |
| Response Processing | Pending |
| Real-Time Communication | Pending |
| React Frontend | Pending |
| Analytics and Leaderboard | Pending |
| Load Testing | Pending |
| Complete Docker Deployment | Pending |
| Part 2 API Optimization | Awaiting Part 1 review |

## 22. Current Limitations

- Authentication and polling business APIs are not yet implemented.
- Kafka and WebSocket integration are pending.
- Frontend development is pending.
- Services currently share one physical PostgreSQL instance.
- Database runtime and migration credentials are not separated.
- Full database migration and testing verification remains pending.
- Production-scale performance has not been measured.
- Complete application deployment through Docker Compose remains pending.

## 23. Troubleshooting

### Docker Engine Unavailable

Ensure Docker Desktop is running before executing Docker commands.

```powershell
docker info
```

### Database Connection Failure

Check the database container:

```powershell
docker compose ps
```

Verify the database host, port, schema, username, and password in the corresponding service environment file.

### Port Already in Use

Identify the process using the required port:

```powershell
Get-NetTCPConnection -LocalPort 3001 -ErrorAction SilentlyContinue
```

Inspect the owning process before stopping it.

### Missing Database Tables

Verify migration status within the affected service:

```powershell
npm run migration:show
```

Apply missing migrations in the correct dependency order.

### E2E Tests Aborted

Ensure the test database is available on port 5433 and that the test environment variables match the expected database identity.

Use the centralized E2E script rather than executing database integration tests against development configuration.

### Database Shutdown

Stop the development database without deleting its persistent volume:

```powershell
docker compose stop postgres
```

Avoid deleting database volumes unless the data is disposable and deletion is explicitly intended.

## 24. AI Utilization

AI assistance has been used for technical explanations, architecture drafts, implementation suggestions, testing scripts, troubleshooting, and documentation drafts.

Significant AI usage, validation, modifications, limitations, and learning outcomes are documented in `AI_LOG.md` and `docs/ai-utilization-report.md`.

Generated suggestions require developer review and actual execution before being treated as verified implementation.

## 25. Developer

**Aniket Gosavi**

Full-Stack Engineer Intern

GitHub: https://github.com/mraniket404

## 26. Project Status

This repository is under active development as part of an individual internship assignment.

Implementation progress, verified test outcomes, and architectural decisions will be updated throughout the development lifecycle.

## Authentication and Authorization

The Authentication Service provides centralized identity management and secure access control for the Real-Time Live Polling & Feedback Platform.

### Implemented Features

- User registration with input validation.
- Secure password hashing using bcrypt.
- User login and credential verification.
- RS256-signed JWT access tokens.
- Role-based access control (RBAC).
- Admin, Host, and Participant roles.
- Authenticated user profile retrieval.
- Concurrent duplicate registration protection.
- Configurable API rate limiting.
- Helmet security headers and CORS.
- Standardized API error responses.
- Swagger/OpenAPI documentation.
- Automated unit and E2E testing.

### Authentication Technology Stack

| Technology | Purpose |
|---|---|
| NestJS | Backend framework |
| PostgreSQL | User persistence |
| TypeORM | Database access |
| bcrypt | Password hashing |
| Passport.js | Authentication strategy |
| JWT RS256 | Signed access tokens |
| NestJS Throttler | Rate limiting |
| Helmet | HTTP security headers |
| Swagger | API documentation |
| Jest and Supertest | Automated testing |
| Oxlint | Static code analysis |

### Authentication Service Setup

Ensure Docker Desktop and the PostgreSQL development container are running.

From the repository root:

```powershell
docker compose up -d postgres
```

Navigate to the Authentication Service:

```powershell
cd services/auth-service
npm ci
```

Create a local environment configuration if one does not already exist:

```powershell
Copy-Item .env.example .env
```

Configure the database credentials to match the PostgreSQL initialization configuration.

Generate the RSA signing and verification keys:

```powershell
node scripts/generate-jwt-keys.cjs
```

This command is required for initial setup. Existing key files must not be overwritten.

Apply database migrations:

```powershell
npm run migration:run
```

For a fresh database, follow the complete project migration order: Auth Service, Session Service, and Response Service.

Start the Authentication Service:

```powershell
npm run start:dev
```

### Environment Variables

| Variable | Development Configuration |
|---|---|
| PORT | 3001 |
| NODE_ENV | development |
| DB_HOST | 127.0.0.1 |
| DB_PORT | 5432 |
| DB_NAME | live_polling_db |
| DB_SCHEMA | auth |
| DB_USERNAME | auth_user |
| DB_PASSWORD | Local database role password |
| JWT_PRIVATE_KEY_PATH | keys/private.pem |
| JWT_PUBLIC_KEY_PATH | keys/public.pem |
| JWT_ACCESS_TOKEN_TTL | 900 |
| JWT_ISSUER | live-polling-auth |
| JWT_AUDIENCE | live-polling-platform |
| CORS_ORIGINS | http://localhost:5173 |
| RATE_LIMIT_TTL | 60000 |
| RATE_LIMIT_MAX | 100 |
| AUTH_LOGIN_RATE_LIMIT | 5 |
| AUTH_REGISTER_RATE_LIMIT | 5 |

Actual credentials and private signing keys must never be committed to Git.

### API Endpoints

Base URL:

`http://localhost:3001/api/v1`

| Method | Endpoint | Authentication | Success Status |
|---|---|---|---|
| POST | /auth/register | Public | 201 |
| POST | /auth/login | Public | 200 |
| GET | /auth/me | Bearer JWT | 200 |

### Registration Example

**POST /api/v1/auth/register**

```json
{
  "name": "Example Participant",
  "email": "participant@example.com",
  "password": "ExamplePassword@123"
}
```

Public registration creates Participant accounts only.

Host and Admin roles cannot be assigned through the public registration endpoint.

### Login Example

**POST /api/v1/auth/login**

```json
{
  "email": "participant@example.com",
  "password": "ExamplePassword@123"
}
```

Successful authentication returns an access token, token type, expiration duration, and safe user profile.

### Authenticated Profile

**GET /api/v1/auth/me**

Include the access token in the request header:

```text
Authorization: Bearer <access-token>
```

The endpoint validates the token and retrieves the current user profile.

### API Documentation

| Resource | URL |
|---|---|
| Swagger UI | http://localhost:3001/docs |
| OpenAPI JSON | http://localhost:3001/docs-json |
| Liveness | http://localhost:3001/health/live |
| Readiness | http://localhost:3001/health/ready |

### Authentication Security

- Passwords are hashed using bcrypt with a cost factor of 12.
- Passwords exceeding 72 UTF-8 bytes are rejected.
- Password hashes are excluded from normal user queries.
- Sensitive password fields are excluded from API responses.
- Access tokens expire after 15 minutes by default.
- JWT signatures, issuer, audience, expiration, and role claims are validated.
- Public registration rejects unauthorized role assignment.
- PostgreSQL unique constraints prevent duplicate email registration.
- Registration and login have independent rate limiting policies.

### Authentication Testing

Run unit tests from the Auth Service directory:

```powershell
npm test -- --runInBand --no-cache
```

Run static analysis:

```powershell
npm run lint -- --deny-warnings
```

Build the application:

```powershell
npm run build
```

Check production dependencies:

```powershell
npm audit --omit=dev
```

### End-to-End Testing

E2E tests require the isolated PostgreSQL test database to be initialized with the required migrations and test configuration.

From the repository root:

```powershell
docker start live-polling-postgres-test
```

Verify database readiness:

```powershell
docker exec live-polling-postgres-test pg_isready -U postgres -d live_polling_test_db
```

Execute the authentication test runner:

```powershell
powershell.exe -NoProfile -ExecutionPolicy Bypass -File .\scripts\test-auth-e2e.ps1
```

The test database is isolated from the development database.

### Latest Verified Testing Results

| Verification | Result |
|---|---|
| Unit test suites | 11 passed |
| Unit tests | 83/83 passed |
| E2E test suites | 8 passed |
| E2E tests | 120/120 passed |
| Combined automated tests | 203 passed |
| Static analysis files | 57 |
| Lint warnings | 0 |
| Lint errors | 0 |

Additional RBAC unit tests and final regression checks remain pending verification.

### Current Implementation Status

| Component | Status |
|---|---|
| Requirements analysis | Completed |
| Architecture planning | Completed |
| NestJS backend foundation | Implemented |
| PostgreSQL database foundation | Implemented |
| Authentication and authorization | Implemented — final verification pending |
| Session management | Planned |
| Poll management | Planned |
| Kafka event processing | Planned |
| Idempotent response processing | Planned |
| Real-time communication | Planned |
| Analytics and leaderboard | Planned |
| React frontend | Planned |
| Integrated Docker deployment | Planned |
| Production-scale performance testing | Planned |
| Part 2 API optimization | Pending Part 1 acceptance |

### Current Limitations

- Cross-service JWT verification is pending.
- Resource ownership authorization is pending.
- Host provisioning and Admin privileges require policy confirmation.
- Refresh tokens and immediate token revocation are not implemented.
- Rate limiting currently uses single-instance in-memory storage.
- Production-scale performance measurements are pending.
- Final dependency audit and regression verification are pending.

### Technical Documentation

- [Requirements](docs/requirements.md)
- [User Stories](docs/user-stories.md)
- [System Architecture](docs/architecture.md)
- [Database Design](docs/database-design.md)
- [Authentication and Authorization Design](docs/authentication-design.md)
- [Testing and Performance Report](docs/testing-performance-report.md)
- [AI Utilization Report](docs/ai-utilization-report.md)
- [AI Utilization Log](AI_LOG.md)

---

# Session Management — Day 5

## Overview

The Session Service provides authenticated session management, host ownership enforcement, controlled lifecycle transitions, participant joining, and participant state recovery.

## Implemented Features

- Session creation, retrieval, update, and deletion.
- Session search, filtering, and pagination.
- Cryptographically secure join code generation.
- Host-specific session ownership.
- Session lifecycle: DRAFT → LIVE → ENDED.
- Participant joining using join codes.
- Idempotent participant membership.
- Concurrent joining protection.
- Late-joiner support.
- Participant state recovery.
- RS256 JWT verification.
- Role-based authorization.
- User-based rate limiting.
- CORS and Helmet security configuration.
- Swagger API documentation.

## Session Service Setup

### 1. Start PostgreSQL

From the project root:

```powershell
docker compose up -d postgres
```

Verify the database container:

```powershell
docker compose ps
```

### 2. Configure Environment Variables

Navigate to the Session Service:

```powershell
cd services/session-service
```

For a new local setup, create the environment file from the provided example:

```powershell
Copy-Item .env.example .env
```

Do not overwrite an existing configured environment file.

Configure the required database credentials and JWT verification settings.

| Variable | Example Value |
|---|---|
| PORT | 3002 |
| NODE_ENV | development |
| DB_HOST | 127.0.0.1 |
| DB_PORT | 5432 |
| DB_NAME | live_polling_db |
| DB_USERNAME | session_service_user |
| DB_PASSWORD | Your local database password |
| DB_SCHEMA | session |
| JWT_PUBLIC_KEY_PATH | keys/public.pem |
| JWT_ISSUER | live-polling-auth |
| JWT_AUDIENCE | live-polling-platform |
| CORS_ORIGINS | http://localhost:5173 |
| RATE_LIMIT_TTL | 60000 |
| RATE_LIMIT_MAX | 100 |
| SESSION_JOIN_RATE_LIMIT | 10 |

Environment files containing credentials must not be committed to the repository.

### 3. Install Dependencies

```powershell
npm ci
```

### 4. Configure JWT Public Key

Ensure that the Auth Service RSA key pair has already been generated.

From the Session Service directory:

```powershell
New-Item -ItemType Directory -Path keys -Force

Copy-Item ../auth-service/keys/public.pem keys/public.pem
```

Only the public verification key is required by the Session Service.

Never copy the Auth Service private signing key into the Session Service.

### 5. Apply Database Migrations

For a fresh database, execute the existing migrations in the required service order:

1. Auth Service.
2. Session Service.
3. Response Service.

The Session Service migration command is:

```powershell
npm run migration:run
```

Database synchronization remains disabled.

### 6. Start the Services

Terminal 1 — Auth Service:

```powershell
cd services/auth-service
npm run start:dev
```

Terminal 2 — Session Service:

```powershell
cd services/session-service
npm run start:dev
```

Run these commands from the project root in separate terminals.

### 7. Verify Service Health

```powershell
curl.exe http://localhost:3001/health/ready
```

```powershell
curl.exe http://localhost:3002/health/ready
```

Both services should report successful readiness checks before API testing.

## Session API Reference

Base URL:

`http://localhost:3002/api/v1`

All session endpoints require a valid JWT access token.

| Method | Endpoint | Required Role | Description |
|---|---|---|---|
| POST | /sessions | HOST | Create a session |
| GET | /sessions | HOST | List owned sessions |
| GET | /sessions/:id | HOST | Retrieve owned session |
| PATCH | /sessions/:id | HOST | Update draft session |
| DELETE | /sessions/:id | HOST | Delete draft session |
| POST | /sessions/:id/start | HOST | Start session |
| POST | /sessions/:id/end | HOST | End session |
| POST | /sessions/join | PARTICIPANT | Join live session |
| GET | /sessions/:id/state | PARTICIPANT | Retrieve participant state |

## Example Requests

### Create Session

Endpoint:

`POST /api/v1/sessions`

Authorization:

`Bearer HOST_ACCESS_TOKEN`

Request body:

```json
{
  "title": "JavaScript Fundamentals Workshop",
  "description": "Interactive live polling session"
}
```

Expected HTTP status: 201 Created.

New sessions are created with DRAFT status.

### List Sessions

Endpoint:

`GET /api/v1/sessions?page=1&limit=10&status=DRAFT`

Optional query parameters:

| Parameter | Description |
|---|---|
| search | Search title and description |
| status | Filter by DRAFT, LIVE, or ENDED |
| page | Page number |
| limit | Number of records per page |

Only sessions owned by the authenticated host are returned.

### Start Session

Endpoint:

`POST /api/v1/sessions/:id/start`

Expected HTTP status: 200 OK.

Only a DRAFT session can be started.

### Join Session

Endpoint:

`POST /api/v1/sessions/join`

Authorization:

`Bearer PARTICIPANT_ACCESS_TOKEN`

Request body:

```json
{
  "joinCode": "JS2026"
}
```

The example join code refers to the existing seeded session and requires the corresponding seed data to be available.

Expected HTTP status: 200 OK.

The response includes participant membership, session information, and currently active polls.

Repeated joining requests return the existing membership.

### Retrieve Participant State

Endpoint:

`GET /api/v1/sessions/:id/state`

Authorization:

`Bearer PARTICIPANT_ACCESS_TOKEN`

Expected HTTP status: 200 OK for an existing member of a live or ended session.

This endpoint provides a participant-safe session snapshot for initial loading and future reconnection recovery.

### End Session

Endpoint:

`POST /api/v1/sessions/:id/end`

Expected HTTP status: 200 OK.

Only a LIVE session can be ended.

Ending a session also closes its open polls within the same database transaction.

## Session Lifecycle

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

## Security

The Session Service implements:

- RS256 JWT signature verification.
- Token issuer and audience validation.
- Token expiration validation.
- Role-based authorization.
- Host ownership validation.
- Participant membership validation.
- DTO input validation.
- Parameterized database queries.
- CORS restrictions.
- Helmet security headers.
- User-based request throttling.

Default local rate limits:

| Operation | Limit |
|---|---|
| General protected session endpoints | 100 requests per minute |
| Participant joining | 10 requests per minute |

Current rate limits use in-memory storage.

Temporary functional testing overrides must not remain enabled in the final runtime environment.

## Swagger Documentation

Swagger UI:

`http://localhost:3002/docs`

OpenAPI JSON:

`http://localhost:3002/docs-json`

Use the Swagger Authorize option to provide a valid JWT access token when testing protected endpoints.

## Testing

### Unit Tests

From the Session Service directory:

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

### API Regression Scripts

Execute the following commands from the project root with Auth Service, Session Service, and PostgreSQL running.

```powershell
node scripts/test-session-crud.cjs
```

```powershell
node scripts/test-session-lifecycle.cjs
```

```powershell
node scripts/test-session-joining.cjs
```

```powershell
node scripts/test-session-state.cjs
```

```powershell
node scripts/test-late-joiner.cjs
```

```powershell
node scripts/test-session-security.cjs
```

```powershell
node scripts/test-session-swagger.cjs
```

### Regression Testing Considerations

The regression scripts use the local development database and seeded accounts.

Multiple scripts executed within the same rate limit window may receive HTTP 429 responses.

Functional regression testing may require temporary process-level rate limit overrides.

Security testing must be performed separately using the original configured limits.

Restore the original runtime configuration after functional testing.

Some scripts retain temporary test fixtures that require controlled database cleanup.

## Testing Status

| Test Suite | Expected Tests | Status |
|---|---:|---|
| Unit Testing | 9 | Passed |
| Session CRUD | 20 | Passed |
| Session Lifecycle | 18 | Passed |
| Participant Joining | 18 | Passed |
| Session State | 20 | Final evidence pending |
| Late Joiner | 12 | Final evidence pending |
| Security Testing | 18 | Final configuration verification pending |
| Swagger Testing | 20 | Passed |
| Total | 135 | Final verification pending |

Production build, static analysis, and production dependency audit completed successfully in the recorded execution.

Detailed test results and encountered issues are maintained in the testing and performance report.

## Technical Documentation

- [Project Requirements](docs/requirements.md)
- [User Stories](docs/user-stories.md)
- [System Architecture](docs/architecture.md)
- [Database Design](docs/database-design.md)
- [Authentication Design](docs/authentication-design.md)
- [Session Management Design](docs/session-management-design.md)
- [Testing and Performance Report](docs/testing-performance-report.md)
- [AI Utilization and Justification Report](docs/ai-utilization-report.md)
- [AI Interaction Log](AI_LOG.md)

## Development Progress

| Phase | Status |
|---|---|
| Requirements and Architecture | Implemented documentation |
| Backend Foundation | Implemented |
| PostgreSQL Database Foundation | Implemented |
| Authentication and Authorization | Implemented |
| Session Management | Implemented; final verification pending |
| Poll and Quiz Management | Pending |
| Kafka Response Processing | Pending |
| Real-Time WebSocket Communication | Pending |
| Frontend Development | Pending |
| Analytics and Leaderboard | Pending |
| Load and Performance Testing | Pending |
| Production API Optimization | Pending |

## Current Limitations

- Poll and quiz management APIs are not yet implemented.
- Kafka lifecycle event publishing is pending.
- Real-time WebSocket communication is pending.
- Distributed rate limiting is not implemented.
- Administrative session permissions require clarification.
- Some regression test fixtures require cleanup.
- Isolated integration testing requires further work.
- Formal high-concurrency performance testing is pending.

## Next Development Phase

The next development phase will implement Poll and Quiz Management, including poll types, answer options, quiz scoring configuration, poll lifecycle operations, and participant-safe poll information.


---

## Poll and Quiz Management

The Session Service provides poll and quiz management
functionality for authenticated hosts.

### Supported Features

- Single-choice polls.
- Multiple-choice polls.
- Rating polls.
- Short-text polls.
- Quiz configuration with correct answers.
- Configurable quiz points.
- Poll creation, retrieval, update, and deletion.
- Poll opening and closing.
- Host ownership validation.
- Transaction-based concurrency protection.
- Search, filtering, and pagination.
- Participant-safe poll responses.
- Automatic closure of open polls when a session ends.

### Poll Types

| Type | Description |
|---|---|
| SINGLE_CHOICE | Select one option |
| MULTIPLE_CHOICE | Select multiple options |
| RATING | Submit a numeric rating |
| SHORT_TEXT | Submit a text response |

Quiz functionality is supported for single-choice
and multiple-choice polls.

### Poll Lifecycle

```mermaid
stateDiagram-v2
    [*] --> DRAFT
    DRAFT --> OPEN
    OPEN --> CLOSED
    CLOSED --> [*]
```

Lifecycle rules:

- Newly created polls have DRAFT status.
- Only draft polls can be modified or deleted.
- Polls can be opened only within live sessions.
- Open polls can be closed by their authorized host.
- Closed polls cannot be reopened.
- Ending a session automatically closes its open polls.

### Poll Management API

Base URL:

http://localhost:3002/api/v1

| Method | Endpoint | Status |
|---|---|---|
| POST | /sessions/:id/polls | 201 |
| GET | /sessions/:id/polls | 200 |
| GET | /polls/:id | 200 |
| PATCH | /polls/:id | 200 |
| DELETE | /polls/:id | 204 |
| POST | /polls/:id/open | 200 |
| POST | /polls/:id/close | 200 |

All poll management endpoints require a valid JWT,
the HOST role, and appropriate resource ownership.

### Authentication Header

```http
Authorization: Bearer <access_token>
Content-Type: application/json
```

Obtain the access token using the Auth Service
login endpoint.

### Create a Single-Choice Poll

Endpoint:

POST /api/v1/sessions/:id/polls

Example request:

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

### Create a Multiple-Choice Poll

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

### Create a Rating Poll

```json
{
  "question": "How would you rate this session?",
  "type": "RATING",
  "ratingMin": 1,
  "ratingMax": 5
}
```

### Create a Short-Text Poll

```json
{
  "question": "What did you learn from this session?",
  "type": "SHORT_TEXT"
}
```

### Create a Quiz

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
    },
    {
      "text": "Resource Event System Technology",
      "isCorrect": false
    }
  ]
}
```

### Poll Configuration Rules

- Questions must contain 3 to 500 characters.
- Choice polls require 2 to 10 options.
- Option text must contain 1 to 200 characters.
- Duplicate options are rejected.
- Rating boundaries must be between 1 and 10.
- Rating minimum must be less than rating maximum.
- Quiz points must be between 1 and 100.
- Single-choice quizzes require one correct answer.
- Multiple-choice quizzes require at least one
  correct answer.
- Normal polls cannot contain correct answers.
- Normal polls must have zero points.

### Search, Filtering and Pagination

Endpoint:

GET /api/v1/sessions/:id/polls

Supported query parameters:

| Parameter | Description | Default |
|---|---|---|
| search | Search poll questions | None |
| type | Filter by poll type | None |
| status | Filter by poll status | None |
| isQuiz | Filter quiz or normal polls | None |
| page | Page number | 1 |
| limit | Records per page | 10 |

The maximum page size is 100.

Example:

```http
GET /api/v1/sessions/:id/polls?search=JavaScript&type=SINGLE_CHOICE&isQuiz=true&page=1&limit=10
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

Individual poll retrieval returns a single poll
response object.

### Concurrency and Data Consistency

Poll write operations use PostgreSQL transactions
and pessimistic row-level locking.

A consistent session-first locking strategy
coordinates conflicting poll and session operations.

Poll creation and option persistence are atomic.

Poll retrieval uses a consistent database snapshot
and batch option fetching to avoid N+1 queries.

### Security

The module uses:

- RS256 JWT authentication.
- Role-based authorization.
- Resource ownership validation.
- Request DTO validation.
- UUID validation.
- Parameterized database queries.
- User-based rate limiting.
- Explicit response DTO mapping.

Correct-answer information is excluded from
participant-facing active poll responses.

### Running the Services

Start PostgreSQL from the project root:

```powershell
docker compose up -d postgres
```

Start Auth Service in a separate terminal:

```powershell
cd services/auth-service
npm run start:dev
```

Start Session Service in a separate terminal
from the project root:

```powershell
cd services/session-service
npm run start:dev
```

Start Response Service in another terminal
from the project root:

```powershell
cd services/response-service
npm run start:dev
```

Database initialization, migrations, environment
configuration, JWT keys, and seed data must be
configured before running the services.

Refer to the existing setup instructions.

### Service Health Checks

```powershell
Invoke-RestMethod http://localhost:3001/health/ready

Invoke-RestMethod http://localhost:3002/health/ready

Invoke-RestMethod http://localhost:3003/health/ready
```

### Automated Poll Testing

Run the following commands from the project root
with the required services running.

```powershell
node scripts/test-poll-creation.cjs

Start-Sleep -Seconds 65

node scripts/test-poll-retrieval.cjs

Start-Sleep -Seconds 65

node scripts/test-poll-update-delete.cjs

Start-Sleep -Seconds 65

node scripts/test-poll-lifecycle.cjs

Start-Sleep -Seconds 65

node scripts/test-poll-pagination.cjs

node scripts/test-poll-swagger.cjs
```

The delay helps avoid triggering the local
authentication rate limit between test suites.

Functional API scripts require local seed accounts
and the configured SEED_PASSWORD environment value.

Some scripts retain controlled database fixtures
for inspection and debugging.

Do not execute development test scripts against
a production database.

### Unit Tests and Code Quality

From the Session Service directory:

```powershell
npm run build

npm test -- --runInBand

npm run lint -- --deny-warnings

npm audit --omit=dev
```

Actual execution results are documented in:

[Testing and Performance Report](docs/testing-performance-report.md)

### Swagger API Documentation

| Service | Documentation |
|---|---|
| Auth Service | http://localhost:3001/docs |
| Session Service | http://localhost:3002/docs |
| Response Service | http://localhost:3003/docs |

Session Service OpenAPI JSON:

http://localhost:3002/docs-json

Export the latest Session Service API specification:

```powershell
Invoke-WebRequest `
  -Uri "http://localhost:3002/docs-json" `
  -OutFile "docs/openapi/session-service.openapi.json"
```

### Technical Documentation

- [Requirements](docs/requirements.md)
- [User Stories](docs/user-stories.md)
- [System Architecture](docs/architecture.md)
- [Database Design](docs/database-design.md)
- [Authentication Design](docs/authentication-design.md)
- [Session Management Design](docs/session-management-design.md)
- [Poll Management Design](docs/poll-management-design.md)
- [Testing and Performance Report](docs/testing-performance-report.md)
- [AI Utilization Report](docs/ai-utilization-report.md)
- [AI Usage Log](AI_LOG.md)

### Current Implementation Progress

| Module | Status |
|---|---|
| Project Foundation | Implemented |
| NestJS Backend Foundation | Implemented |
| PostgreSQL Database Foundation | Implemented |
| Authentication and Authorization | Implemented |
| Session Management | Implemented |
| Participant Joining | Implemented |
| Poll and Quiz Management | Implemented; final verification pending |
| Kafka Infrastructure | Planned |
| Response Submission API | Planned |
| Kafka Producer and Consumer | Planned |
| Duplicate Submission Prevention | Planned |
| Consumer Idempotency | Planned |
| Retry and Dead-Letter Processing | Planned |
| Real-Time WebSocket Updates | Planned |
| Quiz Scoring and Leaderboard | Planned |
| React Frontend | Planned |
| Analytics and CSV Export | Planned |
| Complete Docker Compose Deployment | Planned |
| 200+ Participant Load Testing | Planned |

Implementation status does not imply that all
regression tests or production-readiness checks
have been completed.

### Current Limitations

- Kafka-based response processing is not yet implemented.
- Participant response submission is pending.
- Real-time broadcasting is pending.
- Quiz scoring and leaderboard processing are pending.
- Rate limiting currently uses local in-memory storage.
- Closed polls cannot be reopened.
- Full-scale performance testing is pending.
- Final Poll Management regression evidence is incomplete.

The next development phase focuses on Kafka-based
asynchronous response submission and processing.
