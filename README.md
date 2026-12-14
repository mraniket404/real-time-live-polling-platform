# Real-Time Live Polling & Feedback Platform

An event-driven full-stack platform for live polling, quizzes,
participant feedback, real-time results, leaderboard and analytics.

**Application:** LivePoll
**Developer:** Aniket Gosavi
**Role:** Full-Stack Engineer Intern
**Organization:** Tekdi Technologies
**Project Type:** Individual Internship Project
**Last Updated:** 14 December 2026
**Status:** Part 1 implementation completed; final review pending.

---

## Table of Contents

- Overview
- Development Status
- Features
- Technology Stack
- System Architecture
- Backend Services
- Repository Structure
- Getting Started
- Environment Configuration
- Database Architecture
- Kafka Architecture
- REST API Reference
- WebSocket API
- Frontend Architecture
- Swagger Documentation
- Testing and Performance
- Security
- Known Limitations
- Troubleshooting
- Technical Documentation
- AI Utilization
- Development Workflow
- Development Roadmap
- Author

---

## 1. Overview

LivePoll enables hosts to conduct interactive live sessions,
polls and quizzes while participants join using unique session
codes and submit responses in real time.

The platform uses an event-driven architecture to separate
response acceptance from asynchronous response processing.

This design supports concurrent submissions, duplicate
response prevention, reliable persistence and real-time
result updates.

### Project Scope

The internship project consists of two parts.

### Part 1: Real-Time Live Polling & Feedback Platform

- Full-stack application development
- Event-driven backend architecture
- Concurrent response processing
- Real-time communication
- Analytics and leaderboard
- Performance testing
- Docker-based deployment

### Part 2: API Optimization of Production Applications

- Existing application API audit
- Duplicate and redundant request identification
- API performance optimization
- Before-and-after performance comparison
- Regression verification

Part 2 requires mentor approval and access to the
assigned production application repositories.

---

## 2. Development Status

| Component | Status |
|---|---|
| Requirements analysis | Completed |
| User stories | Completed |
| System architecture | Completed |
| NestJS backend foundation | Implemented |
| PostgreSQL database foundation | Implemented |
| Authentication and authorization | Implemented |
| Session management | Implemented |
| Participant joining | Implemented |
| Poll and quiz management | Implemented |
| Kafka infrastructure | Implemented |
| Asynchronous response processing | Implemented |
| Transactional outbox | Implemented |
| Consumer idempotency | Implemented |
| Retry and DLQ infrastructure | Implemented |
| WebSocket communication | Implemented |
| Quiz scoring | Implemented |
| Live results | Implemented |
| Leaderboard | Implemented |
| Session and poll analytics | Implemented |
| CSV export | Implemented |
| Responsive React frontend | Implemented |
| Docker Compose integration | Implemented |
| 250 concurrent submissions | Verified |
| Submission latency target | Not achieved |
| Refresh token authentication | Pending |
| Part 1 mentor review | Pending |
| Part 2 API optimization | Awaiting repository access |

Implementation status does not imply complete regression
verification or production readiness.

---

## 3. Features

### 3.1 Authentication and Authorization

- Participant registration
- User login
- Current user profile
- bcrypt password hashing
- RS256 JWT authentication
- Role-based access control
- Protected frontend routes
- Backend authorization guards
- Request validation
- Authentication rate limiting

Supported roles:

- ADMIN
- HOST
- PARTICIPANT

Public registration is restricted to Participant accounts.

Host and Admin provisioning policies remain subject to
mentor confirmation.

### 3.2 Session Management

- Create sessions
- Edit draft sessions
- Delete draft sessions
- Search and filter sessions
- Paginated session listing
- Unique participant join codes
- Optional session scheduling
- Start and end sessions
- Host ownership validation
- Participant membership validation
- Late participant joining
- Participant session state recovery

Session lifecycle:

    DRAFT -> LIVE -> ENDED

Ending a session automatically closes its open polls.

### 3.3 Poll and Quiz Management

Supported question types:

| Type | Description |
|---|---|
| SINGLE_CHOICE | Select one answer |
| MULTIPLE_CHOICE | Select multiple answers |
| RATING | Submit a numeric rating |
| SHORT_TEXT | Submit a text response |

Additional features:

- Create questions
- Edit draft questions
- Delete draft questions
- Open and close polls
- Configure correct quiz answers
- Configure quiz points
- Validate question options
- Prevent duplicate options
- Support multiple open polls
- Search and filter questions
- Paginated question listing

Poll lifecycle:

    DRAFT -> OPEN -> CLOSED

### 3.4 Participant Experience

- Join sessions using a six-character code
- View currently open questions
- Submit answers
- Track submission processing status
- Prevent duplicate submissions
- View available poll results
- View quiz leaderboard
- Receive real-time session updates
- View completed session information

Correct quiz answers are not exposed through participant
question data.

### 3.5 Asynchronous Response Processing

- Kafka-based event publishing
- Transactional outbox
- Durable submission acceptance
- Asynchronous response persistence
- Idempotent response processing
- Database uniqueness constraints
- Retry infrastructure
- Dead-letter queue infrastructure
- Submission status tracking

