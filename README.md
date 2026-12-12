# Real-Time Live Polling & Feedback Platform

Individual full-stack engineering internship project — Aniket Gosavi, Tekdi Technologies.

Hosts create sessions and polls; participants join using a code and submit answers. Kafka decouples response acceptance from persistence and scoring. Real-time delivery and analytics are subsequent milestones.

## Implementation status

| Area | Status as of 12 December 2026 |
|---|---|
| Backend foundation, PostgreSQL, authentication | Implemented |
| Session and poll management | Implemented |
| Kafka submission processing, scoring and lifecycle events | Implemented; API integration 22/22 passed |
| Recovery, retry and DLQ | Infrastructure implemented; retained verification incomplete |
| WebSocket, frontend, analytics and CSV | Planned |
| Full Docker application deployment and 200+ participant load test | Pending |
| Part 2 production API optimization | Awaiting Part 1 review and access |

## Architecture

```mermaid
flowchart LR
  F[React frontend - planned] --> A[Auth :3001]
  F --> S[Session :3002]
  S --> O[Transactional outbox]
  O --> K[Kafka :9092]
  K --> R[Response :3003]
  R --> K
  K --> S
  A --> D[(PostgreSQL :5432)]
  S --> D
  R --> D
  R -.-> W[WebSocket - planned]
  W -.-> F
```

NestJS and TypeScript power three independently runnable services. PostgreSQL 17 uses separate service-owned schemas. TypeORM manages migrations; KafkaJS handles Apache Kafka 4.1.1; JWT RS256 and bcrypt support authentication. Jest, Supertest, SQL and Node integration scripts support testing. Socket.IO, React TypeScript and k6 are planned.

## Local setup (Windows PowerShell)

Prerequisites: Node.js 24, npm, Git, Docker Desktop with Compose. Use the repository root unless specified.

```powershell
git clone https://github.com/mraniket404/real-time-live-polling-platform.git
cd real-time-live-polling-platform
```

Copy `.env.example` to `.env` at the root and within each service if no local file exists. Replace placeholder passwords; service credentials must match the database initialization settings. Never commit credentials or JWT private keys. The service examples are the configuration reference; Kafka brokers are `localhost:9092`, and service ports are 3001, 3002 and 3003.

```powershell
foreach ($service in @('auth-service','session-service','response-service')) {
    Push-Location "services/$service"
    npm ci
    $code = $LASTEXITCODE
    Pop-Location
    if ($code -ne 0) { throw "Install failed: $service" }
}
docker compose up -d postgres kafka
docker compose ps
```

Generate local RSA keys from the Auth Service directory with `node scripts/generate-jwt-keys.cjs` if keys do not already exist. Copy only its public key to `keys/public.pem` in Session and Response services. Configure JWT paths, issuer and audience using the service examples.

Run migrations in dependency order, then create Kafka topics:

```powershell
foreach ($service in @('auth-service','session-service','response-service')) {
    Push-Location "services/$service"
    npm run migration:run
    $code = $LASTEXITCODE
    Pop-Location
    if ($code -ne 0) { throw "Migration failed: $service" }
}
.\scripts\create-kafka-topics.ps1
```

Optional local fixtures: configure seed settings according to [database design](docs/database-design.md), then run `scripts/seed.ps1`. Fixtures are not Kafka-generated responses. Database initialization scripts run only on fresh volumes; do not delete existing volumes to fix configuration.

Start each service in a separate terminal with `npm run start:dev` from its directory. Check `/health/live` and `/health/ready` on each port. Swagger is available at `/docs` and JSON at `/docs-json`.

## API overview

All business routes use `/api/v1`.

| Service | Routes |
|---|---|
| Auth | POST /auth/register, /auth/login; GET /auth/me |
| Session | POST/GET /sessions; GET/PATCH/DELETE /sessions/:id; POST /sessions/:id/start, /end; POST /sessions/join; GET /sessions/:id/state |
| Poll | POST/GET /sessions/:id/polls; GET/PATCH/DELETE /polls/:id; POST /polls/:id/open, /close |
| Submission | POST /polls/:id/responses; GET /submissions/:id/status |

Public registration creates a participant. Host provisioning for local tests is not a production role-management workflow. Sessions move DRAFT → LIVE → ENDED; polls move DRAFT → OPEN → CLOSED. Supported poll types are SINGLE_CHOICE, MULTIPLE_CHOICE, RATING and SHORT_TEXT. Accepted submissions return HTTP 202 and are processed asynchronously. See the design documents for detailed contracts.

## Verification

Run `npm run build`, `npm test -- --runInBand`, `npm run lint -- --deny-warnings` and `npm audit --omit=dev` inside each service. Use isolated test databases for destructive tests. From the root, `node scripts/test-kafka-integration.cjs` requires local test host credentials in TEST_HOST_EMAIL and TEST_HOST_PASSWORD and running services.

Latest observed Kafka integration run: 22/22 passed. Session unit tests: 131/131; earlier Response unit tests: 20/20. These are separate runs, not a cumulative unique-test count or load benchmark. See the testing report for pending evidence.

## Documentation

- [Ai Utilization Report](docs/ai-utilization-report.md)
- [Architecture](docs/architecture.md)
- [Authentication Design](docs/authentication-design.md)
- [Database Design](docs/database-design.md)
- [Kafka Integration Design](docs/kafka-integration-design.md)
- [Poll Management Design](docs/poll-management-design.md)
- [Requirements](docs/requirements.md)
- [Session Management Design](docs/session-management-design.md)
- [Testing Performance Report](docs/testing-performance-report.md)
- [User Stories](docs/user-stories.md)
- [AI usage log](AI_LOG.md)
- OpenAPI snapshots: `docs/openapi/` (pre-Day 7; regenerate after API changes).

## Limitations and workflow

Use feature branches, small commits and reviewed pull requests. The outbox interpretation of Kafka-first ingestion requires mentor confirmation. Retry exhaustion, lifecycle ordering evidence, recovery tests, full deployment and load testing remain open. Part 2 begins only after the required review and repository access. AI assistance is recorded in the AI report and log; independent developer reflections remain the developer's responsibility.
