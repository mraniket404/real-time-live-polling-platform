# System Architecture & Technical Design

## Real-Time Live Polling & Feedback Platform

**Author:** Aniket Gosavi
**Project Type:** Individual Internship Project
**Version:** 1.2
**Status:** In development; backend realtime foundation implemented
**Created:** December 7, 2026
**Last updated:** December 12, 2026

---

## Current implementation snapshot — 12 December 2026

| Area | Status as of 12 December 2026 |
|---|---|
| Backend foundation, PostgreSQL, authentication | Implemented |
| Session and poll management | Implemented |
| Kafka submission processing, scoring and lifecycle events | Implemented; API integration 22/22 passed |
| Recovery, retry and DLQ | Infrastructure implemented; retained verification incomplete |
| WebSocket authentication, room authorization and notifications | Implemented; 32/32 WebSocket script tests passed |
| Frontend, analytics, leaderboard data and CSV | Pending |
| Full Docker application deployment and 200+ participant load test | Pending |
| Part 2 production API optimization | Awaiting Part 1 review and access |

The original design and historical implementation sections below are retained for traceability. For current Kafka behavior, including deviations from the proposed retry policy, see [Kafka integration design](kafka-integration-design.md). Earlier planned statements are not current status claims. Sections 34 and 35 describe the current Kafka and WebSocket implementation and supersede conflicting historical design statements. See [Realtime WebSocket Design](realtime-websocket-design.md) for detailed contracts.

---

## 1. Introduction

The Real-Time Live Polling & Feedback Platform enables hosts to create interactive sessions, conduct polls and quizzes, collect participant responses, and view real-time results and analytics.

The system is designed using a service-oriented, event-driven architecture to support concurrent submissions, reliable asynchronous processing, and real-time communication.

## 2. Project Objectives

- Support live polling and quiz sessions.
- Handle at least 200 concurrent participants as a load-testing target.
- Prevent duplicate participant responses.
- Process participant responses asynchronously using Apache Kafka.
- Provide real-time results and quiz leaderboards.
- Support session analytics and CSV exports.
- Maintain secure authentication and role-based authorization.
- Provide a reproducible Docker Compose development environment.

## 3. Scope

### In Scope

- User registration and authentication.
- Admin, Host, and Participant roles.
- Session and poll management.
- Session joining using unique join codes.
- Single-choice, multi-choice, rating, and short-text polls.
- Quiz scoring and leaderboards.
- Kafka-based response processing.
- Real-time communication.
- Analytics and CSV export.
- Automated testing and performance testing.
- Technical documentation.

### Out of Scope for Part 1

- Production application API optimization, which belongs to Part 2.
- Multi-region deployment.
- Kubernetes orchestration.
- Production-grade Kafka clustering.
- Advanced distributed caching unless justified by performance measurements.

## 4. Functional and Non-Functional Requirements

Detailed functional and non-functional requirements are maintained in:

- `docs/requirements.md`
- `docs/user-stories.md`

The architecture prioritizes reliability, security, maintainability, performance, scalability, and data consistency.

## 5. Architecture Style

The application follows a service-oriented architecture with independently runnable NestJS services.

Event-driven communication is used for asynchronous participant response processing.

REST APIs are used for synchronous operations, while WebSocket connections provide real-time client updates.

## 6. High-Level System Architecture

```mermaid
flowchart TD
    F[React TypeScript Frontend]
    A[Auth Service - 3001]
    S[Session Service - 3002]
    R[Response Service - 3003]
    K[Apache Kafka]
    W[Socket.IO Gateway]

    subgraph DB[PostgreSQL Database]
        AD[Auth Schema]
        SD[Session Schema]
        RD[Response Schema]
    end

    F -->|REST API| A
    F -->|REST API| S
    F -->|REST API| R

    A --> AD
    S --> SD
    R --> RD

    S -->|Publish Events| K
    K -->|Consume Events| R
    R -->|Processing Outcomes| K
    K -->|Status Events| S

    R --> W
    W <-->|WebSocket| F
```

## 7. Technology Stack

| Technology | Purpose | Justification |
|---|---|---|
| React.js | Frontend | Component-based user interface |
| TypeScript | Programming language | Static typing and maintainability |
| NestJS | Backend framework | Modular architecture and dependency injection |
| PostgreSQL | Relational database | Transactions, constraints, and relational integrity |
| TypeORM | Database access | Entity management and migrations |
| Apache Kafka | Event streaming | Asynchronous and decoupled processing |
| KafkaJS | Kafka client | Producer and consumer integration |
| Socket.IO | Real-time communication | Rooms, subscriptions, and reconnection |
| JWT | Authentication | Distributed token verification |
| RS256 | JWT signing | Separation of signing and verification authority |
| bcrypt | Password hashing | Secure password storage |
| Docker Compose | Local orchestration | Reproducible multi-service environment |
| Swagger/OpenAPI | API documentation | Documented API contracts |
| Jest | Automated testing | Unit and integration testing |
| Supertest | API testing | HTTP endpoint verification |
| k6 | Performance testing | Concurrent request and latency measurement |

Redis is not included initially. Its introduction must be justified by measured performance or horizontal scaling requirements.

## 8. Service Responsibilities

### 8.1 Auth Service

Directory: `services/auth-service`

Port: `3001`

Responsibilities:

- User registration.
- User authentication.
- Password hashing.
- JWT generation.
- User identity management.
- Role management.
- Authentication-related validation.

### 8.2 Session Service

Directory: `services/session-service`

Port: `3002`

Responsibilities:

- Session creation and management.
- Poll and quiz management.
- Session join-code validation.
- Participant membership management.
- Poll lifecycle management.
- Submission validation.
- Duplicate submission reservation.
- Kafka event publishing.
- Submission status tracking.

### 8.3 Response Service

Directory: `services/response-service`

Port: `3003`

Responsibilities:

- Kafka event consumption.
- Idempotent response processing.
- Response persistence.
- Quiz score calculation.
- Poll result aggregation.
- Leaderboard generation.
- Session analytics.
- CSV export.
- Real-time WebSocket communication.

## 9. Service Communication

| Operation | Communication Method |
|---|---|
| Authentication | REST API |
| Session management | REST API |
| Poll management | REST API |
| Participant joining | REST API |
| Response submission | REST API and Kafka |
| Response processing | Kafka Consumer |
| Session lifecycle updates | Kafka and WebSocket |
| Live results | WebSocket |
| Live leaderboard | WebSocket |
| Analytics | REST API |
| CSV export | REST API |

An API Gateway is not included in the initial implementation to reduce unnecessary infrastructure complexity.

## 10. Authentication and Authorization

The Auth Service issues JWT access tokens after successful authentication.

The implemented signing algorithm is RS256.

The Auth Service retains the private signing key. Other services verify tokens using the corresponding public key.

Each protected service validates:

- Token signature.
- Token expiration.
- Token issuer and audience.
- User role.
- Resource ownership.
- Session membership where applicable.

Supported roles:

- ADMIN
- HOST
- PARTICIPANT

Administrative permissions and role-assignment rules require confirmation. Public registration must not permit unrestricted administrator creation.

Passwords are stored as secure hashes and must never be returned in API responses.

## 11. Database Architecture

The development database name is `live_polling_db`.

A single PostgreSQL database with service-owned schemas is selected to balance infrastructure simplicity and service ownership.

### Auth Schema

- `users`

### Session Schema

- `sessions`
- `polls`
- `options`
- `session_participants`
- `submission_requests`
- `outbox_events`

### Response Schema

- `responses`
- `response_options`

Each service owns its corresponding schema and uses restricted database permissions.

Cross-schema access and foreign-key dependencies must be explicitly documented.

### 11.1 Conceptual Entity Relationships

```mermaid
erDiagram
    USERS ||--o{ SESSIONS : hosts
    USERS ||--o{ SESSION_PARTICIPANTS : joins
    SESSIONS ||--o{ SESSION_PARTICIPANTS : contains
    SESSIONS ||--o{ POLLS : contains
    POLLS ||--o{ OPTIONS : provides
    POLLS ||--o{ SUBMISSION_REQUESTS : receives
    USERS ||--o{ SUBMISSION_REQUESTS : submits
    SUBMISSION_REQUESTS ||--|| OUTBOX_EVENTS : logically_generates
    POLLS ||--o{ RESPONSES : receives
    USERS ||--o{ RESPONSES : submits
    RESPONSES ||--o{ RESPONSE_OPTIONS : contains
    OPTIONS ||--o{ RESPONSE_OPTIONS : selected
```