Submission lifecycle:

    QUEUED -> PUBLISHED -> PROCESSED

Failed submissions can transition to:

    FAILED

### 3.6 Real-Time Communication

- Socket.IO WebSocket communication
- JWT-authenticated connections
- Session-based rooms
- Host-specific rooms
- User-specific rooms
- Session lifecycle notifications
- Poll opening and closing notifications
- Result update notifications
- Leaderboard update notifications
- Private submission status notifications
- Connection status indicators
- Reconnection support

Periodic frontend polling loops are avoided.

### 3.7 Results and Leaderboard

- Total participant count
- Total response count
- Participation percentage
- Option distribution
- Rating distribution
- Average rating
- Quiz score calculation
- Participant ranking
- Correct answer count
- Average response time
- Paginated leaderboard

Quiz scoring uses exact answer matching.

Multiple-choice quiz responses receive full points only
when the selected options match the configured correct
answer set.

### 3.8 Analytics and CSV Export

Session analytics:

- Total participants
- Active participants
- Inactive participants
- Total polls
- Total responses
- Overall participation rate
- Poll type distribution
- Poll status distribution
- Response time statistics
- Quiz accuracy
- Top scorers

Question analytics:

- Participation rate
- Unanswered participant count
- Option distribution
- Rating statistics
- Response time statistics
- Quiz performance
- Short-text response statistics

Additional features:

- Poll type filters
- Poll status filters
- Date range filters
- Interactive charts
- Paginated analytics
- Client-side CSV export
- CSV formula injection protection

---

## 4. Technology Stack

| Layer | Technology |
|---|---|
| Frontend | React, TypeScript |
| Frontend Build Tool | Vite |
| Styling | Tailwind CSS |
| Routing | React Router |
| Server State | TanStack Query |
| HTTP Client | Axios |
| Form Management | React Hook Form |
| Schema Validation | Zod |
| Charts | Recharts |
| Icons | Lucide React |
| Notifications | Sonner |
| Backend | NestJS, TypeScript |
| Database | PostgreSQL 17 |
| ORM | TypeORM |
| Message Broker | Apache Kafka 4.1.1 |
| Kafka Client | KafkaJS |
| Real-Time Communication | Socket.IO |
| Authentication | Passport, JWT RS256 |
| Password Hashing | bcrypt |
| API Documentation | Swagger / OpenAPI |
| Unit Testing | Jest |
| API Testing | Supertest |
| Load Testing | k6 |
| Containerization | Docker |
| Orchestration | Docker Compose |
| Reverse Proxy | Nginx |
| Version Control | Git and GitHub |

Redis is not currently required.

Caching and additional infrastructure should be introduced
only when supported by measured performance requirements.

---

## 5. System Architecture

The application consists of three independently runnable
backend services and a React frontend.

```mermaid
flowchart TD
    U[Host and Participant]
    F[React Frontend]
    N[Nginx Reverse Proxy]
    A[Auth Service]
    S[Session Service]
    R[Response Service]
    K[Apache Kafka]
    P[(PostgreSQL)]
    W[WebSocket Gateway]

    U --> F
    F --> N
    N --> A
    N --> S
    N --> R
    A --> P
    S --> P
    S --> K
    K --> R
    R --> P
    R --> K
    R --> W
    W --> N
    N --> F
```

### Response Processing Workflow

```mermaid
flowchart TD
    A[Participant submits answer]
    B[Session Service validates request]
    C[Validate membership and poll state]
    D[Persist submission and outbox event]
    E[Return HTTP 202 Accepted]
    F[Outbox Publisher]
    G[Kafka Response Topic]
    H[Response Consumer]
    I[Idempotent Database Transaction]
    J[Persist Response and Score]
    K[Publish Processing Status]
    L[WebSocket Notification]
    M[Frontend Updates Results]

    A --> B
    B --> C
    C --> D
    D --> E
    D --> F
    F --> G
    G --> H
    H --> I
    I --> J
    J --> K
    J --> L
    L --> M
```

The submission endpoint does not directly persist final
responses or calculate final result aggregates.

HTTP 202 indicates durable acceptance of the submission.

The Response Service asynchronously processes the event
and persists the final response.

---

## 6. Backend Services

### Auth Service

Port: 3001

Responsibilities:

- User registration
- User authentication
- Password hashing
- JWT generation
- User profile retrieval
- Authentication rate limiting

The Auth Service owns the authentication schema and
RSA private signing key.

### Session Service

Port: 3002

Responsibilities:

- Session management
- Poll and quiz management
- Participant membership
- Join code generation
- Submission validation
- Duplicate submission prevention
- Transactional outbox
- Kafka event publishing
- Submission status tracking

### Response Service

Port: 3003

Responsibilities:

- Kafka event consumption
- Response persistence
- Consumer idempotency
- Quiz scoring
- Retry handling
- Dead-letter queue handling
- Poll results
- Leaderboard
- Analytics
- WebSocket communication

---

## 7. Repository Structure