This diagram represents conceptual relationships rather than a finalized physical database schema.

### 11.2 Database Constraints

The following constraints are proposed:

- Unique user email.
- Unique session join code.
- Unique session membership per user.
- Unique submission reservation per poll and participant.
- Unique response per poll and participant.
- Unique processed event identifier.
- Valid foreign-key relationships.
- Appropriate NOT NULL and CHECK constraints.

### 11.3 Indexing Strategy

Initial index candidates include:

- User email.
- Session join code.
- Session host identifier.
- Session status and schedule.
- Poll session identifier.
- Response poll identifier.
- Response participant identifier.
- Pending outbox events.

Unique constraints already create supporting unique indexes in PostgreSQL. Redundant indexes will be avoided.

Final indexes will be selected using actual query patterns and execution-plan analysis.

## 12. Kafka Architecture

The Session Service acts as the primary event producer.

The Response Service consumes response submission events and performs asynchronous processing.

### 12.1 Proposed Topics

| Topic | Purpose |
|---|---|
| `poll.response.submitted.v1` | Validated submission events |
| `poll.response.retry.v1` | Retryable processing failures |
| `poll.response.dlq.v1` | Permanently failed events |
| `session.lifecycle.v1` | Session and poll lifecycle events |
| `poll.response.status.v1` | Submission processing outcomes |

### 12.2 Partition Strategy

The proposed response partition key is:

`pollId:participantId`

This key distributes participant submissions while maintaining partition-level ordering for the same participant and poll under a stable partition configuration.

Global ordering across all partitions is not guaranteed.

Lifecycle events use the session identifier as their proposed partition key.

### 12.3 Consumer Groups

- `response-processing-group`
- `session-lifecycle-group`
- `submission-status-group`

Consumer groups will be configured according to service responsibilities.

### 12.4 Initial Kafka Configuration

- Mode: KRaft.
- Local brokers: 1.
- Initial partitions: 3 per topic.
- Local replication factor: 1.
- Producer acknowledgements: all.
- Idempotent producer: enabled.
- Offset management: controlled commits.
- Delivery semantics: at-least-once.

The local configuration does not provide production-grade high availability.

### 12.5 Event Contract

Each submission event contains:

- Unique event identifier.
- Event type.
- Event version.
- Submission identifier.
- Session identifier.
- Poll identifier.
- Participant identifier.
- Poll type.
- Validated answer payload.
- Server-generated submission timestamp.

Event contracts must be validated and versioned.

## 13. Submission Processing Workflow

```mermaid
sequenceDiagram
    participant P as Participant
    participant S as Session Service
    participant D as PostgreSQL
    participant K as Kafka
    participant R as Response Service
    participant W as WebSocket Gateway

    P->>S: Submit response
    S->>S: Validate authentication and answer
    S->>D: Validate poll and reserve submission atomically
    S->>D: Persist pending outbox event in same transaction
    D-->>S: Transaction committed
    S-->>P: 202 Accepted
    S->>K: Publish pending event
    K-->>S: Broker acknowledgement
    K->>R: Deliver submission event
    R->>D: Persist response in transaction
    D-->>R: Transaction committed
    R->>K: Publish processing status
    R->>W: Broadcast change notifications
    W-->>P: Submission status and result invalidation
    R->>K: Commit consumer offset
```

The Transactional Outbox Pattern is implemented as a reliability mechanism; mentor approval against the brief remains pending.

The submission API does not write directly to final response or result tables. However, the outbox temporarily stores the validated event payload.

This approach requires mentor confirmation because the project brief specifies Kafka-based submission ingestion.

If the outbox is not approved, an alternative Kafka-first submission design will be documented and evaluated.

## 14. Idempotency and Concurrency

Duplicate prevention is implemented at multiple levels:

1. Frontend repeated-click protection.
2. Atomic submission reservation.
3. Unique database constraints.
4. Idempotent Kafka consumer processing.

The final responses table enforces uniqueness on:

- `event_id`
- `(poll_id, participant_id)`

The consumer commits its database transaction before committing the corresponding Kafka offset.

Repeated Kafka deliveries must not create additional responses or increment scores multiple times.

The system provides at-least-once event delivery with effectively-once business effects through idempotent database operations.

### Poll Closing Consistency

Submission acceptance and poll closing must use compatible database locking and transaction boundaries.

Responses accepted before poll closure remain eligible for asynchronous processing after the poll closes.

New submissions received after closure are rejected.

## 15. Retry and Dead Letter Queue

Transient event-processing failures use bounded retries with exponential backoff.

Proposed retry delays:

- Retry 1: 1 second.
- Retry 2: 2 seconds.
- Retry 3: 4 seconds.

Events that cannot be processed after the configured attempts are routed to the Dead Letter Queue.

Invalid event contracts may be routed directly to the Dead Letter Queue.

Retry and DLQ publishing must be acknowledged before committing the original failed event offset.

System-wide database outages should pause or defer processing rather than unnecessarily exhaust retries for every pending event.

Retry scheduling, failure classification, and recovery procedures will be finalized during implementation.

## 16. Real-Time Communication

The Response Service hosts an implemented NestJS WebSocket Gateway using Socket.IO.

The frontend uses WebSocket transport without continuous HTTP polling loops.

### 16.1 Room Structure

- `session:{sessionId}` — Authorized session members.
- `host:{sessionId}` — Host-specific information.
- `user:{userId}` — Individual submission status.

Room subscriptions require authentication and authorization.

### 16.2 Client Events

- `session:join`
- `session:leave`

### 16.3 Server Events

- `session:updated`
- `poll:opened`
- `poll:closed`
- `results:updated`
- `leaderboard:updated`
- `submission:processed`
- `submission:failed`
- `session:ended`
- `auth:expired`

Result change notifications are broadcast after successful database persistence and status publication. Full aggregate payloads are pending.

Result visibility must respect session membership and quiz-answer confidentiality.

### 16.4 Reconnection Strategy

After reconnecting, the client:

1. Revalidates authentication.
2. Rejoins authorized rooms.
3. Retrieves the latest authoritative session state.
4. Retrieves current results and submission status.
5. Resumes real-time updates.

Versioning and snapshot reconciliation prevent stale updates from overwriting newer state.

### 16.5 Broadcast Optimization

Result broadcasts may be coalesced within an initial 250–500 millisecond window.

The final interval will be selected using measured latency and throughput.

Critical lifecycle and submission status events should not be unnecessarily delayed.

## 17. Backend Module Organization

Each NestJS service follows a modular structure.

```text
src/
├── common/
│   ├── decorators/
│   ├── filters/
│   ├── guards/
│   ├── interceptors/
│   └── pipes/
├── config/
├── modules/
├── database/
├── app.module.ts
└── main.ts
```

Feature modules contain controllers, services, DTOs, entities, and tests as appropriate.

Controllers handle HTTP request and response concerns.

Services contain business logic.

DTOs validate external input.

Database entities represent persistent data.

Kafka handlers and WebSocket gateways delegate business logic to services.

## 18. REST API Design

All business APIs use the `/api/v1` prefix.

### Auth Service

| Method | Endpoint |
|---|---|
| POST | `/api/v1/auth/register` |
| POST | `/api/v1/auth/login` |
| GET | `/api/v1/auth/me` |

### Session Service

| Method | Endpoint |
|---|---|
| POST | `/api/v1/sessions` |
| GET | `/api/v1/sessions` |
| GET | `/api/v1/sessions/:id` |
| PATCH | `/api/v1/sessions/:id` |
| DELETE | `/api/v1/sessions/:id` |
| POST | `/api/v1/sessions/:id/start` |
| POST | `/api/v1/sessions/:id/end` |
| GET | `/api/v1/sessions/:id/state` |
| POST | `/api/v1/sessions/join` |
| POST | `/api/v1/sessions/:id/polls` |
| GET | `/api/v1/sessions/:id/polls` |
| GET | `/api/v1/polls/:id` |
| PATCH | `/api/v1/polls/:id` |
| DELETE | `/api/v1/polls/:id` |
| POST | `/api/v1/polls/:id/open` |
| POST | `/api/v1/polls/:id/close` |
| POST | `/api/v1/polls/:id/responses` |
| GET | `/api/v1/submissions/:id/status` |

### Response Service

| Method | Endpoint |
|---|---|
| GET | `/api/v1/polls/:id/results` |
| GET | `/api/v1/polls/:id/analytics` |
| GET | `/api/v1/sessions/:id/analytics` |
| GET | `/api/v1/sessions/:id/leaderboard` |
| GET | `/api/v1/sessions/:id/export` |

These endpoints represent the initial API inventory. Session start/end operations, administrative operations, request contracts, pagination, and authorization details will be finalized before implementation.

## 19. Error Handling

A global NestJS exception filter provides consistent error responses.

Example:

```json
{
  "statusCode": 409,
  "errorCode": "DUPLICATE_SUBMISSION",
  "message": "You have already submitted a response for this poll.",
  "timestamp": "2026-12-07T18:30:00.000Z",
  "path": "/api/v1/polls/123/responses",
  "requestId": "request-uuid"
}
```

Internal stack traces, credentials, and sensitive information must not be exposed.

Appropriate HTTP status codes are used for validation failures, authentication failures, authorization failures, conflicts, rate limits, and unavailable dependencies.

## 20. Frontend Architecture

The frontend is planned using React and TypeScript.

Proposed directory structure:

```text
frontend/src/
├── api/
├── components/
├── features/
├── hooks/
├── layouts/
├── pages/
├── routes/
├── services/
├── types/
├── utils/
├── App.tsx
└── main.tsx
```

Required screens include:

- Registration and login.
- Host dashboard.
- Session builder.
- Poll and quiz builder.
- Live host session.
- Participant join screen.
- Participant polling screen.
- Live results.
- Leaderboard.
- Analytics dashboard.

The frontend maintains typed API contracts, reusable components, protected routes, accessible controls, responsive layouts, and loading, empty, and error states.

Server data and local UI state are managed separately.

Optimistic updates must not incorrectly represent queued submissions as successfully processed responses.

## 21. Analytics and Aggregation

The planned analytics layer will support:

- Total responses per poll.
- Option-wise vote distribution.
- Participation rate.
- Response-time statistics.
- Quiz scores.
- Leaderboard rankings.
- Session-level analytics.
- Filtered CSV exports.

Initial analytics use PostgreSQL aggregation queries.

Multi-choice percentages must clearly define their denominator because multiple options can be selected by one participant.

Participation rates must use a documented eligible-participant definition.

Caching and pre-aggregation are introduced only when supported by query analysis and performance measurements.

## 22. Security

Security measures include:

- Secure password hashing.
- JWT authentication.
- Role-based authorization.
- Resource ownership validation.
- Session membership validation.
- DTO input validation.
- Parameterized database queries.
- Restricted database credentials.
- API rate limiting.
- Configured CORS policies.
- Environment-based secret management.
- WebSocket room authorization.
- Sensitive log-data redaction.
- HTTPS and secure WebSocket transport in deployed environments.

Authentication and WebSocket security scenarios have been tested; comprehensive security verification remains pending.

## 23. Failure Handling and Recovery

| Failure | Proposed Recovery |
|---|---|
| Kafka unavailable | Retain pending outbox events and retry, subject to design approval |
| Consumer unavailable | Resume retained events after restart |
| PostgreSQL unavailable | Controlled failure, pause, and recovery |
| Duplicate Kafka event | Idempotent database processing |
| Concurrent submission | Atomic reservation and unique constraints |
| WebSocket disconnection | Reconnect and retrieve authoritative state |
| Invalid event | Dead Letter Queue |
| Service crash | Container restart and durable-state recovery |

Processing status events are published to Kafka and consumed by the Session Service. Status recovery is available through REST. Full outage verification and frontend recovery remain pending.

## 24. Health Checks and Observability

Each service exposes:

- `GET /health/live`
- `GET /health/ready`

Structured logs include service names, request identifiers, event identifiers, and processing durations where appropriate.

Important metrics:

- API throughput.
- API error rate.
- p50, p95, and p99 latency.
- Kafka consumer lag.
- Pending outbox events.
- Retry and DLQ counts.
- Response processing latency.
- Active WebSocket connections.
- Submission-to-result latency.

## 25. Testing Strategy

The project includes:

- Unit tests.
- API integration tests.
- End-to-end tests.
- Duplicate Kafka event tests.
- Concurrent submission tests.
- Poll closing race-condition tests.
- Authentication and authorization tests.
- Consumer restart tests.
- Kafka and database failure tests.
- WebSocket reconnection tests.
- Load tests with at least 200 concurrent participants.

Test evidence and known issues will be maintained in `docs/testing-performance-report.md`.

## 26. Performance Evaluation

The proposed performance testing tool is k6.

Performance evaluation will measure:

- Request throughput.
- API latency.
- p95 response time.
- Error rate.
- Kafka consumer lag.
- End-to-end processing latency.
- Final response count and duplicate prevention.

**Current status:** Performance tests have not been executed.

No measured throughput, latency, or reliability claims are made at this stage.

## 27. Deployment Architecture

The complete application will run using Docker Compose.

| Component | Proposed Port |
|---|---:|
| React Frontend | 5173 |
| Auth Service | 3001 |
| Session Service | 3002 |
| Response Service | 3003 |
| PostgreSQL | 5432 |
| Kafka | 9092 |

PostgreSQL and Kafka use persistent volumes.

Services use environment variables for configuration.

The repository provides `.env.example` without actual secrets.

Proposed startup command after implementation:

```bash
docker compose up --build
```

Detailed startup, migration, seed, and verification instructions will be added to `README.md`.

## 28. Repository Structure

```text
real-time-live-polling-platform/
├── services/
│   ├── auth-service/
│   ├── session-service/
│   └── response-service/
├── frontend/
├── docs/
│   ├── requirements.md
│   ├── user-stories.md
│   ├── architecture.md
│   ├── ai-utilization-report.md
│   └── testing-performance-report.md
├── load-tests/
├── postman/
├── compose.yaml
├── .env.example
├── .gitignore
├── AI_LOG.md
└── README.md
```

This is the planned final repository structure.

## 29. Architectural Trade-offs

| Decision | Benefit | Trade-off |
|---|---|---|
| Three independent services | Clear responsibilities | Distributed-system complexity |
| Single PostgreSQL instance | Simpler local infrastructure | Shared infrastructure dependency |
| Kafka | Decoupled processing | Eventual consistency |
| Transactional outbox | Durable submission acceptance | Additional storage and publishing logic |
| Composite partition key | Improved workload distribution | No global poll ordering |
| Socket.IO | Rooms and reconnection | Connection-management overhead |
| Database aggregation | Simpler initial implementation | Potential query cost at scale |
| No initial Redis | Reduced infrastructure complexity | Limited multi-instance coordination |
| No initial API Gateway | Simpler implementation | Multiple frontend service endpoints |

## 30. Limitations and Open Decisions

- Transactional Outbox Pattern requires confirmation against the project brief.
- Administrative permissions require clarification.
- Final physical database schema and migration strategy remain pending.
- API request and response contracts require detailed design.
- Poll deletion and modification policies require finalization.
- Reliable submission-status propagation requires implementation.
- Retry and rate-limit values require validation.
- Production-grade high availability is not included initially.
- Performance and security characteristics have not yet been verified.
- The architecture must be updated to reflect actual implementation decisions.

## 31. Future Enhancements

- Multi-broker Kafka deployment.
- Horizontal service scaling.
- Redis-backed WebSocket coordination.
- API Gateway.
- Advanced monitoring and distributed tracing.
- Automated CI/CD pipelines.
- Database replication and backup automation.
- Evidence-based caching and pre-aggregation.

## 32. Conclusion

The proposed architecture provides a foundation for a reliable, maintainable, event-driven live polling platform.

The design separates authentication, session management, and response processing while using PostgreSQL for relational integrity, Kafka for asynchronous communication, and Socket.IO for real-time updates.

All proposed design decisions will be reviewed, implemented, tested, and updated using actual project evidence.



---

# 33. Database Foundation Implementation Update (Historical)

**Phase:** Part 1 – Database Foundation
**Status:** Implementation in progress; final verification pending

## 33.1 Updated System Architecture

The database foundation extends the three independently runnable NestJS services with PostgreSQL persistence using TypeORM.

```mermaid
flowchart TD
    FE[React Frontend - Planned]

    AUTH[Auth Service - Port 3001]
    SESSION[Session Service - Port 3002]
    RESPONSE[Response Service - Port 3003]

    KAFKA[Apache Kafka - Planned]
    WS[WebSocket Gateway - Planned]

    FE --> AUTH
    FE --> SESSION
    FE --> RESPONSE

    SESSION -.-> KAFKA
    KAFKA -.-> RESPONSE
    RESPONSE -.-> WS
    WS -.-> FE

    subgraph PG[PostgreSQL 17]
        AS[Auth Schema]
        SS[Session Schema]
        RS[Response Schema]
    end

    AUTH --> AS
    SESSION --> SS
    RESPONSE --> RS
```