```text
real-time-live-polling-platform/
|
|-- services/
|   |-- auth-service/
|   |   |-- src/
|   |   |-- test/
|   |   |-- Dockerfile
|   |   |-- .dockerignore
|   |   |-- .env.example
|   |   |-- package.json
|   |
|   |-- session-service/
|   |   |-- src/
|   |   |-- test/
|   |   |-- Dockerfile
|   |   |-- .dockerignore
|   |   |-- .env.example
|   |   |-- package.json
|   |
|   |-- response-service/
|       |-- src/
|       |-- test/
|       |-- Dockerfile
|       |-- .dockerignore
|       |-- .env.example
|       |-- package.json
|
|-- frontend/
|   |-- src/
|   |   |-- api/
|   |   |-- components/
|   |   |-- config/
|   |   |-- constants/
|   |   |-- features/
|   |   |-- hooks/
|   |   |-- pages/
|   |   |-- types/
|   |   |-- utils/
|   |-- Dockerfile
|   |-- nginx.conf
|   |-- .dockerignore
|   |-- .env.example
|   |-- package.json
|
|-- database/
|   |-- init/
|
|-- docker/
|
|-- scripts/
|
|-- load-tests/
|   |-- scripts/
|   |-- data/
|   |-- results/
|
|-- docs/
|   |-- openapi/
|   |-- architecture.md
|   |-- requirements.md
|   |-- user-stories.md
|   |-- database-design.md
|   |-- authentication-design.md
|   |-- session-management-design.md
|   |-- poll-management-design.md
|   |-- kafka-integration-design.md
|   |-- realtime-websocket-design.md
|   |-- analytics-design.md
|   |-- frontend-design.md
|   |-- deployment-guide.md
|   |-- load-testing-report.md
|   |-- testing-performance-report.md
|   |-- ai-utilization-report.md
|
|-- postman/
|-- compose.yaml
|-- .env.example
|-- .gitignore
|-- AI_LOG.md
|-- README.md
```

---

## 8. Getting Started

### Prerequisites

- Git
- Node.js 24
- npm
- Docker Desktop or Docker Engine
- Docker Compose
- PowerShell for provided Windows scripts

### 8.1 Clone Repository

```bash
git clone https://github.com/mraniket404/real-time-live-polling-platform.git

cd real-time-live-polling-platform
```

Repository access may be required.

### 8.2 Configure Environment Variables

Create the required environment files using the
provided environment templates.

PowerShell:

```powershell
Copy-Item .env.example .env

Copy-Item services/auth-service/.env.example services/auth-service/.env

Copy-Item services/session-service/.env.example services/session-service/.env

Copy-Item services/response-service/.env.example services/response-service/.env

Copy-Item frontend/.env.example frontend/.env
```

Configure actual local database passwords and other
required environment values before starting services.

Do not overwrite an existing configured environment
file unless intentional.

### 8.3 Install Backend Dependencies

```powershell
Push-Location services/auth-service
npm ci
Pop-Location

Push-Location services/session-service
npm ci
Pop-Location

Push-Location services/response-service
npm ci
Pop-Location
```

### 8.4 Generate JWT Signing Keys

```powershell
Push-Location services/auth-service

node scripts/generate-jwt-keys.cjs

Pop-Location
```

The Auth Service requires the private and public keys.

The Session and Response services require only the
public verification key.

Configure or copy the public key according to the
service environment configuration and Docker mounts.

Never commit the private signing key.

### 8.5 Start Complete Application

Run from the project root:

```bash
docker compose up -d --build
```

Docker Compose initializes:

- PostgreSQL
- Kafka
- Kafka topics
- Authentication database migrations
- Session database migrations
- Response database migrations
- Auth Service
- Session Service
- Response Service
- Frontend

### 8.6 Verify Service Status

```bash
docker compose ps
```

The long-running services should be healthy.

Initialization services are expected to exit successfully
after completing their tasks.

### 8.7 Seed Development Data

Configure the required seed environment variables
before executing the seed script.

PowerShell:

```powershell
$env:SEED_ENABLED="true"

$env:SEED_PASSWORD=Read-Host "Enter development seed password"

.\scripts\seed.ps1
```

The development seed script provides sample users,
sessions, polls and responses.

Seeded accounts are intended for development and
demonstration only.

Do not use development credentials in production.

### 8.8 Access Application

| Application | URL |
|---|---|
| LivePoll Frontend | http://localhost:8080 |
| Auth Service | http://localhost:3001 |
| Session Service | http://localhost:3002 |
| Response Service | http://localhost:3003 |
| Auth Swagger | http://localhost:3001/docs |
| Session Swagger | http://localhost:3002/docs |
| Response Swagger | http://localhost:3003/docs |

### 8.9 Stop Application

```bash
docker compose down
```

Persistent database and Kafka volumes are retained.

Avoid using the volume removal option unless permanent
deletion of development data is intended.

---

## 9. Local Development

The services can also be executed independently.

Start infrastructure:

```bash
docker compose up -d postgres kafka
```

Apply database migrations in the required order:

```powershell
Push-Location services/auth-service
npm run migration:run
Pop-Location

Push-Location services/session-service
npm run migration:run
Pop-Location

Push-Location services/response-service
npm run migration:run
Pop-Location
```