The database connectivity layer has been introduced across all three services. Authentication, polling business logic, Kafka processing, frontend integration, and WebSocket communication remain subsequent implementation milestones.

## 33.2 Service Infrastructure

| Component | Technology | Port | Status |
|---|---|---|---|
| Auth Service | NestJS and TypeORM | 3001 | Foundation implemented |
| Session Service | NestJS and TypeORM | 3002 | Foundation implemented |
| Response Service | NestJS and TypeORM | 3003 | Foundation implemented |
| Development Database | PostgreSQL 17 | 5432 | Connectivity verified |
| Test Database | PostgreSQL 17 | 5433 | Verification pending |
| Frontend | React and TypeScript | 5173 | Planned |
| Event Broker | Apache Kafka | 9092 | Planned |
| Real-Time Gateway | Socket.IO | 3003 | Planned |

## 33.3 Database Deployment Architecture

PostgreSQL runs inside a Docker container using the PostgreSQL 17 image.

Development container configuration:

- Container name: `live-polling-postgres`
- Database name: `live_polling_db`
- Host binding: `127.0.0.1:5432`
- Persistent storage: Docker named volume
- Health monitoring: `pg_isready`
- Restart policy: `unless-stopped`
- Network: `polling-network`

The localhost port binding prevents direct exposure of PostgreSQL to external network interfaces.

The NestJS services currently run as local Node.js processes. Complete application containerization will be implemented during the deployment milestone.

## 33.4 Database Ownership and Service Boundaries

The current design uses one physical PostgreSQL database with three service-owned schemas.

```mermaid
flowchart LR
    A[Auth Service] --> AU[auth_user]
    S[Session Service] --> SU[session_service_user]
    R[Response Service] --> RU[response_user]

    subgraph DB[live_polling_db]
        AS[auth schema]
        SS[session schema]
        RS[response schema]
    end

    AU --> AS
    SU --> SS
    RU --> RS

    SU -. Limited references .-> AS
    RU -. Limited references .-> AS
    RU -. Restricted access .-> SS
```

Each service connects using its own database role.

Cross-schema permissions are explicitly granted where required for referential integrity or limited data access.

The session and response services must not have access to user password hashes.

This approach provides logical separation rather than complete physical database independence.

## 33.5 Implemented Database Entities

| Service | Entity | Database table |
|---|---|---|
| Auth | User | auth.users |
| Session | Session | session.sessions |
| Session | Poll | session.polls |
| Session | Option | session.options |
| Session | SessionParticipant | session.session_participants |
| Response | Response | response.responses |
| Response | ResponseOption | response.response_options |

Detailed column definitions, relationships, constraints, and indexing decisions are documented in `docs/database-design.md`.

Submission request tracking and transactional outbox entities are not part of the current seven-table foundation. Their implementation remains subject to architecture review.

## 33.6 TypeORM Configuration

Each service contains an independent database configuration module.

```text
src/
├── config/
│   └── database.config.ts
├── database/
│   ├── data-source.ts
│   ├── migrations/
│   └── seeds/
└── app.module.ts
```

The database configuration is loaded through NestJS ConfigService.

Required environment variables:

| Variable | Purpose |
|---|---|
| DB_HOST | PostgreSQL hostname |
| DB_PORT | PostgreSQL port |
| DB_NAME | Database name |
| DB_USERNAME | Service database role |
| DB_PASSWORD | Service database password |
| DB_SCHEMA | Service-owned schema |

The TypeORM configuration uses:

- PostgreSQL database driver.
- Automatic entity registration through feature modules.
- Disabled automatic schema synchronization.
- Environment-based credentials.
- Connection retry configuration.
- Disabled default query logging.

Schema modifications are managed through migrations rather than automatic synchronization.

## 33.7 Database Initialization and Migrations

The database initialization design uses:

```text
database/init/01-initialize-database.sh
```

The initialization script is responsible for creating service roles, schemas, and initial schema permissions.

PostgreSQL initialization scripts execute when a new database volume is initialized. They do not automatically re-execute against an existing populated volume.

TypeORM migrations then create the business tables, constraints, indexes, and additional permissions.

Migration dependency order:

```mermaid
flowchart TD
    A[PostgreSQL Initialization]
    B[Auth Migrations]
    C[Session Migrations]
    D[Response Migrations]
    E[Development Seed Data]

    A --> B
    B --> C
    C --> D
    D --> E
```

Migration rollback must follow the reverse dependency order.

| Service | Expected migrations |
|---|---:|
| Auth Service | 2 |
| Session Service | 3 |
| Response Service | 2 |
| Total | 7 |

The three initial schema migrations were executed during development. The complete migration inventory and clean-environment reproducibility require final verification.

## 33.8 Database Integrity and Concurrency

The database design includes the following expected integrity mechanisms:

| Mechanism | Expected count |
|---|---:|
| Primary Keys | 7 |
| Foreign Keys | 9 |
| Unique Constraints | 5 |
| Check Constraints | 7 |
| Business Indexes | 18 |

Duplicate response persistence is prevented through the composite unique constraint on poll_id and participant_id.

Duplicate event persistence is prevented through a unique event_id constraint.

The future Kafka consumer will use transactional insertion and conflict handling to support idempotent processing.

```mermaid
flowchart TD
    A[Kafka Response Event]
    B[Begin Database Transaction]
    C[Attempt Response Insert]
    D{New Response?}
    E[Persist Selected Options and Score]
    F[Validate Conflict and Duplicate Identity]
    G[Commit Transaction]
    H[Commit Kafka Offset]
    I[Handle Processing Failure]

    A --> B
    B --> C
    C --> D
    D -->|Yes| E
    D -->|No| F
    E --> G
    F -->|Valid Duplicate| G
    F -->|Unexpected Conflict| I
    G --> H
```

This diagram represents the proposed consumer implementation, not an already implemented Kafka workflow.

## 33.9 Database Health Monitoring

Each service exposes two health endpoints.

| Endpoint | Responsibility |
|---|---|
| GET /health/live | Application liveness |
| GET /health/ready | Database-dependent readiness |

The readiness endpoint uses NestJS Terminus and the TypeORM database health indicator.

Development observations:

- All three services successfully connected to PostgreSQL.
- Readiness reported a healthy database connection.
- Stopping PostgreSQL caused readiness endpoints to return HTTP 503.
- Application liveness remained available.
- Readiness returned to a healthy state after PostgreSQL restarted.

These observations demonstrate basic dependency health monitoring. Automated outage testing and recovery-time measurements remain pending.

## 33.10 Development and Test Isolation

The testing design uses a separate PostgreSQL container and database.

| Environment | Database | Port |
|---|---|---:|
| Development | live_polling_db | 5432 |
| Testing | live_polling_test_db | 5433 |

Automated database tests must execute against the isolated test environment.

E2E tests include database configuration guards to reduce the risk of connecting to the development database accidentally.

The proposed testing workflow includes:

- Database constraint verification.
- Schema permission verification.
- Transaction rollback tests.
- Seed integrity verification.
- Concurrent duplicate insertion tests.
- Query execution plan analysis.
- NestJS and TypeORM integration tests.

## 33.11 Database Seed Architecture

Seed scripts are organized by service ownership.

```mermaid
flowchart LR
    A[Auth Seed]
    B[Session Seed]
    C[Response Seed]

    A --> B
    B --> C
```

The expected development dataset contains 112 records across seven business tables.

Fixed identifiers are used to support repeatable fixture creation and relationship consistency.

Seed responses are synthetic fixtures inserted directly into the database. They are not evidence of Kafka processing or production traffic.

Seed execution, idempotency, and integrity must be verified before reporting successful results.

## 33.12 Query Performance Strategy

The initial performance strategy uses PostgreSQL indexes and relational aggregation queries.

Query execution plans are evaluated using:

```sql
EXPLAIN (ANALYZE, BUFFERS)
```

The analysis considers:

- Estimated and actual row counts.
- Sequential and index scans.
- Query planning time.
- Query execution time.
- Buffer usage.
- Aggregation and sorting operations.

The initial dataset is too small to establish production-scale query performance.

Redis caching, additional indexes, and pre-aggregated analytics tables will only be introduced when justified by realistic measurements.

## 33.13 Security Considerations

The database foundation incorporates the following security design decisions:

- Separate database credentials per service.
- Restricted schema access.
- Limited cross-schema permissions.
- Environment-based configuration.
- Localhost-bound database ports.
- Password hashing for seed users.
- Git exclusion of local credentials.
- Disabled automatic schema synchronization.

Current database roles also own their service schemas. Separating migration credentials from runtime credentials is a future production security improvement.

## 33.14 Architecture Decision Record

| Decision | Selected approach | Justification |
|---|---|---|
| Database | PostgreSQL | Relational integrity and transactional consistency |
| Database access | TypeORM | NestJS integration and typed entity mapping |
| Service isolation | Separate schemas | Explicit ownership with reduced development complexity |
| Identifiers | UUID | Independent identifier generation |
| Schema management | Migrations | Reproducible and version-controlled changes |
| Duplicate prevention | Unique constraints | Database-level concurrency protection |
| Testing isolation | Separate database container | Protect development records |
| Initial analytics | SQL aggregation | Avoid premature infrastructure complexity |
| Caching | Deferred | Require performance evidence before introduction |

## 33.15 Current Architecture Limitations

- All service schemas share a single PostgreSQL instance.
- Physical database high availability is not implemented.
- Runtime and migration database roles are not separated.
- Cross-schema analytics access requires further design.
- Application-level business validation is not yet implemented.
- Authentication and authorization remain pending.
- Kafka integration and asynchronous response processing remain pending.
- Real-time communication and frontend implementation remain pending.
- Complete migration, seed, and database test verification remains pending.
- Performance under 200 or more concurrent participants has not been measured.

## 33.16 Next Implementation Milestone

The next implementation milestone is Authentication and Role-Based Access Control.

Planned responsibilities:

- User registration.
- User login.
- Secure password hashing.
- JWT access token generation.
- JWT verification.
- Authentication guards.
- Role-based authorization guards.
- Protected user profile endpoint.
- Authentication API documentation.
- Authentication unit and integration tests.

The authentication implementation will build on the existing Auth Service and PostgreSQL users entity.

## Authentication and Authorization — Implementation Update (Historical)

**Implementation Phase:** Day 4
**Status:** Implemented — Final Regression Verification Pending

### Authentication Service Overview

The Authentication Service provides centralized identity management, user registration, login, JWT issuance, authenticated profile retrieval, and reusable role-based authorization mechanisms.

The service operates independently on port 3001.

### Updated System Architecture

```mermaid
flowchart TD
    F[React Frontend]

    F -->|Registration and Login| A[Auth Service - 3001]
    F -->|Bearer JWT| S[Session Service - 3002]
    F -->|Bearer JWT| R[Response Service - 3003]

    A -->|Sign JWT| PK[Private RSA Key]
    PUB[Public RSA Key] --> S
    PUB --> R

    A --> AS[(Auth Schema)]
    S --> SS[(Session Schema)]
    R --> RS[(Response Schema)]

    S -->|Publish Events| K[Apache Kafka]
    K -->|Consume Events| R
    R -->|Real-Time Updates| F
```

The diagram represents the target integrated architecture. Authentication functionality has been implemented in the Auth Service. Cross-service JWT verification, Kafka processing, frontend integration, and real-time communication remain subsequent implementation tasks.

### Authentication Architecture Decisions

| Decision | Selected Approach | Justification |
|---|---|---|
| Authentication | JWT | Supports stateless authentication |
| Signing algorithm | RS256 | Separates signing and verification capabilities |
| Password hashing | bcrypt | Adaptive password hashing with random salts |
| bcrypt cost factor | 12 | Initial security configuration |
| Access token lifetime | 900 seconds | Limits token exposure duration |
| Authorization | RBAC | Explicit role-based permissions |
| Database access | Dedicated auth_user role | Least-privilege database access |
| Rate limiting | Named in-memory throttlers | Independent endpoint limits |
| Input validation | Global ValidationPipe | Consistent request validation |
| API documentation | Swagger/OpenAPI | Explicit API contracts |
| Static analysis | Oxlint | Uses the existing project tooling |

### Implemented Authentication Endpoints

| Method | Endpoint | Access |
|---|---|---|
| POST | /api/v1/auth/register | Public |
| POST | /api/v1/auth/login | Public |
| GET | /api/v1/auth/me | Authenticated |
| GET | /health/live | Public |
| GET | /health/ready | Public |

### Cross-Service Authentication Contract

The Auth Service issues JWT access tokens containing the following claims:

- sub: User UUID.
- role: ADMIN, HOST, or PARTICIPANT.
- iss: live-polling-auth.
- aud: live-polling-platform.
- iat: Token issuance timestamp.
- exp: Token expiration timestamp.

The Session Service and Response Service will validate these tokens using the public RSA key.

The private signing key must remain restricted to the Auth Service.

Each receiving service must verify the token signature, signing algorithm, expiration, issuer, audience, user identity, and supported role.

### Authentication Request Lifecycle

```mermaid
sequenceDiagram
    participant C as Client
    participant A as Auth Service
    participant D as PostgreSQL
    participant S as Session Service

    C->>A: Login credentials
    A->>D: Retrieve user
    D-->>A: User and password hash
    A->>A: Verify password
    A->>A: Sign JWT using private key
    A-->>C: Access token
    C->>S: Protected request with Bearer JWT
    S->>S: Verify JWT using public key
    S->>S: Check role and resource ownership
    S-->>C: Authorized response
```

The login flow is implemented. Session Service token verification and resource ownership checks represent planned integration.

### Authorization Boundaries

Authentication identifies the requesting user.

Role-based authorization determines whether the user's role is permitted to perform an operation.

Resource-level authorization determines whether the user is permitted to access a particular session, poll, response, or analytics resource.

RBAC alone is insufficient to prevent unauthorized access to resources owned by another user.

The Session Service must enforce session ownership and participant membership independently of JWT verification.

Admin privileges and Host provisioning remain subject to requirement confirmation.

### Database Consistency

The auth.users table uses a unique email constraint to prevent duplicate account creation.

Application-level email checks provide early conflict detection, while PostgreSQL provides the final consistency guarantee under concurrent registration.

Passwords are stored as bcrypt hashes and excluded from normal entity selection.

Public registration always assigns the PARTICIPANT role.

### Security Boundaries

The Auth Service implements:

- Request validation and normalization.
- Password hashing.
- UTF-8 password byte-length validation.
- JWT signature verification.
- Role-based authorization mechanisms.
- Configurable CORS.
- Helmet security headers.
- Named rate limiting policies.
- Explicit safe response mapping.
- Standardized exception handling.

The current rate limiting implementation is designed for a single application instance.

Distributed rate limiting, key rotation, immediate token revocation, and refresh tokens are not implemented.

### Failure Handling

| Failure | Expected Behavior |
|---|---|
| Invalid credentials | HTTP 401 |
| Invalid or expired JWT | HTTP 401 |
| Insufficient role permissions | HTTP 403 |
| Duplicate registration | HTTP 409 |
| Excessive requests | HTTP 429 |
| Database connectivity failure | Readiness check fails |
| Invalid signing key configuration | Application startup fails |
| Unexpected internal error | Generic HTTP 500 response |

### Architecture Verification Evidence

| Verification | Latest Confirmed Result |
|---|---|
| Auth Service unit tests | 83/83 passed |
| Auth Service E2E tests | 120/120 passed |
| Combined automated tests | 203 passed |
| Static analysis | 0 errors and 0 warnings |
| Files analyzed | 57 |
| Static analysis duration | 14 milliseconds |

The additional 15 RBAC unit tests and final regression checks remain pending verification.

These results establish correctness under the tested conditions. They do not establish production-scale throughput, distributed security guarantees, or integrated platform readiness.

### Architecture Implementation Status

| Component | Status |
|---|---|
| Backend service foundation | Implemented |
| PostgreSQL database foundation | Implemented |
| User registration | Implemented |
| User login | Implemented |
| JWT issuance and verification in Auth Service | Implemented |
| Reusable RBAC mechanisms | Implemented |
| Authenticated profile retrieval | Implemented |
| Authentication rate limiting | Implemented |
| Session Service authentication integration | Pending |
| Session lifecycle management | Pending |
| Poll management | Pending |
| Kafka producer and consumer | Pending |
| Response processing | Pending |
| Real-time communication | Pending |
| Analytics and leaderboard | Pending |
| React frontend | Pending |
| Integrated Docker Compose deployment | Pending |
| Production-scale load testing | Pending |

### Detailed Documentation References

- [Authentication and Authorization Design](authentication-design.md)
- [Database Design](database-design.md)
- [Testing and Performance Report](testing-performance-report.md)
- [AI Utilization Report](ai-utilization-report.md)
- [AI Utilization Log](../AI_LOG.md)

### Next Implementation Phase

The next phase will implement Session Service authentication integration, Host authorization, session ownership checks, session lifecycle management, join-code generation, and session management APIs.

The existing authentication contract will be reused rather than introducing a separate authentication mechanism.
---

# Day 5 — Session Management Architecture (Historical)

**Date:** 11 December 2026

**Implementation Branch:** `feat/session-management`

## Session Service Implementation

The Session Service provides the session management foundation for the Real-Time Live Polling & Feedback Platform.

The implemented architecture supports authenticated host operations, controlled session lifecycle transitions, concurrent participant joining, and participant state recovery.

## Updated Service Interaction

```mermaid
flowchart LR
    Client[Client Application]
    Auth[Auth Service - Port 3001]
    Session[Session Service - Port 3002]
    Response[Response Service - Port 3003]
    DB[(PostgreSQL)]
    Kafka[Kafka - Planned]

    Client -->|Login and Registration| Auth
    Auth -->|RS256 Access Token| Client
    Client -->|JWT and Session Requests| Session
    Auth -->|Public Verification Key| Session
    Auth -->|Auth Schema| DB
    Session -->|Session Schema| DB
    Session -.->|Future Lifecycle Events| Kafka
    Kafka -.->|Future Event Consumption| Response
    Response -.->|Future Real-Time Updates| Client
```

Solid connections represent implemented interactions. Dashed connections represent planned integrations.

The public verification key is provisioned locally. The Session Service does not request the key from the Auth Service for every API call.

## Internal Component Responsibilities

| Component | Responsibility |
|---|---|
| SessionsController | HTTP request handling and API documentation |
| SessionsService | Host operations and lifecycle management |
| SessionJoiningService | Participant joining and state recovery |
| JwtStrategy | Access token verification |
| JwtAuthGuard | Authentication enforcement |
| RolesGuard | Role-based authorization |
| UserThrottlerGuard | User-based request rate limiting |
| HttpExceptionFilter | Structured error responses |
| TypeORM | Database access and transaction management |

## Request Processing Pipeline

```mermaid
flowchart TD
    Request[Incoming HTTP Request]
    Middleware[Security Middleware]
    JWT[JWT Authentication Guard]
    Role[Roles Guard]
    Rate[User Throttler Guard]
    Validation[DTO Validation]
    Controller[Controller]
    Service[Business Logic]
    Database[(PostgreSQL)]
    Response[HTTP Response]

    Request --> Middleware
    Middleware --> JWT
    JWT --> Role
    Role --> Rate
    Rate --> Validation
    Validation --> Controller
    Controller --> Service
    Service --> Database
    Database --> Service
    Service --> Response
```

Authentication and authorization guards execute before protected business operations.

Request validation prevents unsupported or unauthorized fields from being accepted by the controller.

## Authentication Architecture

The Session Service verifies RS256 access tokens using the Auth Service public key.

The following configuration values are shared between services:

- JWT algorithm: RS256.
- JWT issuer: `live-polling-auth`.
- JWT audience: `live-polling-platform`.

The Auth Service retains exclusive access to the private signing key.

The Session Service extracts the authenticated user identifier and role from verified token claims.

No remote authentication request is required during normal session API processing.

## Session Lifecycle Architecture

```mermaid
stateDiagram-v2
    [*] --> DRAFT
    DRAFT --> LIVE: Start
    LIVE --> ENDED: End
```

Lifecycle transitions are protected by database transactions and pessimistic write locks.

The implemented transitions are:

- DRAFT to LIVE.
- LIVE to ENDED.

Reverse transitions are not supported.

Session metadata updates and deletion are restricted to DRAFT sessions.

Ending a session closes its open polls within the same transaction.

## Concurrent Participant Joining

Participant joining uses the following consistency mechanisms:

1. Validate the authenticated participant role.
2. Normalize and validate the join code.
3. Start a PostgreSQL transaction.
4. Acquire a shared lock on the session.
5. Verify that the session is LIVE.
6. Insert participant membership using `ON CONFLICT DO NOTHING`.
7. Retrieve the existing or newly created membership.
8. Retrieve participant-safe active polls.
9. Commit the transaction.

The composite unique constraint on `session_id` and `participant_id` prevents duplicate membership records.

Repeated joining requests are idempotent.

## Database Locking Strategy

| Operation | Locking Strategy |
|---|---|
| Session update | Pessimistic write lock |
| Session deletion | Pessimistic write lock |
| Session start | Pessimistic write lock |
| Session end | Pessimistic write lock |
| Participant joining | Shared session lock |
| Participant state recovery | Shared session lock |

Session lifecycle changes and participant joining use compatible transaction boundaries to prevent conflicting state transitions.

Future poll lifecycle operations should acquire the session lock before acquiring poll locks to maintain consistent lock ordering.

## Participant State Recovery

The following endpoint provides a participant-specific session snapshot:

`GET /api/v1/sessions/:id/state`

The response contains:

- Participant identifier.
- Membership timestamp.
- Session information.
- Currently active polls.
- Participant-safe poll options.

Only existing session members can access the snapshot.

Correct answer indicators are excluded from participant-facing responses.

This endpoint will support initial frontend loading and future WebSocket reconnection recovery.

WebSocket reconnection itself has not yet been implemented.

## Security Architecture

The Session Service implements:

- Local RS256 JWT verification.
- Role-based authorization.
- Host ownership enforcement.
- DTO validation.
- Parameterized database queries.
- CORS origin restrictions.
- Helmet HTTP security headers.
- User-based request throttling.
- Structured exception handling.

### Default Local Rate Limits

| Configuration | Value |
|---|---|
| `RATE_LIMIT_TTL` | 60000 milliseconds |
| `RATE_LIMIT_MAX` | 100 |
| `SESSION_JOIN_RATE_LIMIT` | 10 |

Rate limiting is applied to protected session endpoints.

The participant joining endpoint uses a dedicated rate limit.

Current throttling storage is in-memory and is not shared across service instances.

## API Documentation

The Session Service exposes Swagger documentation at:

- Swagger UI: `http://localhost:3002/docs`
- OpenAPI JSON: `http://localhost:3002/docs-json`

The documented API includes nine session endpoints with JWT authentication requirements, request and response DTOs, and relevant HTTP status codes.

## Regression Testing Considerations

Functional regression scripts initially encountered HTTP 429 responses because multiple test requests exceeded configured rate limits.

Temporary process-level environment overrides were introduced for functional testing.

The participant joining regression subsequently passed all 18 test cases.

Security regression testing must be performed separately using the original configured rate limits.

Temporary debugging statements and testing overrides must not remain enabled in the final runtime configuration.

## Architecture Decisions and Trade-offs

| Decision | Benefit | Trade-off |
|---|---|---|
| Local JWT verification | Reduced service dependency and network overhead | Existing tokens may retain stale roles until expiration |
| Pessimistic locking | Consistent lifecycle transitions | Lock contention under concurrent workloads |
| Composite unique constraint | Reliable duplicate prevention | Additional index maintenance |
| Separate joining service | Clear separation of responsibilities | Additional service-layer components |
| REST state recovery | Simple and reliable snapshot retrieval | Real-time synchronization requires additional integration |
| In-memory throttling | Simple local configuration | Not suitable for coordinated distributed rate limiting |

## Outstanding Architecture Work

- Poll and quiz management.
- Kafka lifecycle event publishing.
- Kafka-based response submission and processing.
- Response processing idempotency.
- Retry and dead-letter queue handling.
- Real-time WebSocket communication.
- Live analytics and leaderboard.
- Frontend integration.
- Distributed rate limiting evaluation.
- High-concurrency performance testing.
- Administrative permission clarification.
- Final database fixture cleanup.

The detailed Session Service design is maintained in `docs/session-management-design.md`.


---

## Poll and Quiz Management Architecture — Day 6 (Historical)

### Implementation Overview

The Poll and Quiz Management module is implemented
within the Session Service.

It extends the existing session management architecture
with poll configuration, quiz management, lifecycle
operations, and optimized poll retrieval.

The module reuses the existing PostgreSQL database
schema, authentication mechanism, authorization guards,
and shared exception handling infrastructure.

### Component Architecture