Create Kafka topics:

```powershell
.\scripts\create-kafka-topics.ps1
```

Start each backend service in a separate terminal.

### Terminal 1: Auth Service

```bash
cd services/auth-service
npm run start:dev
```

### Terminal 2: Session Service

```bash
cd services/session-service
npm run start:dev
```

### Terminal 3: Response Service

```bash
cd services/response-service
npm run start:dev
```

### Terminal 4: Frontend

```bash
cd frontend
npm ci
npm run dev
```

Frontend development URL:

    http://localhost:5173

Stop conflicting Docker application containers before
running local services on the same ports.

---

## 10. Environment Configuration

### 10.1 Database Configuration

```env
DB_HOST=127.0.0.1
DB_PORT=5432
DB_NAME=live_polling_db
DB_USERNAME=<service_database_user>
DB_PASSWORD=<database_password>
DB_SCHEMA=<service_schema>
```

Docker services use the internal PostgreSQL hostname:

```env
DB_HOST=postgres
```

Database synchronization is disabled.

Schema changes are managed using TypeORM migrations.

### 10.2 JWT Configuration

```env
JWT_ISSUER=live-polling-auth
JWT_AUDIENCE=live-polling-platform
JWT_ACCESS_TOKEN_TTL=900
JWT_PRIVATE_KEY_PATH=keys/private.pem
JWT_PUBLIC_KEY_PATH=keys/public.pem
```

The private key is required only by the Auth Service.

Access tokens currently expire after 900 seconds.

Refresh token functionality is planned.

### 10.3 Kafka Configuration

```env
KAFKA_BROKERS=localhost:9092
```

Docker configuration:

```env
KAFKA_BROKERS=kafka:29092
```

Each Kafka-enabled service has its own client identifier
and configured consumer group identifiers.

### 10.4 WebSocket Configuration

```env
WS_ALLOWED_ORIGINS=http://localhost:5173
WS_PING_INTERVAL=25000
WS_PING_TIMEOUT=20000
WS_MAX_HTTP_BUFFER_SIZE=100000
```

The Docker deployment also permits the configured
frontend origin on port 8080.

### 10.5 Frontend Development Configuration

```env
VITE_APP_NAME=LivePoll
VITE_AUTH_API_URL=http://localhost:3001/api/v1
VITE_SESSION_API_URL=http://localhost:3002/api/v1
VITE_RESPONSE_API_URL=http://localhost:3003/api/v1
VITE_SOCKET_URL=http://localhost:3003
VITE_API_TIMEOUT=10000
```

### 10.6 Frontend Production Configuration

```env
VITE_APP_NAME=LivePoll
VITE_AUTH_API_URL=/gateway/auth/api/v1
VITE_SESSION_API_URL=/gateway/session/api/v1
VITE_RESPONSE_API_URL=/gateway/response/api/v1
VITE_SOCKET_URL=/
VITE_API_TIMEOUT=10000
```

Nginx proxies frontend requests to the appropriate
backend service.

Production frontend configuration contains public
application settings only.

---

## 11. Database Architecture

The platform uses PostgreSQL with separate schemas
and database roles for service ownership.

### Authentication Schema

- auth.users

### Session Schema

- session.sessions
- session.polls
- session.options
- session.session_participants
- session.submission_requests
- session.outbox_events

### Response Schema

- response.responses
- response.response_options

### Database Design Principles

- UUID primary keys
- Foreign key constraints
- Unique constraints
- Check constraints
- Normalized relational tables
- Service-specific database roles
- Explicit cross-schema permissions
- Transactional persistence
- Query-oriented indexes
- Migration-based schema management

### Duplicate Response Prevention

Duplicate submissions are prevented through multiple
layers:

1. Frontend submission protection.
2. Submission tracking uniqueness constraints.
3. Transactional submission validation.
4. Unique response event identifiers.
5. Unique poll and participant combinations.
6. Idempotent consumer processing.

The database is the authoritative layer for enforcing
response uniqueness.

### Aggregation Strategy

Analytics use PostgreSQL aggregation queries rather
than recalculating results in application memory.

Relevant read operations use consistent database
snapshots where required.

Indexes and SQL optimization are evaluated using
measured query execution behavior.

---

## 12. Kafka Architecture

### Kafka Topics

| Topic | Purpose |
|---|---|
| poll.response.submitted.v1 | Accepted response events |
| poll.response.retry.v1 | Retryable response events |
| poll.response.dlq.v1 | Dead-letter events |
| poll.response.status.v1 | Submission processing status |
| session.lifecycle.v1 | Session and poll lifecycle events |

The local Kafka configuration uses:

- KRaft mode
- One broker
- Three partitions per application topic
- Replication factor of one
- Persistent Kafka storage
- Explicit topic creation

### Consumer Groups

- response-processing-group
- session-lifecycle-group
- submission-status-group

### Partition Keys

Response events use:

    pollId:participantId

Session lifecycle events use:

    sessionId

The partitioning strategy supports ordering for
related events within a partition.