```mermaid
flowchart TD
    A[Host Client] --> B[Session Service API]
    B --> C[JWT Authentication Guard]
    C --> D[Roles Guard]
    D --> E[User Throttler Guard]
    E --> F[Polls Controller]
    F --> G[Polls Service]
    G --> H[Poll Configuration Validator]
    G --> I[TypeORM Transaction Manager]
    I --> J[Sessions Repository]
    I --> K[Polls Repository]
    I --> L[Options Repository]
    J --> M[(PostgreSQL)]
    K --> M
    L --> M
```

### Component Responsibilities

| Component | Responsibility |
|---|---|
| PollsModule | Module dependency registration |
| PollsController | HTTP request handling |
| PollsService | Business logic and transactions |
| Poll DTOs | Input validation and response contracts |
| Poll Validation Utility | Poll-specific business rules |
| Poll Entity | Poll persistence mapping |
| Option Entity | Option persistence mapping |
| JWT Guard | Authentication |
| Roles Guard | Role authorization |
| User Throttler Guard | User-based rate limiting |

### Poll Creation Sequence

```mermaid
sequenceDiagram
    participant H as Host
    participant C as Polls Controller
    participant S as Polls Service
    participant V as Configuration Validator
    participant D as PostgreSQL

    H->>C: POST /sessions/:id/polls
    C->>S: Validated DTO and host ID
    S->>V: Validate poll configuration
    V-->>S: Valid configuration
    S->>D: Begin transaction
    S->>D: Lock owned session
    D-->>S: Session details
    S->>S: Validate session status
    S->>D: Retrieve maximum poll position
    S->>D: Insert poll
    S->>D: Insert options when applicable
    S->>D: Commit transaction
    S-->>C: Poll response DTO
    C-->>H: HTTP 201 Created
```

Poll creation and option insertion are atomic.

If an operation fails before the transaction commits,
all changes made within that transaction are rolled back.

### Poll Lifecycle Architecture

```mermaid
stateDiagram-v2
    [*] --> DRAFT
    DRAFT --> OPEN: Host opens poll
    OPEN --> CLOSED: Host closes poll
    OPEN --> CLOSED: Session ends
    CLOSED --> [*]
```

The lifecycle is intentionally unidirectional.

Draft polls can be modified or deleted.

Open and closed polls are immutable to preserve
configuration consistency for response processing.

Poll opening requires a live session.

Ending a session closes all associated open polls
within the session lifecycle transaction.

### Concurrency Control

Conflicting write operations use pessimistic
database locking.

The consistent locking order is:

1. Session row.
2. Poll row, when applicable.
3. Dependent option operations.
4. Transaction commit.

Session-level locking coordinates poll operations
with session lifecycle operations.

This protects against conflicting poll creation,
opening, closing, modification, and session ending.

The approach introduces serialization for writes
within the same session.

Its impact on throughput must be evaluated during
load testing.

### Transaction Isolation Strategy

| Operation | Isolation Level |
|---|---|
| Create poll | READ COMMITTED |
| Update poll | READ COMMITTED |
| Delete poll | READ COMMITTED |
| Open poll | READ COMMITTED |
| Close poll | READ COMMITTED |
| List polls | REPEATABLE READ |
| Retrieve poll | REPEATABLE READ |

Write operations combine transactions with explicit
row-level locking.

Read operations use REPEATABLE READ to maintain
a consistent database snapshot across related queries.

### Poll Retrieval Architecture

```mermaid
flowchart TD
    A[Host Listing Request] --> B[Validate Query DTO]
    B --> C[Verify Session Ownership]
    C --> D[Build Parameterized Query]
    D --> E[Apply Search and Filters]
    E --> F[Apply Ordering and Pagination]
    F --> G[Retrieve Polls and Total Count]
    G --> H{Polls Available?}
    H -->|Yes| I[Batch Fetch Options]
    I --> J[Group Options by Poll ID]
    J --> K[Map Response DTOs]
    H -->|No| L[Empty Data Array]
    K --> M[Return Data and Metadata]
    L --> M
```

### Query Optimization

The poll listing endpoint supports:

- Case-insensitive question search.
- Poll type filtering.
- Lifecycle status filtering.
- Quiz filtering.
- Database-level pagination.
- Stable ordering by position and ID.

Options are retrieved using a batch query for the
poll IDs available on the current page.

This avoids issuing a separate option query for
every poll.

No additional caching layer is introduced at this stage.

Caching and additional indexes will be considered
when supported by performance measurements.

### API Contract

The poll management API exposes seven operations.

| Method | Endpoint |
|---|---|
| POST | /api/v1/sessions/:id/polls |
| GET | /api/v1/sessions/:id/polls |
| GET | /api/v1/polls/:id |
| PATCH | /api/v1/polls/:id |
| DELETE | /api/v1/polls/:id |
| POST | /api/v1/polls/:id/open |
| POST | /api/v1/polls/:id/close |

The listing endpoint returns a paginated object
containing data and meta properties.

Single-resource responses remain unchanged.

Frontend integration must follow the updated
paginated response contract.

### Host and Participant Data Separation

Host management responses include poll configuration
and correct-answer information.

Participant-facing session responses include only
the information required to participate in active polls.

The isCorrect property is excluded from participant
option responses.

```mermaid
flowchart TD
    A[Poll and Option Entities] --> B{Response Context}
    B -->|Authorized Host| C[Host Response DTO]
    B -->|Eligible Participant| D[Participant Response DTO]
    C --> E[Includes Correct Answers]
    D --> F[Excludes Correct Answers]
```

This separation must also be maintained when
implementing WebSocket events and analytics APIs.

### Integration with Event-Driven Architecture

The Poll Management module currently manages
poll configuration and lifecycle state.

Participant response submission and asynchronous
response processing belong to the upcoming
Kafka integration phase.

Planned event-driven architecture:

```mermaid
flowchart LR
    A[Participant Client] --> B[Session Service]
    B --> C[Submission Validation]
    C --> D[Kafka Producer]
    D --> E[Kafka Topic]
    E --> F[Response Service Consumer]
    F --> G[(Response Database Schema)]
    F --> H[Analytics Processing]
    H --> I[WebSocket Gateway]
    I --> J[Host Client]
    I --> K[Participant Client]
```

The final response records will be persisted by
the Response Service consumer rather than directly
by the participant submission API.

Planned Kafka topics include:

- poll.response.submitted.v1
- poll.response.retry.v1
- poll.response.dlq.v1
- session.lifecycle.v1
- poll.response.status.v1

The transactional outbox approach remains a proposed
design decision requiring review against the project
requirements.

### Architecture Decisions

| Decision | Rationale | Trade-off |
|---|---|---|
| Polls inside Session Service | Shared lifecycle ownership | Service responsibility increases |
| Quiz represented by isQuiz | Reuse existing poll types | Quiz rules require additional validation |
| Pessimistic locking | Coordinate conflicting writes | Reduced same-session write concurrency |
| Transactional option updates | Preserve atomicity | Longer transactions |
| REPEATABLE READ retrieval | Consistent read snapshot | Additional transaction overhead |
| Offset pagination | Simple frontend integration | Large offsets can be expensive |
| Batch option retrieval | Avoid N+1 queries | Additional grouping in application code |
| Separate response DTOs | Protect correct answers | Additional mapping logic |
| No immediate caching | Avoid premature complexity | Repeated database reads |

### Current Implementation Boundary

Implemented or introduced during Day 6:

- Poll and quiz configuration.
- Host-only poll management APIs.
- Poll lifecycle management.
- Transaction-based concurrency protection.
- Participant-safe response mapping.
- Search, filtering, and pagination.
- Automated functional test scripts.
- Swagger documentation definitions.

Pending implementation:

- Kafka producer and consumer integration.
- Participant response submission.
- Duplicate submission prevention.
- Consumer idempotency.
- Retry and dead-letter processing.
- Real-time event broadcasting.
- Quiz scoring.
- Live leaderboard.
- Analytics and CSV export.
- End-to-end load and failure testing.

Final regression results are recorded separately
in the testing and performance report.

### Related Documentation

- docs/requirements.md
- docs/user-stories.md
- docs/database-design.md
- docs/authentication-design.md
- docs/session-management-design.md
- docs/poll-management-design.md
- docs/testing-performance-report.md
- docs/ai-utilization-report.md
- docs/openapi/session-service.openapi.json
- AI_LOG.md


---

## 34. Kafka Response Processing — Day 7

**Status:** Implemented; recovery verification incomplete.

The Session Service validates participant membership, session and poll state, and answer configuration. It reserves one submission per participant and poll and writes an outbox event in the same transaction. HTTP 202 indicates durable acceptance, not completed processing. The outbox publisher sends events to Kafka using acknowledged, idempotent publishing.