It does not guarantee global ordering across all
Kafka partitions.

### Delivery Semantics

The platform uses at-least-once event delivery.

Consumer offsets are committed after the relevant
processing and status publishing operations succeed.

Database uniqueness constraints and idempotent
processing protect against duplicate persistence.

### Transactional Outbox

Submission tracking and outbox events are persisted
within the same database transaction.

The outbox publisher asynchronously sends pending
events to Kafka.

This reduces the risk of losing an accepted submission
when Kafka is temporarily unavailable.

### Retry and Dead-Letter Handling

Retryable processing failures use retry events.

Invalid or permanently rejected events can be routed
to the dead-letter queue.

Retry exhaustion and operational recovery policies
require further verification before production use.

---

## 13. REST API Reference

All application REST APIs use the base prefix:

    /api/v1

### 13.1 Authentication APIs

| Method | Endpoint | Description |
|---|---|---|
| POST | /auth/register | Register participant |
| POST | /auth/login | Authenticate user |
| GET | /auth/me | Get current user |

### 13.2 Session APIs

| Method | Endpoint | Description |
|---|---|---|
| POST | /sessions | Create session |
| GET | /sessions | List sessions |
| GET | /sessions/:id | Get session details |
| PATCH | /sessions/:id | Update draft session |
| DELETE | /sessions/:id | Delete draft session |
| POST | /sessions/:id/start | Start session |
| POST | /sessions/:id/end | End session |
| POST | /sessions/join | Join session |
| GET | /sessions/:id/state | Get participant state |

### 13.3 Poll APIs

| Method | Endpoint | Description |
|---|---|---|
| POST | /sessions/:id/polls | Create poll |
| GET | /sessions/:id/polls | List polls |
| PATCH | /polls/:id | Update draft poll |
| DELETE | /polls/:id | Delete draft poll |
| POST | /polls/:id/open | Open poll |
| POST | /polls/:id/close | Close poll |

### 13.4 Submission APIs

| Method | Endpoint | Description |
|---|---|---|
| POST | /polls/:id/responses | Submit answer |
| GET | /submissions/:id/status | Get submission status |

### 13.5 Results and Analytics APIs

These endpoints are provided by the Response Service.

| Method | Endpoint | Description |
|---|---|---|
| GET | /polls/:id/results | Get poll results |
| GET | /polls/:id/analytics | Get poll analytics |
| GET | /sessions/:id/leaderboard | Get leaderboard |
| GET | /sessions/:id/analytics | Get session analytics |

CSV export is currently implemented in the frontend
using authorized analytics API responses.

### HTTP Status Codes

| Code | Meaning |
|---|---|
| 200 | Successful request |
| 201 | Resource created |
| 202 | Submission accepted |
| 400 | Invalid request |
| 401 | Authentication required |
| 403 | Access forbidden |
| 404 | Resource not found |
| 409 | Resource or submission conflict |
| 429 | Rate limit exceeded |
| 500 | Internal server error |
| 503 | Service unavailable |

---

## 14. WebSocket API

The Response Service provides a Socket.IO gateway.

Development endpoint:

    http://localhost:3003

Docker deployment uses the frontend origin and
Nginx WebSocket proxy.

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

### Leave Session Room

```typescript
socket.emit('session:leave', {
  sessionId,
});
```

### Room Structure

    session:<sessionId>
    host:<sessionId>
    user:<userId>

Room membership is validated against the authenticated
user role, session ownership and participant membership.

### Server Events

| Event | Description |
|---|---|
| session:updated | Session state changed |
| session:ended | Session ended |
| poll:opened | Poll opened |
| poll:closed | Poll closed |
| results:updated | Poll results changed |
| leaderboard:updated | Leaderboard changed |
| submission:processed | Submission processed |
| submission:failed | Submission failed |
| auth:expired | Authentication expired |

### Reconnection Strategy

The frontend supports reconnecting after temporary
network interruptions.

After reconnection, relevant REST queries are invalidated
to recover the latest server state.

WebSocket notifications are not treated as the sole
authoritative source of persisted application data.

Expired authentication currently requires a new login.

Automatic credential renewal is planned.

---

## 15. Frontend Architecture

The frontend uses a feature-based architecture.

### Application Layers

| Layer | Responsibility |
|---|---|
| api | Typed API communication |
| components | Reusable UI components |
| config | Environment configuration |
| constants | Shared application constants |
| features | Feature-specific logic |
| hooks | Reusable React hooks |
| pages | Application screens |
| types | TypeScript interfaces |
| utils | Shared utility functions |

### Authentication State

React Context manages authentication state.

JWT access tokens are stored in sessionStorage.

Protected routes enforce role-based navigation.

Backend authorization remains authoritative.

### Server State

TanStack Query provides:

- Query caching
- Request deduplication
- Mutation handling
- Query invalidation
- Loading states
- Error states
- Data refetching after reconnection

### Real-Time State

Socket.IO events invalidate relevant server-state queries.

The frontend avoids continuous interval-based result
polling.

### User Interface

The application includes:

- Responsive desktop layouts
- Mobile navigation
- Reusable buttons and form controls
- Loading indicators
- Empty states
- Error states
- Status indicators
- Interactive analytics charts
- CSV export

### Frontend Production Build

```bash
cd frontend
npm ci
npm run build
```

Tailwind CSS is compiled during the production build.

The production application is served through Nginx.

---

## 16. Docker Deployment

The integrated Docker Compose environment contains six
long-running services.

| Service | Port |
|---|---:|
| Frontend | 8080 |
| Auth Service | 3001 |
| Session Service | 3002 |
| Response Service | 3003 |
| PostgreSQL | 5432 |
| Kafka | 9092 |

Additional initialization services:

- Kafka topic initialization
- Auth database migration
- Session database migration
- Response database migration

### Docker Design

- Multi-stage application builds
- Production dependency installation
- Non-root backend runtime users
- Persistent PostgreSQL storage
- Persistent Kafka storage
- Internal Docker networking
- Service health checks
- Dependency-based initialization
- Nginx API reverse proxy
- WebSocket proxy support

### Useful Commands

Start application:

```bash
docker compose up -d --build
```

Check services:

```bash
docker compose ps
```

View logs:

```bash
docker compose logs --tail=100
```

View specific service logs:

```bash
docker compose logs -f session-service
```

Rebuild frontend:

```bash
docker compose up -d --build frontend
```

Restart frontend proxy:

```bash
docker compose restart frontend
```

Stop application:

```bash
docker compose down
```

This Docker configuration is intended for local
development and project demonstration.

---

## 17. Swagger Documentation

Interactive API documentation is available at:

| Service | Swagger URL |
|---|---|
| Auth | http://localhost:3001/docs |
| Session | http://localhost:3002/docs |
| Response | http://localhost:3003/docs |

OpenAPI JSON is available at:

    http://localhost:3001/docs-json
    http://localhost:3002/docs-json
    http://localhost:3003/docs-json

Protected endpoints require a valid Bearer token.

---

## 18. Health Check Endpoints

Each backend service exposes:

    GET /health/live
    GET /health/ready

Example:

```bash
curl http://localhost:3001/health/ready

curl http://localhost:3002/health/ready

curl http://localhost:3003/health/ready
```

Liveness indicates that the service is running.

Readiness checks determine whether configured
dependencies are available.

---

## 19. Testing

The project uses multiple testing approaches.

- Backend unit testing
- API integration testing
- Database constraint testing
- Authorization testing
- Concurrent submission testing
- Kafka integration testing
- WebSocket authentication testing
- WebSocket integration testing
- Consumer recovery scripts
- Frontend production build verification
- Manual frontend workflow verification

### Backend Unit Tests

Run inside the relevant backend service:

```bash
npm run test
```

### Backend Build Verification

```bash
npm run build
```

### Lint Verification

```bash
npm run lint
```

### Production Dependency Audit

```bash
npm audit --omit=dev
```

### Kafka Smoke Test

```powershell
.\scripts\test-kafka-smoke.ps1
```

### Frontend Build Verification

```bash
cd frontend
npm run build
```

### Manual Frontend Verification

The developer reported successful execution of the
main host and participant workflow.

The workflow includes:

- Host authentication
- Session creation
- Question creation
- Session activation
- Participant joining
- Answer submission
- Result and analytics workflows

The authentication expiry limitation was identified
during manual application usage.

Detailed test evidence and limitations are documented
in the testing reports.

---

## 20. Performance Testing

### Objective

Evaluate the platform's ability to accept concurrent
participant submissions without losing responses or
creating duplicate persisted records.

### Test Environment

- Local Docker Compose environment
- PostgreSQL 17
- Apache Kafka 4.1.1
- NestJS backend
- k6 2.4.0

### Test Configuration

- 250 authenticated participants
- One response per participant
- Synchronized concurrent requests
- Direct Session Service API access
- HTTP 202 acceptance validation

### Performance Targets

| Metric | Target |
|---|---|
| Concurrent participants | At least 200 |
| Request success rate | At least 99% |
| Duplicate persisted responses | Zero |
| p95 submission latency | Below 500 ms |

### Benchmark Results

| Metric | Baseline | Optimization Experiment |
|---|---:|---:|
| Participants | 250 | 250 |
| Accepted submissions | 250 | 250 |
| Rejected submissions | 0 | 0 |
| Success rate | 100% | 100% |
| Error rate | 0% | 0% |
| Average latency | 633.82 ms | 816.67 ms |
| Median latency | 654.60 ms | 825.98 ms |
| p90 latency | 1004.50 ms | 1361.39 ms |
| p95 latency | 1056.40 ms | 1442.66 ms |
| p99 latency | 1095.09 ms | 1501.51 ms |
| Maximum latency | 1097.50 ms | 1513.61 ms |

### Database Integrity Verification

The second benchmark was verified against PostgreSQL.

| Metric | Actual Result |
|---|---:|
| Persisted responses | 250 |
| Unique participants | 250 |
| Unique event IDs | 250 |
| Duplicate responses | 0 |
| Processed submissions | 250 |

### Optimization Experiment

The experiment evaluated two changes together:

- Increased database connection pool size
- Combined submission and outbox insertion using SQL CTE

The measured p95 latency increased by approximately
36.56%.

The experimental tracked source changes were reverted.

Because both changes were evaluated together, their
individual performance impact was not isolated.

### Analytics Query Optimization

Session analytics SQL queries were evaluated using
synthetic database benchmark data.

The benchmark included approximately:

- 2,000 participants
- 50 closed polls
- 100,000 responses

Five of six measured query scenarios improved.

| Query | Baseline Average | Optimized Average |
|---|---:|---:|
| Session summary | 424.036 ms | 310.007 ms |
| Filtered rating summary | 244.340 ms | 139.044 ms |
| Filtered quiz summary | 58.606 ms | 49.608 ms |
| Poll analytics page | 37.204 ms | 30.173 ms |
| Second analytics page | 39.449 ms | 32.145 ms |
| Top scorers | 38.004 ms | 39.406 ms |

The top-scorer query showed a small regression.

These measurements represent SQL benchmark execution
rather than complete HTTP request latency.

### Load Testing Scripts

```text
load-tests/scripts/
|-- prepare-test-data.cjs
|-- concurrent-submissions.js
|-- duplicate-submissions.js
|-- consumer-recovery.cjs
```

Test data preparation requires valid local Host
credentials and a running application.

Generated access tokens and temporary test data
must not be committed.

### Performance Conclusion

The platform successfully accepted 250 concurrent
submissions in both benchmark runs.

Database verification confirmed zero duplicate
persisted responses in the second benchmark.

The concurrency and data integrity objectives were met.

The p95 latency target was not achieved.

HTTP 202 acceptance latency is different from complete
asynchronous response processing latency.

Further performance optimization is required before
making production-scale capacity claims.

---

## 21. Security

Implemented security measures include:

- RS256 JWT authentication
- bcrypt password hashing
- Role-based authorization
- Resource ownership validation
- Participant membership validation
- DTO input validation
- Structured exception handling
- Helmet security middleware
- Configured CORS policies
- Authentication rate limiting
- Submission request rate limiting
- WebSocket origin validation
- WebSocket authentication
- Database role separation
- Database uniqueness constraints
- Participant-safe question responses
- CSV formula injection protection

### Secret Management

The following must never be committed:

- Actual environment credentials
- RSA private keys
- Database passwords
- JWT access tokens
- Generated participant token files
- Sensitive load testing data

Environment templates may contain placeholder values.

Temporary rate-limit increases used during load testing
must be restored after the test.

Production deployment requires HTTPS and additional
secret management and operational security controls.

---

## 22. Known Limitations

### Authentication Session Expiry

Access tokens expire after 15 minutes.

Refresh token functionality is not yet implemented.

Users currently need to authenticate again after
access token expiration.

This affects long-running live sessions.

A separate authentication improvement is planned to
support automatic token renewal and session persistence.

### Performance

The p95 submission latency target of 500 ms was
not achieved during concurrent load testing.

Additional profiling and targeted optimization are
required.

### Kafka Infrastructure

The local deployment uses one Kafka broker with a
replication factor of one.

This configuration does not provide production-grade
broker fault tolerance.

### Recovery Verification

Concurrent duplicate-submission and consumer recovery
scripts are available.

Final results for these scenarios must be supported
by saved test evidence.

An earlier duplicate submission test returned HTTP 401
because the access tokens had expired.

That result does not establish duplicate rejection.

### Real-Time Communication

High-frequency result events may require additional
event coalescing and query invalidation optimization.

Automatic WebSocket credential renewal is not yet
implemented.

### Participant State

Cross-device submission status recovery is limited.

### Production Deployment

The current Docker environment is intended for local
development and demonstration.

Production readiness requires additional work involving:

- HTTPS
- Secure secret management
- Monitoring and alerting
- Database backups
- Kafka availability
- Resource scaling
- Disaster recovery
- Security and regression verification

---

## 23. Troubleshooting

### Docker Engine Is Not Running

Start Docker Desktop and verify:

```bash
docker info
```

Then run:

```bash
docker compose up -d
```

### PostgreSQL or Kafka Is Not Ready

```bash
docker compose ps

docker compose logs postgres

docker compose logs kafka
```

### Database Authentication Failure

Verify that:

- Root environment credentials are correct.
- Service database credentials match PostgreSQL roles.
- Database names and schema names are correct.
- Existing database volumes use the expected credentials.

Changing environment passwords does not automatically
update roles in an existing PostgreSQL volume.

Do not delete persistent volumes as the first
troubleshooting step.

### Migration Failure

Inspect migration service logs:

```bash
docker compose logs auth-migrate

docker compose logs session-migrate

docker compose logs response-migrate
```

### JWT Authentication Failure

Verify:

- RSA public and private keys match.
- JWT issuer is consistent.
- JWT audience is consistent.
- Access token has not expired.
- Service key paths are correct.

### Automatic Logout After 15 Minutes

This is a known authentication limitation.

The current access token expires after 900 seconds.

Log in again until refresh token functionality
is implemented.

### WebSocket Connection Rejected