The Response Service validates versioned events, persists responses and selected options transactionally, and calculates quiz scores. Exact option-set matching is used for choice-based quiz scoring. Unique event and participant/poll constraints protect against duplicate persistence. The consumer publishes processing status before committing the Kafka offset. The Session Service consumes status events to update submission tracking.

| Topic | Partition key | Consumer group |
|---|---|---|
| poll.response.submitted.v1 | pollId:participantId | response-processing-group |
| poll.response.retry.v1 | pollId:participantId | response-processing-group |
| poll.response.dlq.v1 | Response key where available | Diagnostic handling |
| session.lifecycle.v1 | sessionId | session-lifecycle-group |
| poll.response.status.v1 | pollId:participantId | submission-status-group |

Local Kafka uses one KRaft broker, three partitions per business topic and replication factor one. This is not a highly available deployment.

The outbox publisher preserves pending lifecycle event order for a topic and key. Submission acceptance uses shared locks; lifecycle changes use conflicting write locks. Accepted submissions can finish processing after poll closure.

Transient response processing retries use delays of 1, 2 and 4 seconds. The current exhausted-retry path throws without committing the failed offset; automatic DLQ routing for exhausted transient retries is not established. Invalid and permanent failures have DLQ handling. Recovery, replay consumption, and failure-path evidence must be completed before final submission.

Verified Day 7 evidence: Kafka smoke tests 5/5 and submission API integration 22/22. See [Kafka Integration Design](kafka-integration-design.md) for detailed behavior and limitations. The transactional outbox remains subject to mentor approval.

## 35. Real-Time WebSocket Architecture — Day 8

**Date:** December 12, 2026
**Status:** Implemented and regression tested.

### 35.1 Current integrated architecture

```mermaid
flowchart LR
    C[Host and Participant Clients]
    A[Auth Service 3001]
    S[Session Service 3002]
    O[Transactional Outbox]
    K[Apache Kafka]
    R[Response Service 3003]
    B[Realtime Broadcast Service]
    W[Socket.IO Gateway]
    D[(PostgreSQL)]
    C -->|REST| A
    C -->|REST| S
    A --> D
    S --> D
    S --> O --> K --> R
    R --> D
    R -->|Status events| K
    K -->|Status consumer| S
    R --> B --> W
    W <-->|Authenticated WebSocket| C
```

Clients in this diagram represent the tested Socket.IO clients and the planned React frontend. Frontend integration is not yet implemented.

### 35.2 Components

| Component | Responsibility |
|---|---|
| SecureIoAdapter | WebSocket-only transport, origin allowlist, heartbeat and message size limits |
| SocketAuthService | RS256 JWT signature and claim verification |
| RoomAuthorizationService | Session ownership and participant membership checks |
| RealtimeGateway | Handshake, join/leave, expiration and disconnect handling |
| RealtimeBroadcastService | Targeted event delivery |
| LifecycleConsumerService | Validates and broadcasts Kafka lifecycle events |
| ResponseConsumerService | Persists responses, publishes status and broadcasts notifications |

### 35.3 Authentication and authorization

The client provides an access token through Socket.IO handshake authentication. The Response Service verifies it using the Auth Service public key, issuer `live-polling-auth`, audience `live-polling-platform`, expiration, UUID subject and supported role. The private key remains with the Auth Service in normal operation.

Hosts may join their own sessions. Participants may join live sessions with existing membership. ADMIN room access is not enabled. The Response Service has restricted read access to `session.sessions` (id, host_id, status) and `session.session_participants` (session_id, participant_id) for authorization.

### 35.4 Rooms and events

| Room | Access |
|---|---|
| `session:{sessionId}` | Authorized session members |
| `host:{sessionId}` | Session owner; reserved for host-specific communication |
| `user:{userId}` | Authenticated user's sockets |

Client events `session:join` and `session:leave` accept a session identifier. Join requests validate ownership or membership. Invalid payloads and unauthorized requests are rejected.

| Server event | Destination |
|---|---|
| session:updated | Session room |
| session:ended | Session room |
| poll:opened | Session room |
| poll:closed | Session room |
| results:updated | Session room |
| leaderboard:updated | Session room |
| submission:processed | Private user room |
| submission:failed | Private user room |
| auth:expired | Individual socket |

Result and leaderboard events are invalidations, not complete aggregate data. Private notifications are not broadcast to other participants.

### 35.5 Event processing sequence

```mermaid
sequenceDiagram
    participant S as Session Service
    participant K as Kafka
    participant R as Response Consumer
    participant D as PostgreSQL
    participant W as Socket.IO Gateway
    S->>K: Publish accepted submission
    K->>R: Deliver event
    R->>D: Persist response and score
    D-->>R: Commit transaction
    R->>K: Publish processing status
    R->>W: Private status and aggregate invalidations
    R->>K: Commit offset
```

Lifecycle events use the separate lifecycle consumer. Broadcast failures are logged without reversing durable response processing. Replayed events may generate duplicate notifications even when response persistence is idempotent.

### 35.6 Reconnection and room lifecycle

```mermaid
flowchart TD
    A[Connection lost] --> B[Reconnect with valid JWT]
    B --> C[Rejoin authorized room]
    C --> D[Fetch authoritative session state]
    D --> E[Restore active polls]
    E --> F[Resume notifications]
```

State recovery uses `GET /api/v1/sessions/:id/state`. Submission status recovery uses `GET /api/v1/submissions/:id/status`. Manual reconnection and state recovery have passed integration tests. Automatic React recovery and snapshot reconciliation are pending.

Socket.IO removes disconnected sockets from rooms. The gateway clears token expiration timers on disconnect. Explicit leave removes session and host room membership. Automatic session-end eviction is deferred to allow final notifications for accepted responses. Clients must manage room exit and listener cleanup.

### 35.7 Configuration

| Variable | Development value |
|---|---|
| JWT_PUBLIC_KEY_PATH | keys/public.pem |
| JWT_ISSUER | live-polling-auth |
| JWT_AUDIENCE | live-polling-platform |
| WS_ALLOWED_ORIGINS | http://localhost:5173 |
| WS_PING_INTERVAL | 25000 ms |
| WS_PING_TIMEOUT | 20000 ms |
| WS_MAX_HTTP_BUFFER_SIZE | 100000 bytes |

Production deployment requires TLS, appropriate origins, secret management and further security review.

### 35.8 Verified regression evidence

| Test category | Passed | Failed |
|---|---:|---:|
| Session Service unit tests | 131 | 0 |
| Response Service unit tests | 20 | 0 |
| WebSocket authentication | 7 | 0 |
| WebSocket integration | 15 | 0 |
| JWT expiration | 4 | 0 |
| Reconnection | 6 | 0 |
| **Total** | **183** | **0** |

These totals combine the latest successful execution of each category, not a single uninterrupted run. Both services passed build and lint with zero warnings or errors and reported zero known production dependency vulnerabilities. Unit execution times were 5.404 seconds and 2.32 seconds respectively.

Initial integration tests passed 7/15 before missing Kafka broadcast integration was corrected. Later HTTP 429 errors occurred during repeated authentication requests; successful retests followed the rate-limit reset. Temporary JWT expiry failures and an incomplete reconnection run passed on retest, but their exact causes remain unconfirmed. The final reconnection run returned exit code 0.

### 35.9 Remaining work and limitations

- Full result, leaderboard and analytics APIs; CSV export.
- React frontend, automatic reconnection, event deduplication by event name and ID, and snapshot reconciliation.
- Coalesced result notifications, dedicated realtime unit tests and room cleanup stress tests.
- WebSocket message throttling, token revocation and multi-instance coordination.
- Full application Docker Compose deployment and 200+ concurrent participant load testing.
- Remaining Kafka recovery and retry exhaustion verification.
- Mentor confirmation of the outbox and administrative permission policies.
- Part 2 access and optimization after Part 1 acceptance.

The current single-instance WebSocket implementation does not guarantee durable client delivery. PostgreSQL remains the source of truth. A clean dependency audit is not a complete security guarantee. No production-scale throughput or latency claim is made.

### 35.10 Related documentation

- [Realtime WebSocket Design](realtime-websocket-design.md)
- [Kafka Integration Design](kafka-integration-design.md)
- [Testing and Performance Report](testing-performance-report.md)
- [AI Utilization Report](ai-utilization-report.md)
- [AI Log](../AI_LOG.md)