Verify:

- Valid access token
- Configured allowed origin
- Session membership
- Host ownership
- Response Service availability
- Nginx WebSocket proxy configuration

### Frontend API Requests Fail

Check:

```bash
docker compose ps

docker compose logs frontend
```

Verify the frontend API configuration and backend
service availability.

If backend containers were recreated, restarting the
frontend proxy may resolve stale upstream connections.

```bash
docker compose restart frontend
```

### HTTP 429 During Testing

The application uses rate limiting.

Temporary load testing configurations must be applied
only in the controlled development environment.

Restore normal security limits after testing.

---

## 24. Technical Documentation

| Document | Description |
|---|---|
| [Requirements](docs/requirements.md) | Functional and non-functional requirements |
| [User Stories](docs/user-stories.md) | User stories and acceptance criteria |
| [System Architecture](docs/architecture.md) | Technical architecture and design |
| [Database Design](docs/database-design.md) | Schema, relationships and constraints |
| [Authentication Design](docs/authentication-design.md) | Authentication and authorization |
| [Session Management](docs/session-management-design.md) | Session lifecycle and joining |
| [Poll Management](docs/poll-management-design.md) | Poll and quiz implementation |
| [Kafka Integration](docs/kafka-integration-design.md) | Event-driven processing |
| [WebSocket Design](docs/realtime-websocket-design.md) | Real-time communication |
| [Analytics Design](docs/analytics-design.md) | Results, leaderboard and analytics |
| [Frontend Design](docs/frontend-design.md) | React frontend architecture |
| [Deployment Guide](docs/deployment-guide.md) | Docker deployment instructions |
| [Load Testing Report](docs/load-testing-report.md) | Concurrent submission benchmarks |
| [Testing and Performance](docs/testing-performance-report.md) | Test results and limitations |
| [AI Utilization Report](docs/ai-utilization-report.md) | AI usage and validation |
| [AI Log](AI_LOG.md) | AI-assisted development history |

---

## 25. AI Utilization

AI tools were used extensively during development for:

- Technical learning
- Architecture discussions
- Implementation guidance
- Source code generation
- Debugging
- Database design assistance
- Test script generation
- Frontend development
- Docker configuration
- Performance analysis
- Documentation assistance

AI-generated suggestions were evaluated through
implementation checks, builds, manual workflows
and measured test results.

Not every AI-generated suggestion was accepted.

An unsuccessful submission optimization experiment
was reverted after measured performance regression.

The AI utilization report and AI_LOG.md document
the contributions, validation, rejected suggestions
and developer learning.

AI-generated output is not considered independently
verified without supporting evidence.

---

## 26. Development Workflow

The project follows feature-based Git development.

### Workflow

1. Analyze requirements.
2. Understand the technical problem.
3. Design the implementation.
4. Create a feature branch.
5. Implement the feature.
6. Perform necessary validation.
7. Update technical documentation.
8. Review changes.
9. Commit and push.
10. Create a pull request.
11. Merge after the applicable review process.

### Branch Naming

```text
feat/<feature-name>
fix/<bug-name>
docs/<documentation-name>
```

### Commit Examples

```text
feat: implement session management

feat: add asynchronous response processing

feat: integrate realtime websocket communication

feat: implement frontend and docker deployment

fix: prevent duplicate response persistence

docs: update performance testing report
```

Production application changes for Part 2 must follow
the assigned repository review and approval process.

---

## 27. Development Roadmap

### Part 1

- [x] Requirements and user stories
- [x] System architecture
- [x] Backend foundation
- [x] PostgreSQL database
- [x] Authentication and authorization
- [x] Session management
- [x] Poll and quiz management
- [x] Kafka integration
- [x] Asynchronous response processing
- [x] WebSocket integration
- [x] Poll results
- [x] Leaderboard
- [x] Analytics
- [x] CSV export
- [x] React frontend
- [x] Docker Compose integration
- [x] 250 concurrent submission benchmark
- [ ] Achieve submission latency target
- [ ] Refresh token authentication
- [ ] Automatic WebSocket credential renewal
- [ ] Final documentation review
- [ ] Mentor acceptance

### Part 2

- [ ] Obtain assigned repository access
- [ ] Understand existing application architecture
- [ ] Identify key application workflows
- [ ] Record existing API requests
- [ ] Identify redundant API requests
- [ ] Identify duplicate API requests
- [ ] Identify unnecessary data fetching
- [ ] Measure baseline API performance
- [ ] Implement justified optimizations
- [ ] Perform regression verification
- [ ] Compare before-and-after metrics
- [ ] Prepare API optimization report
- [ ] Submit changes for mentor review

---

## 28. Author

**Aniket Gosavi**

Full-Stack Engineer Intern
Tekdi Technologies

GitHub:

https://github.com/mraniket404

Repository:

https://github.com/mraniket404/real-time-live-polling-platform

---

## Project Disclaimer

This repository is developed as an individual internship
assignment for learning, technical evaluation and
demonstration purposes.

The current implementation is not represented as a
fully production-ready system.

Performance results, known limitations and incomplete
verification are documented transparently.
