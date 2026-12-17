# System Architecture & Technical Design

## Real-Time Live Polling & Feedback Platform

**Author:** Aniket Gosavi

**Organization:** Tekdi Technologies

**Project Type:** Individual Full-Stack Engineering Internship Project

**Version:** 2.0

**Created:** December 7, 2026

**Last Updated:** December 17, 2026

**Status:** Part 1 implementation completed; final verification and mentor acceptance pending.

---

## Table of Contents

1. Introduction
2. Project Objectives
3. Project Scope
4. Functional Requirements
5. Non-Functional Requirements
6. Architecture Style
7. High-Level System Architecture
8. Technology Stack and Justification
9. Service Responsibilities
10. Service Communication
11. Authentication and Authorization
12. Refresh Token and Session Persistence
13. Database Architecture
14. Database Constraints and Indexes
15. Session Management Architecture
16. Poll and Quiz Management Architecture
17. Kafka Architecture
18. Transactional Outbox Pattern
19. Response Processing Workflow
20. Idempotency and Concurrency
21. Retry and Dead Letter Queue
22. Real-Time WebSocket Architecture
23. Backend Module Organization
24. REST API Design
25. Error Handling
26. Frontend Architecture
27. Analytics and Aggregation
28. Performance Optimization
29. Load Testing
30. Security Architecture
31. Failure Handling and Recovery
32. Health Checks and Observability
33. Testing Strategy
34. Docker Deployment Architecture
35. Environment Configuration
36. Repository Structure
37. Architecture Decision Records
38. Known Limitations
39. Future Enhancements
40. Part 2 Boundary
41. Implementation Status
42. Documentation References
43. Conclusion

---

## 1. Introduction

The Real-Time Live Polling & Feedback Platform,
also referred to as LivePoll, enables hosts to create
interactive sessions, conduct polls and quizzes,
collect participant responses, and visualize results
in real time.

The application uses a service-oriented and
event-driven architecture to address challenges
associated with concurrent participant submissions,
duplicate responses, asynchronous processing,
real-time communication, and analytics performance.

The system separates authentication, session
management, and response processing into three
independently runnable NestJS services.

PostgreSQL provides relational integrity and durable
storage. Apache Kafka provides asynchronous event
processing. Socket.IO provides real-time client
notifications.

The React frontend provides separate host and
participant workflows.

## 2. Project Objectives

- Support interactive live polling sessions.
- Support multiple poll and quiz formats.
- Handle concurrent participant submissions.
- Prevent duplicate participant responses.
- Process responses asynchronously through Kafka.
- Maintain consistent response persistence.
- Provide real-time results and leaderboards.
- Support session and poll analytics.
- Provide filtered CSV exports.
- Enforce authentication and resource authorization.
- Recover client state after connection interruptions.
- Provide reproducible Docker-based deployment.
- Evaluate performance using measured workloads.
- Document engineering decisions and limitations.

The concurrency evaluation target is at least
200 participants.

## 3. Project Scope

### 3.1 In Scope

- User registration and login.
- JWT authentication.
- Role-based authorization.
- Refresh token rotation.
- Session creation and management.
- Join-code-based participation.
- Poll and quiz configuration.
- Participant response submission.
- Kafka producer and consumer integration.
- Transactional outbox.
- Duplicate prevention and idempotency.
- Retry and dead-letter handling.
- Real-time WebSocket communication.
- Poll results and quiz scoring.
- Leaderboards and analytics.
- CSV export.
- Responsive frontend.
- Docker Compose deployment.
- Automated and manual testing.
- Performance benchmarking.
- Technical documentation.

### 3.2 Out of Scope

- Part 2 production application optimization.
- Multi-region deployment.
- Kubernetes orchestration.
- Production-grade Kafka clustering.
- Distributed database replication.
- Enterprise single sign-on.
- Advanced distributed caching.
- Fully distributed rate limiting.
- Production-grade disaster recovery.

These capabilities are not required for the
current local internship implementation.

## 4. Functional Requirements

| ID | Requirement |
|---|---|
| FR-01 | Register and authenticate users |
| FR-02 | Enforce supported roles |
| FR-03 | Create and manage sessions |
| FR-04 | Join live sessions using join codes |
| FR-05 | Create and manage polls and quizzes |
| FR-06 | Open and close polls |
| FR-07 | Validate participant submissions |
| FR-08 | Prevent duplicate responses |
| FR-09 | Process submissions asynchronously |
| FR-10 | Calculate quiz scores |
| FR-11 | Deliver real-time notifications |
| FR-12 | Display poll results |
| FR-13 | Display quiz leaderboards |
| FR-14 | Provide analytics and CSV export |
| FR-15 | Recover state after disconnection |
| FR-16 | Maintain authentication continuity |

FR-16 represents an additional engineering
improvement introduced after manual testing.

Detailed requirements and acceptance criteria are
maintained in requirements.md and user-stories.md.

## 5. Non-Functional Requirements

| Requirement | Architectural Approach |
|---|---|
| Reliability | Durable database transactions and Kafka |
| Consistency | Unique constraints and transaction boundaries |
| Performance | Indexed queries and asynchronous processing |
| Scalability | Independently runnable services and Kafka partitions |
| Security | JWT, RBAC, validation and restricted credentials |
| Maintainability | Modular architecture and TypeScript |
| Availability | Health checks and container restart policies |
| Usability | Responsive UI and clear submission states |
| Observability | Structured errors and performance measurements |
| Reproducibility | Docker Compose and database migrations |
| Testability | Unit, integration, E2E and load testing |

The implementation provides a local development
and evaluation environment rather than a verified
production-grade distributed deployment.

## 6. Architecture Style

The platform combines the following approaches:

### 6.1 Service-Oriented Architecture

Three independently runnable backend services
provide separate business responsibilities.

- Auth Service
- Session Service
- Response Service

### 6.2 Event-Driven Architecture

Kafka decouples submission acceptance from final
response persistence and quiz scoring.

### 6.3 Layered Architecture

Backend components separate:

- Controllers.
- Services.
- DTOs.
- Entities.
- Guards.
- Database transactions.
- Event producers and consumers.

### 6.4 Asynchronous Processing

The participant submission API returns HTTP 202
after durable acceptance.

Final processing occurs asynchronously.

### 6.5 Real-Time Communication

WebSocket notifications inform clients about
changes without continuous HTTP polling loops.

### 6.6 Eventual Consistency

Submission tracking, final responses, and displayed
analytics may become consistent at different times.

The frontend distinguishes queued submissions
from successfully processed submissions.

## 7. High-Level System Architecture

```mermaid
flowchart TD
    H[Host Browser]
    P[Participant Browser]
    F[React TypeScript Frontend]
    N[Nginx Reverse Proxy]

    A[Auth Service 3001]
    S[Session Service 3002]
    R[Response Service 3003]

    O[Transactional Outbox]
    K[Apache Kafka]
    W[Socket.IO Gateway]

    subgraph DB[PostgreSQL 17]
        AS[Auth Schema]
        SS[Session Schema]
        RS[Response Schema]
    end

    H --> F
    P --> F
    F <-->|HTTP and WebSocket| N

    N --> A
    N --> S
    N --> R

    A --> AS
    S --> SS
    R --> RS

    S --> O
    O --> K
    K --> R

    R -->|Processing Status| K
    K -->|Status Consumer| S

    R --> W
    W <--> N
```

The frontend communicates with the backend through
Nginx in the integrated Docker deployment.

During local frontend development, individual
backend service URLs may be configured directly.

The Response Service has explicitly granted
cross-schema read permissions where required.

## 8. Technology Stack and Justification

| Technology | Purpose | Justification |
|---|---|---|
| React | Frontend | Reusable component-based UI |
| TypeScript | Language | Type safety and maintainability |
| Vite | Frontend tooling | Development and optimized builds |
| Tailwind CSS | Styling | Responsive utility-based styling |
| NestJS | Backend | Modules and dependency injection |
| PostgreSQL 17 | Database | Transactions and relational integrity |
| TypeORM | ORM | Entity mapping and migrations |
| Apache Kafka | Event broker | Durable asynchronous processing |
| KafkaJS | Kafka client | Producer and consumer integration |
| Socket.IO | Realtime | Rooms and connection recovery |
| JWT | Authentication | Local token verification |
| RS256 | JWT signing | Separate signing and verification authority |
| bcrypt | Password hashing | Adaptive password hashing |
| SHA-256 | Refresh token hashing | Protect stored high-entropy tokens |
| Axios | HTTP client | Typed API integration and interceptors |
| TanStack Query | Server state | Query caching and invalidation |
| React Router | Routing | Role-specific protected navigation |
| React Hook Form | Forms | Form state management |
| Zod | Validation | Runtime schema validation |
| Recharts | Charts | Analytics visualization |
| Nginx | Reverse proxy | Static hosting and API routing |
| Docker Compose | Deployment | Multi-service orchestration |
| Swagger/OpenAPI | API contracts | API documentation |
| Jest | Testing | Unit and integration tests |
| Supertest | HTTP testing | Endpoint verification |
| k6 | Load testing | Concurrent workload measurements |

### 8.1 Why PostgreSQL?

The platform contains strongly related entities,
including users, sessions, polls, options,
memberships, and responses.

PostgreSQL provides:

- Foreign-key relationships.
- Unique constraints.
- ACID transactions.
- Row-level locking.
- Indexes.
- SQL aggregation.
- Consistent read snapshots.

These capabilities are important for concurrent
submission processing and analytics correctness.

### 8.2 Why Kafka?

Kafka separates incoming participant traffic from
response processing.

Benefits include:

- Asynchronous processing.
- Durable event retention.
- Consumer groups.
- Partition-based parallelism.
- Replay capability.
- Producer and consumer decoupling.

Kafka does not automatically guarantee exactly-once
business processing. Database idempotency remains
necessary.

### 8.3 Why Socket.IO?

Socket.IO provides:

- Authenticated connections.
- Session-specific rooms.
- Private user notifications.
- Reconnection support.
- Event-based communication.

WebSocket transport is explicitly selected to avoid
continuous HTTP polling.

### 8.4 Why Redis Was Not Introduced

Redis was considered for caching and distributed
coordination.

Measured SQL improvements demonstrated that
meaningful optimization was possible without
introducing additional infrastructure.

Redis remains a potential future enhancement when
supported by workload measurements.

## 9. Service Responsibilities

### 9.1 Auth Service

Directory: services/auth-service

Port: 3001

Responsibilities:

- User registration.
- Credential verification.
- Password hashing.
- JWT access token generation.
- User profile retrieval.
- Role enforcement.
- Refresh token generation.
- Refresh token rotation.
- Refresh token reuse detection.
- Authentication session revocation.

The Auth Service owns the auth database schema.

### 9.2 Session Service

Directory: services/session-service

Port: 3002

Responsibilities:

- Session creation and management.
- Session lifecycle management.
- Join-code generation.
- Participant membership management.
- Poll and quiz configuration.
- Poll lifecycle management.
- Participant state recovery.
- Submission validation.
- Duplicate submission reservation.
- Transactional outbox persistence.
- Kafka event publishing.
- Submission status tracking.

The Session Service owns the session schema.

### 9.3 Response Service

Directory: services/response-service

Port: 3003

Responsibilities:

- Kafka response event consumption.
- Event contract validation.
- Idempotent response persistence.
- Quiz scoring.
- Retry and dead-letter handling.
- Poll result aggregation.
- Leaderboard generation.
- Poll and session analytics.
- WebSocket authentication.
- Room authorization.
- Real-time notifications.

The Response Service owns the response schema.

The frontend generates CSV files using authorized
analytics API responses.

## 10. Service Communication

| Operation | Communication |
|---|---|
| Registration and login | REST |
| Access token renewal | REST and HttpOnly cookie |
| Session management | REST |
| Poll management | REST |
| Participant joining | REST |
| Submission acceptance | REST and PostgreSQL |
| Response processing | Kafka |
| Submission status propagation | Kafka |
| Session lifecycle propagation | Kafka |
| Live change notifications | WebSocket |
| Authoritative results | REST |
| Leaderboard data | REST |
| Analytics data | REST |
| CSV generation | Frontend |

A separate application-level API Gateway is not
implemented.

Nginx provides reverse proxy routing and frontend
hosting without introducing an additional
application service.

## 11. Authentication and Authorization

### 11.1 Authentication Architecture

The Auth Service issues RS256 JWT access tokens
after successful credential verification.

The private RSA signing key remains restricted
to the Auth Service.

The Session Service and Response Service verify
tokens locally using the public verification key.

```mermaid
flowchart LR
    C[Client]
    A[Auth Service]
    S[Session Service]
    R[Response Service]
    PR[Private RSA Key]
    PU[Public RSA Key]

    C -->|Credentials| A
    PR --> A
    A -->|Signed JWT| C

    C -->|Bearer JWT| S
    C -->|Bearer JWT| R

    PU --> S
    PU --> R
```

This avoids an authentication service network
request for every protected operation.

### 11.2 JWT Claims

| Claim | Purpose |
|---|---|
| sub | Authenticated user UUID |
| role | User role |
| iss | Token issuer |
| aud | Intended audience |
| iat | Issued-at timestamp |
| exp | Expiration timestamp |

Configuration:

- Algorithm: RS256.
- Issuer: live-polling-auth.
- Audience: live-polling-platform.
- Access token lifetime: 900 seconds.

### 11.3 Supported Roles

- ADMIN
- HOST
- PARTICIPANT

### 11.4 Authorization Boundaries

| Operation | Host | Participant |
|---|---|---|
| Create session | Allowed | Denied |
| Manage owned session | Allowed | Denied |
| Create and manage polls | Allowed | Denied |
| Start or end owned session | Allowed | Denied |
| Join live session | Denied | Allowed |
| Submit poll response | Denied | Allowed |
| View authorized results | Allowed | Allowed |
| View eligible leaderboard | Allowed | Allowed |
| View detailed analytics | Allowed | Denied |
| Export host analytics | Allowed | Denied |

Authorization also checks resource ownership,
session membership, and lifecycle state.

Public registration assigns PARTICIPANT.

Administrative permissions and Host provisioning
policy remain subject to mentor clarification.

The existence of the ADMIN role does not imply
unrestricted administrative access.

### 11.5 Password Security

Passwords are hashed using bcrypt with cost factor 12.

Password hashes are excluded from normal entity
selection and API responses.

Input validation includes password byte-length
validation to account for bcrypt limitations.

## 12. Refresh Token and Session Persistence

### 12.1 Identified Problem

During manual application testing, users were
automatically logged out after the 15-minute JWT
access token expired.

This interrupted long-running polling sessions.

### 12.2 Root Cause

The original authentication implementation used
short-lived access tokens without an automatic
renewal mechanism.

### 12.3 Selected Solution

A database-backed refresh token mechanism was
introduced instead of simply increasing access
token validity.

| Token | Lifetime |
|---|---|
| JWT access token | 15 minutes |
| Refresh session | 7 days |

Refresh token lifetime is associated with the
token family and is not extended indefinitely
during rotation.

### 12.4 Refresh Token Storage

Refresh tokens are generated using cryptographically
secure random bytes.

The database stores a SHA-256 hash of each token
rather than its original value.

The browser receives the original refresh token
through an HttpOnly cookie.

Cookie configuration includes:

- HttpOnly.
- SameSite Strict.
- Configurable Secure attribute.
- Configured expiration.
- Consistent cookie path.

Production deployment requires HTTPS and the
Secure cookie attribute.

### 12.5 Refresh Token Database Entity

Table: auth.refresh_tokens

| Column | Responsibility |
|---|---|
| id | Token record identifier |
| user_id | Associated user |
| token_hash | Unique token hash |
| family_id | Refresh session family |
| expires_at | Expiration timestamp |
| revoked_at | Revocation timestamp |
| replaced_by_token_id | Rotation relationship |
| created_at | Creation timestamp |

The table includes indexes supporting user,
family, and expiration lookups.

### 12.6 Token Rotation Workflow

```mermaid
sequenceDiagram
    participant B as Browser
    participant A as Auth Service
    participant D as PostgreSQL

    B->>A: Login credentials
    A->>D: Verify user
    A->>D: Store refresh token hash
    A-->>B: Access token and HttpOnly cookie

    Note over B: Access token approaches expiry

    B->>A: POST /auth/refresh
    A->>D: Validate token and lock family
    A->>D: Revoke old token
    A->>D: Store replacement token hash
    D-->>A: Commit rotation
    A-->>B: New access token and refresh cookie
```

### 12.7 Refresh Token Reuse Detection

When a previously rotated refresh token is
presented again, the corresponding refresh token
family is revoked.

This limits continued use of compromised refresh
tokens.

PostgreSQL transaction-level advisory locking
coordinates rotation operations for a token family.

Strict reuse detection can also revoke a legitimate
session if overlapping requests reuse an old token.

The frontend therefore coordinates refresh requests.

### 12.8 Frontend Session Renewal

The frontend implements:

- Automatic renewal before access token expiration.
- Single-flight refresh request coordination.
- Serialized authentication transitions.
- Web Locks coordination where supported.
- Recovery after browser visibility changes.
- Recovery after network reconnection.
- Authentication state synchronization within a tab.
- Safe retry of eligible read requests.
- No automatic replay of submission mutations.

Access tokens are stored in sessionStorage.

Refresh tokens are not exposed to frontend
JavaScript.

### 12.9 WebSocket Token Renewal

After successful access token renewal, the frontend
updates Socket.IO authentication credentials and
reconnects when necessary.

The client rejoins authorized rooms and retrieves
authoritative application state.

### 12.10 Logout

Logout revokes the refresh token family and clears
the refresh cookie.

Existing JWT access tokens remain valid until
their expiration unless additional revocation
infrastructure is introduced.

### 12.11 Verification

Confirmed evidence includes:

- Refresh token migration execution.
- Refresh token table existence.
- Successful integrated Docker build.
- Healthy application containers.
- Successful hard browser refresh.
- Manually reported successful automatic renewal.

Dedicated automated refresh security tests,
cross-tab behavior, and detailed WebSocket renewal
verification remain incomplete.

This enhancement extends the original project
requirements and is documented separately in
auth-session-persistence.md.

## 13. Database Architecture

### 13.1 Database Design

Database: live_polling_db

The platform uses one PostgreSQL instance with
three service-owned schemas.

This approach balances relational integrity,
development simplicity, and logical service
ownership.

```mermaid
flowchart LR
    A[Auth Service]
    S[Session Service]
    R[Response Service]

    AU[auth_user]
    SU[session_service_user]
    RU[response_user]

    subgraph PG[PostgreSQL]
        AS[auth schema]
        SS[session schema]
        RS[response schema]
    end

    A --> AU --> AS
    S --> SU --> SS
    R --> RU --> RS

    SU -. Limited references .-> AS
    RU -. Restricted reads .-> AS
    RU -. Restricted reads .-> SS
```

### 13.2 Database Tables

| Schema | Table | Responsibility |
|---|---|---|
| auth | users | User identities |
| auth | refresh_tokens | Authentication sessions |
| session | sessions | Live session configuration |
| session | polls | Poll and quiz configuration |
| session | options | Poll answer options |
| session | session_participants | Session membership |
| session | submission_requests | Submission tracking |
| session | outbox_events | Pending event publication |
| response | responses | Final participant responses |
| response | response_options | Selected response options |

The current architecture contains ten business
tables, excluding migration metadata tables.

### 13.3 Entity Relationship Diagram

```mermaid
erDiagram
    USERS ||--o{ REFRESH_TOKENS : owns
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

The submission-to-outbox relationship represents
a logical relationship.

The outbox also stores lifecycle events that are
not associated with participant submissions.

Refer to database migrations for exact physical
constraints and column definitions.

### 13.4 Database Ownership

Each service connects using a dedicated
non-superuser database role.

Cross-schema permissions are explicitly granted
for required references and restricted reads.

The Session Service and Response Service must
not retrieve user password hashes or refresh
token hashes.

### 13.5 Migration Strategy

Automatic schema synchronization is disabled.

Database changes are managed through TypeORM
migrations.

Initialization order:

```mermaid
flowchart TD
    A[PostgreSQL Initialization]
    B[Auth Migrations]
    C[Session Migrations]
    D[Response Migrations]
    E[Optional Development Seed Data]

    A --> B --> C --> D --> E
```

Database initialization creates service roles
and schemas.

Migration ordering preserves cross-schema
dependency requirements.

Rollback operations must account for dependent
foreign keys and permissions.

### 13.6 Environment Isolation

| Environment | Database | Port |
|---|---|---:|
| Development | live_polling_db | 5432 |
| Testing | live_polling_test_db | 5433 |

Synthetic benchmarks and destructive database
tests must use the isolated test environment.

### 13.7 Seed Data

The original development fixture contains:

| Entity | Records |
|---|---:|
| Users | 13 |
| Sessions | 3 |
| Polls | 6 |
| Options | 16 |
| Memberships | 20 |
| Responses | 30 |
| Response options | 24 |
| Total | 112 |

Seed responses are synthetic fixtures.

They are not evidence of Kafka processing or
actual participant traffic.

## 14. Database Constraints and Indexes

### 14.1 Unique Constraints

Important uniqueness rules include:

- User email.
- Session join code.
- Session and participant membership.
- Poll and participant submission reservation.
- Poll and participant final response.
- Processed response event identifier.
- Refresh token hash.

These constraints provide database-level
protection against concurrent duplicates.

### 14.2 Foreign Keys

Foreign-key relationships protect consistency
between related entities.

Response option records are associated with
their corresponding response and poll option.

Refresh tokens are associated with users.

### 14.3 Check Constraints

Database checks protect supported business rules
where applicable, including:

- Non-negative quiz points.
- Valid poll positions.
- Valid rating configuration.
- Non-negative response scores.
- Valid response values.

Application-level validation provides additional
rules that require multiple records or contextual
business information.

### 14.4 Indexing Strategy

Indexes support common access patterns such as:

- User email lookup.
- Session join-code lookup.
- Host session retrieval.
- Session poll retrieval.
- Participant membership lookup.
- Response lookup by poll.
- Response lookup by participant.
- Pending outbox retrieval.
- Refresh token family lookup.
- Refresh token expiration lookup.

Unique constraints already create supporting
unique indexes in PostgreSQL.

Redundant indexes are avoided.

The original database foundation included 18
business indexes. Additional migrations introduced
submission, outbox, and refresh token indexes.

The historical index count is not presented as
the final physical database index count.

### 14.5 Query Analysis

Execution plans are inspected using:

```sql
EXPLAIN (ANALYZE, BUFFERS)
```

The analysis considers:

- Estimated and actual row counts.
- Sequential and index scans.
- Sorting and aggregation.
- Buffer usage.
- Temporary storage.
- Query execution time.

## 15. Session Management Architecture

### 15.1 Session Lifecycle

```mermaid
stateDiagram-v2
    [*] --> DRAFT
    DRAFT --> LIVE: Host starts session
    LIVE --> ENDED: Host ends session
    ENDED --> [*]
```

Session lifecycle transitions are unidirectional.

Session metadata updates and deletion are
restricted to DRAFT sessions.

Ending a session closes associated open polls
within the lifecycle transaction.

### 15.2 Join-Code Strategy

Sessions use unique six-character join codes.

Codes are generated using cryptographically
secure randomness.

Ambiguous characters are excluded.

The database unique constraint provides final
collision protection.

### 15.3 Participant Joining

```mermaid
sequenceDiagram
    participant P as Participant
    participant S as Session Service
    participant D as PostgreSQL

    P->>S: Submit join code
    S->>S: Verify JWT and participant role
    S->>D: Lock session and validate LIVE status
    S->>D: Insert membership if absent
    S->>D: Retrieve participant-safe poll state
    D-->>S: Commit transaction
    S-->>P: Session state
```

Repeated join requests do not create duplicate
membership records.

### 15.4 Late Joining and State Recovery

The participant state endpoint returns:

- Session information.
- Participant identifier.
- Membership timestamp.
- Active polls.
- Closed poll summaries.
- Participant-safe option information.

Existing members can retrieve eligible ended
session state for results access.

Correct-answer indicators are excluded from
participant-facing poll configuration.

### 15.5 Search and Pagination

Host session listing supports:

- Search.
- Lifecycle filtering.
- Pagination.
- Stable ordering.

Database-level pagination avoids loading every
session into application memory.

## 16. Poll and Quiz Management Architecture

### 16.1 Supported Poll Types

| Poll Type | Answer Format |
|---|---|
| SINGLE_CHOICE | One option |
| MULTIPLE_CHOICE | Multiple unique options |
| RATING | Numeric rating |
| SHORT_TEXT | Text response |

Quiz behavior is represented using the isQuiz
configuration and associated scoring rules.

### 16.2 Poll Lifecycle

```mermaid
stateDiagram-v2
    [*] --> DRAFT
    DRAFT --> OPEN: Host opens poll
    OPEN --> CLOSED: Host closes poll
    OPEN --> CLOSED: Session ends
    CLOSED --> [*]
```

Draft polls can be modified or deleted.

Open and closed polls cannot be modified.

Opening a poll requires a live session.

### 16.3 Poll Configuration Validation

Validation includes:

- Supported poll type.
- Valid question length.
- Required option count.
- Unique option text.
- Valid quiz configuration.
- Correct-answer rules.
- Valid quiz points.
- Valid rating range.
- Appropriate answer format.

Single-choice quizzes require exactly one
correct option.

Multiple-choice quizzes require at least one
correct option.

### 16.4 Poll Retrieval Optimization

Poll listing supports:

- Case-insensitive question search.
- Poll type filtering.
- Lifecycle status filtering.
- Quiz filtering.
- Pagination.
- Stable ordering.

Options are retrieved in a batch for the polls
on the current page.

This avoids a separate option query for every
poll and reduces N+1 query behavior.

### 16.5 Quiz Confidentiality

Host responses include correct-answer
configuration.

Participant-facing responses exclude the
isCorrect property.

Participant access to open quiz results is
restricted to protect answer confidentiality.

## 17. Kafka Architecture

### 17.1 Kafka Responsibilities

Kafka provides asynchronous communication
between Session Service and Response Service.

The Session Service publishes validated
submission and lifecycle events.

The Response Service processes submissions and
publishes processing outcomes.

### 17.2 Kafka Topics

| Topic | Purpose |
|---|---|
| poll.response.submitted.v1 | Validated submissions |
| poll.response.retry.v1 | Retryable processing failures |
| poll.response.dlq.v1 | Invalid or permanent failures |
| session.lifecycle.v1 | Session and poll lifecycle events |
| poll.response.status.v1 | Submission processing outcomes |

### 17.3 Partition Strategy

Submission partition key:

    pollId:participantId

This distributes submissions across partitions
while preserving ordering for the same key
under a stable partition configuration.

Lifecycle partition key:

    sessionId

This preserves session-specific lifecycle event
ordering within a partition.

Global ordering across all Kafka partitions
is not guaranteed.

### 17.4 Consumer Groups

| Consumer Group | Responsibility |
|---|---|
| response-processing-group | Submission and retry processing |
| session-lifecycle-group | Lifecycle event processing |
| submission-status-group | Submission tracking updates |

### 17.5 Local Kafka Configuration

| Parameter | Configuration |
|---|---|
| Kafka version | 4.1.1 |
| Mode | KRaft |
| Brokers | 1 |
| Partitions per business topic | 3 |
| Replication factor | 1 |
| Producer acknowledgements | All |
| Producer idempotence | Enabled |
| Offset management | Controlled commits |
| Delivery semantics | At-least-once |
| Automatic topic creation | Disabled |

The local single-broker configuration does not
provide production-grade high availability.

### 17.6 Event Contract

Illustrative submission event:

```json
{
  "eventId": "event-uuid",
  "eventType": "poll.response.submitted",
  "eventVersion": 1,
  "sessionId": "session-uuid",
  "pollId": "poll-uuid",
  "participantId": "participant-uuid",
  "pollType": "SINGLE_CHOICE",
  "answer": {
    "optionIds": ["option-uuid"]
  },
  "submittedAt": "2026-12-17T08:00:00.000Z"
}
```

Identifiers in this example are placeholders.

The implemented TypeScript and runtime validation
schemas define the authoritative event contracts.

### 17.7 Event Validation

The consumer validates event structure and
supported event versions before processing.

Business validation checks the relevant poll,
answer format, and submission context.

Invalid events must not create final response
records.

## 18. Transactional Outbox Pattern

### 18.1 Problem

Publishing a Kafka event and writing database
submission tracking records as separate operations
can create inconsistent state.

Examples include:

- Database commit succeeds but Kafka publication fails.
- Kafka publication succeeds but tracking persistence fails.

### 18.2 Selected Approach

The Session Service writes:

- A submission reservation.
- A pending outbox event.

Both records are written within the same
PostgreSQL transaction.

A background publisher retrieves pending events
and publishes them to Kafka.

```mermaid
flowchart TD
    A[Validated Submission]
    B[Begin Database Transaction]
    C[Reserve Submission]
    D[Insert Outbox Event]
    E[Commit Transaction]
    F[Return HTTP 202]
    G[Background Publisher]
    H[Kafka Acknowledgement]
    I[Mark Event Published]

    A --> B --> C --> D --> E
    E --> F
    E --> G --> H --> I
```

### 18.3 Publisher Behavior

The publisher uses:

- Periodic pending-event retrieval.
- Bounded batches.
- Row-level locking.
- SKIP LOCKED.
- Acknowledged Kafka publication.
- Retry scheduling.
- Published-state tracking.

Pending lifecycle event ordering is preserved
for the same topic and key.

### 18.4 Delivery Guarantees

A publisher crash after Kafka acknowledgement
but before updating the outbox record may
cause repeated publication.

The Response Service must therefore remain
idempotent.

### 18.5 Requirement Alignment

The submission API does not write directly to
final response or result tables.

The outbox temporarily stores validated
submission event payloads.

HTTP 202 indicates durable outbox acceptance,
not confirmed Kafka processing.

Because the project brief specifies Kafka-based
submission ingestion, this interpretation remains
subject to mentor approval.

## 19. Response Processing Workflow

```mermaid
sequenceDiagram
    participant P as Participant
    participant S as Session Service
    participant D as PostgreSQL
    participant K as Kafka
    participant R as Response Service
    participant W as WebSocket Gateway

    P->>S: Submit answer
    S->>S: Authenticate and validate
    S->>D: Check membership and poll state
    S->>D: Reserve submission and write outbox
    D-->>S: Commit transaction
    S-->>P: HTTP 202 QUEUED

    S->>K: Publish submission event
    K-->>S: Broker acknowledgement

    K->>R: Deliver event
    R->>R: Validate event and calculate score
    R->>D: Persist response transactionally
    D-->>R: Commit transaction

    R->>K: Publish processing status
    R->>W: Broadcast change notifications
    R->>K: Commit consumer offset

    K->>S: Deliver processing status
    S->>D: Update submission tracking

    W-->>P: Submission processed notification
```

### 19.1 Submission Status

```mermaid
stateDiagram-v2
    [*] --> QUEUED
    QUEUED --> PUBLISHED
    QUEUED --> PROCESSED
    PUBLISHED --> PROCESSED
    QUEUED --> FAILED
    PUBLISHED --> FAILED
```

Status propagation is asynchronous.

A processed status must not be overwritten by
a delayed published status.

### 19.2 Quiz Scoring

Choice-based quiz scoring uses exact answer-set
matching.

For multiple-choice quizzes, the selected set
must match the configured correct-answer set
to receive full points.

Response persistence and selected-option
persistence occur within the same transaction.

## 20. Idempotency and Concurrency

### 20.1 Duplicate Prevention Layers

Duplicate prevention is implemented through:

1. Frontend submission action locking.
2. Atomic submission reservation.
3. Unique submission constraints.
4. Unique final response constraints.
5. Idempotent Kafka consumer processing.

Frontend protection improves usability but is
not the final consistency guarantee.

### 20.2 Submission Reservation

The Session Service enforces uniqueness on:

    poll_id, participant_id

Concurrent requests cannot create multiple
accepted reservations for the same participant
and poll.

Duplicate submission attempts receive an
appropriate conflict response.

### 20.3 Consumer Idempotency

The final responses table enforces:

- Unique event_id.
- Unique poll_id and participant_id combination.

The consumer attempts insertion using conflict
handling.

If a matching response already exists, the
consumer verifies duplicate identity rather
than creating another response.

### 20.4 Consumer Processing Flow

```mermaid
flowchart TD
    A[Receive Kafka Event]
    B[Validate Event]
    C[Begin Transaction]
    D[Attempt Response Insert]
    E{New Response?}
    F[Persist Options and Score]
    G[Validate Existing Response Identity]
    H[Commit Database Transaction]
    I[Publish Processing Status]
    J[Broadcast Notifications]
    K[Commit Kafka Offset]
    L[Permanent Failure Handling]

    A --> B --> C --> D --> E
    E -->|Yes| F --> H
    E -->|No| G
    G -->|Valid Duplicate| H
    G -->|Unexpected Conflict| L
    H --> I --> J --> K
```

The system provides at-least-once event delivery
with effectively-once response persistence
under the implemented database constraints.

It does not claim globally exactly-once delivery.

### 20.5 Locking Strategy

The consistent locking order is:

1. Session row.
2. Poll row.
3. Dependent operations.
4. Transaction commit.

Submission validation uses shared locks where
appropriate.

Lifecycle changes use conflicting write locks.

This coordinates submission acceptance with
poll closing and session ending.

### 20.6 Poll Closing Consistency

Responses accepted before poll closure remain
eligible for asynchronous processing.

New submissions after closure are rejected.

The final consumer does not reject a previously
accepted submission solely because the poll
closed before processing completed.

## 21. Retry and Dead Letter Queue

### 21.1 Failure Classification

| Failure Type | Handling |
|---|---|
| Invalid event contract | DLQ handling |
| Permanent business failure | DLQ and failure status |
| Temporary database failure | Retry handling |
| Temporary processing failure | Retry handling |
| Duplicate valid event | Idempotent processing |

### 21.2 Retry Configuration

Transient processing retry delays:

- First retry: 1 second.
- Second retry: 2 seconds.
- Third retry: 4 seconds.

Retry publication and offset management are
coordinated to reduce event loss.

### 21.3 Retry Exhaustion Limitation

The current exhausted transient-retry path
throws without committing the failed offset.

Automatic DLQ routing for all exhausted
transient failures is not established.

This limitation is retained explicitly rather
than claiming complete retry exhaustion handling.

### 21.4 Dead Letter Queue

Topic:

    poll.response.dlq.v1

The DLQ supports diagnostic handling of invalid
and permanently failed events.

A dedicated operational DLQ replay interface
is not implemented.

### 21.5 Offset Management

The consumer commits offsets only after the
required durable processing operations.

If processing fails before offset commitment,
Kafka may deliver the event again.

Idempotent database processing protects against
duplicate final responses.

## 22. Real-Time WebSocket Architecture

### 22.1 Gateway

The Response Service hosts the Socket.IO gateway.

The gateway uses WebSocket-only transport.

### 22.2 Components

| Component | Responsibility |
|---|---|
| SecureIoAdapter | Origin and transport restrictions |
| SocketAuthService | JWT verification |
| RoomAuthorizationService | Resource authorization |
| RealtimeGateway | Connection and room management |
| RealtimeBroadcastService | Targeted notifications |
| LifecycleConsumerService | Lifecycle event broadcasting |
| ResponseConsumerService | Response processing notifications |

### 22.3 Connection Authentication

The client supplies a JWT through Socket.IO
handshake authentication.

The gateway validates:

- RS256 signature.
- Token expiration.
- Issuer.
- Audience.
- User identifier.
- Supported role.

### 22.4 Room Architecture

| Room | Access |
|---|---|
| session:{sessionId} | Authorized session members |
| host:{sessionId} | Authorized session owner |
| user:{userId} | Authenticated individual user |

Hosts may join owned sessions.

Participants may join live sessions in which
they have existing membership.

ADMIN room access is not enabled.

### 22.5 Client Events

- session:join
- session:leave

### 22.6 Server Events

| Event | Purpose |
|---|---|
| session:updated | Session state changed |
| session:ended | Session ended |
| poll:opened | Poll opened |
| poll:closed | Poll closed |
| results:updated | Result data changed |
| leaderboard:updated | Leaderboard data changed |
| submission:processed | Private successful processing |
| submission:failed | Private processing failure |
| auth:expired | Connection authentication expired |

### 22.7 Notification Strategy

Result and leaderboard events are invalidation
notifications rather than full aggregate payloads.

The frontend retrieves authoritative data through
the corresponding REST APIs.

This avoids sending large result payloads with
every individual submission event.

It does not eliminate the possibility of frequent
API refetches during high event rates.

### 22.8 Reconnection Workflow

```mermaid
flowchart TD
    A[Connection Lost]
    B[Obtain Valid Access Token]
    C[Reconnect WebSocket]
    D[Rejoin Authorized Room]
    E[Refresh Session Snapshot]
    F[Refresh Results and Leaderboard]
    G[Recover Submission Status]
    H[Resume Live Updates]

    A --> B --> C --> D --> E --> F --> G --> H
```

The frontend displays connection status and
supports reconnection.

Lifecycle notifications use a short debounce
window.

Recent event identifiers are retained for
client-side duplicate notification suppression.

Full version-based snapshot reconciliation
remains a potential improvement.

### 22.9 WebSocket Configuration

| Parameter | Value |
|---|---|
| Transport | WebSocket |
| Ping interval | 25000 ms |
| Ping timeout | 20000 ms |
| Maximum HTTP buffer size | 100000 bytes |
| Origin policy | Configured allowlist |

### 22.10 Delivery Limitations

WebSocket notifications are not durable messages.

A disconnected client may miss notifications.

PostgreSQL remains the authoritative source of
application state.

REST snapshot recovery compensates for missed
notifications.

## 23. Backend Module Organization

Each NestJS service uses modular organization.

Representative structure:

```text
src/
  common/
    decorators/
    filters/
    guards/
  config/
  database/
    migrations/
    seeds/
  feature-modules/
  app.module.ts
  main.ts
```

Feature directory names differ according to
service responsibilities.

### 23.1 Component Responsibilities

| Component | Responsibility |
|---|---|
| Module | Dependency registration |
| Controller | HTTP request handling |
| Service | Business logic |
| DTO | Input and output contracts |
| Entity | Persistent data mapping |
| Guard | Authentication and authorization |
| Filter | Consistent exception handling |
| Producer | Kafka publication |
| Consumer | Asynchronous event processing |
| Gateway | WebSocket communication |

Controllers delegate business operations to
services.

Business validation and transaction management
are kept outside HTTP controllers.

### 23.2 Request Processing

```mermaid
flowchart TD
    A[HTTP Request]
    B[Security Middleware]
    C[Authentication Guard]
    D[Authorization and Rate Limiting]
    E[DTO Validation]
    F[Controller]
    G[Business Service]
    H[Database or Kafka Operation]
    I[HTTP Response]

    A --> B --> C --> D --> E --> F --> G --> H --> I
```

The exact guard sequence depends on endpoint
configuration.

## 24. REST API Design

Business APIs use the following prefix:

    /api/v1

### 24.1 Auth Service

| Method | Endpoint |
|---|---|
| POST | /api/v1/auth/register |
| POST | /api/v1/auth/login |
| GET | /api/v1/auth/me |
| POST | /api/v1/auth/refresh |
| POST | /api/v1/auth/logout |

### 24.2 Session Service

| Method | Endpoint |
|---|---|
| POST | /api/v1/sessions |
| GET | /api/v1/sessions |
| GET | /api/v1/sessions/:id |
| PATCH | /api/v1/sessions/:id |
| DELETE | /api/v1/sessions/:id |
| POST | /api/v1/sessions/:id/start |
| POST | /api/v1/sessions/:id/end |
| POST | /api/v1/sessions/join |
| GET | /api/v1/sessions/:id/state |

### 24.3 Poll Management

| Method | Endpoint |
|---|---|
| POST | /api/v1/sessions/:id/polls |
| GET | /api/v1/sessions/:id/polls |
| GET | /api/v1/polls/:id |
| PATCH | /api/v1/polls/:id |
| DELETE | /api/v1/polls/:id |
| POST | /api/v1/polls/:id/open |
| POST | /api/v1/polls/:id/close |

### 24.4 Submission Management

| Method | Endpoint |
|---|---|
| POST | /api/v1/polls/:id/responses |
| GET | /api/v1/submissions/:id/status |

### 24.5 Response Service

| Method | Endpoint |
|---|---|
| GET | /api/v1/polls/:id/results |
| GET | /api/v1/polls/:id/analytics |
| GET | /api/v1/sessions/:id/analytics |
| GET | /api/v1/sessions/:id/leaderboard |

CSV generation is implemented in the frontend
using authorized analytics data.

The previously proposed dedicated export
endpoint is not assumed to be implemented.

### 24.6 API Documentation

| Service | Swagger URL |
|---|---|
| Auth | http://localhost:3001/docs |
| Session | http://localhost:3002/docs |
| Response | http://localhost:3003/docs |

Each service also exposes its OpenAPI JSON
through /docs-json.

The final exported OpenAPI specifications are
the authoritative endpoint inventory.

## 25. Error Handling

A global NestJS exception filter provides
consistent HTTP error responses.

Illustrative response:

```json
{
  "statusCode": 409,
  "errorCode": "DUPLICATE_SUBMISSION",
  "message": "A response has already been submitted.",
  "timestamp": "2026-12-17T08:00:00.000Z",
  "path": "/api/v1/polls/poll-id/responses",
  "requestId": "request-id"
}
```

Exact error codes and messages are defined
by the implemented endpoint contracts.

### 25.1 HTTP Status Codes

| Status | Meaning |
|---|---|
| 200 | Successful operation |
| 201 | Resource created |
| 202 | Submission accepted for processing |
| 204 | Successful operation without response body |
| 400 | Invalid request |
| 401 | Authentication failure |
| 403 | Authorization failure |
| 404 | Resource not found |
| 409 | Conflict or duplicate |
| 429 | Rate limit exceeded |
| 500 | Unexpected internal failure |
| 503 | Dependency unavailable or not ready |

Internal stack traces, credentials, and
sensitive authentication information must not
be exposed through public error responses.

## 26. Frontend Architecture

### 26.1 Technology

The frontend uses:

- React.
- TypeScript.
- Vite.
- Tailwind CSS.
- React Router.
- TanStack Query.
- Axios.
- React Hook Form.
- Zod.
- Socket.IO Client.
- Recharts.

### 26.2 Logical Organization

```text
frontend/src/
  api/
  components/
  config/
  constants/
  features/
  hooks/
  layouts/
  lib/
  pages/
  routes/
  types/
  utils/
  App.tsx
  main.tsx
```

This represents the logical organization rather
than an exhaustive physical directory inventory.

### 26.3 Frontend Data Flow

```mermaid
flowchart TD
    A[React UI]
    B[Feature Hooks]
    C[TanStack Query]
    D[Typed API Functions]
    E[Axios API Client]
    F[Backend Services]
    G[WebSocket Events]
    H[Query Invalidation]

    A --> B --> C --> D --> E --> F
    F --> G --> H --> C
    C --> A
```

### 26.4 State Management

Authentication state is maintained through the
authentication context.

Server state is maintained using TanStack Query.

Local component state manages:

- Form interactions.
- Dialog visibility.
- Selected polls.
- Active tabs.
- Temporary UI state.

This separation avoids unnecessarily duplicating
server data in global client state.

### 26.5 Host Features

- Host dashboard.
- Session creation.
- Session editing.
- Session lifecycle controls.
- Poll and quiz builder.
- Poll management.
- Live result visualization.
- Leaderboard.
- Poll analytics.
- Session analytics.
- CSV export.

### 26.6 Participant Features

- Registration and login.
- Join-code entry.
- Live session arena.
- Single-choice submission.
- Multiple-choice submission.
- Rating submission.
- Short-text submission.
- Submission processing status.
- Eligible results.
- Leaderboard.
- Connection status.

### 26.7 Responsive Design

The frontend uses the LivePoll visual identity.

Design characteristics include:

- Responsive layouts.
- Mobile-friendly navigation.
- Reusable UI components.
- Clear action hierarchy.
- Loading states.
- Empty states.
- Error states.
- Connection indicators.

Full accessibility compliance and exhaustive
device coverage have not been independently
verified.

### 26.8 API Request Optimization

Frontend request management includes:

- Query caching.
- Query-key-based invalidation.
- Shared server-state queries.
- Controlled retries.
- No continuous polling intervals.
- Mutation action locking.
- WebSocket-triggered updates.

High-frequency result invalidation remains
an optimization opportunity.

### 26.9 Submission State

The frontend distinguishes:

- QUEUED.
- PUBLISHED.
- PROCESSED.
- FAILED.

An accepted submission is not immediately
represented as a processed response.

Submission identifiers are retained locally
to support status recovery.

Cross-device submission status recovery remains
limited.

## 27. Analytics and Aggregation

### 27.1 Poll Results

Poll results include:

- Total responses.
- Eligible participants.
- Participation rate.
- Option vote counts.
- Option percentages.
- Rating distribution.
- Average rating where applicable.

### 27.2 Participation Rate

Poll participation rate:

    total responses / eligible participants * 100

For closed polls, eligibility uses the relevant
poll closure cutoff.

Participants joining after closure must not
incorrectly reduce the historical participation
rate.

Zero eligible participants are handled without
division-by-zero errors.

### 27.3 Multiple-Choice Percentages

Each option percentage uses the total number
of responding participants as its denominator.

Because one participant may select multiple
options, the sum of option percentages may
exceed 100 percent.

### 27.4 Leaderboard

Leaderboard calculations include:

- Total score.
- Attempted questions.
- Correct answers.
- Average response time.
- Participant rank.

DENSE_RANK is used for score-based ranking.

Additional ordering provides stable presentation
when participants have equal scores.

Participants cannot use the leaderboard to
retrieve open quiz answer information.

### 27.5 Poll Analytics

Detailed host analytics include:

- Response totals.
- Participation statistics.
- Unanswered participant counts.
- Response-time statistics.
- Quiz accuracy.
- Score statistics.
- Short-text length statistics.

### 27.6 Session Analytics

Session analytics include:

- Total participants.
- Poll statistics.
- Weighted participation.
- Quiz statistics.
- Top scorers.
- Filtered and paginated poll analytics.

Session participation uses total responses
relative to total eligible response opportunities.

### 27.7 Analytics Filters

Supported filters include:

- Poll type.
- Poll status.
- Date range.
- Pagination.
- Top scorer limit.

### 27.8 Consistent Snapshots

Related analytics queries use REPEATABLE READ
transactions where appropriate.

This provides a consistent database snapshot
across multiple queries within one API request.

### 27.9 CSV Export

The frontend retrieves authorized analytics
data and generates downloadable CSV files.

CSV generation includes:

- Header mapping.
- Proper field escaping.
- Formula-injection protection.
- UTF-8 encoding.
- Filtered data retrieval.
- Paginated data collection where required.

CSV export does not require direct database
access from the browser.

### 27.10 Aggregation Strategy

Analytics are calculated using PostgreSQL
aggregation queries.

Results are not recalculated within the
participant submission API.

A dedicated pre-aggregation store is not
implemented.

Frequent analytics reads still incur SQL
aggregation costs.

## 28. Performance Optimization

### 28.1 Optimization Approach

Performance changes are selected using measured
bottlenecks rather than introducing additional
infrastructure without evidence.

### 28.2 SQL Benchmark Dataset

| Parameter | Value |
|---|---:|
| Participants | 2000 |
| Polls | 50 |
| Responses | 100000 |
| Response options | 20000 |
| Measured SQL executions | 240 |

The benchmark used synthetic data in an
isolated PostgreSQL test environment.

### 28.3 Implemented SQL Optimizations

- Native enum comparisons.
- Reuse of participant eligibility cutoffs.
- Participant-level aggregation.
- Reduced intermediate joins.
- Pagination-aware calculations.
- Reduced temporary storage usage.

### 28.4 Average Execution Latency

| Query | Before ms | After ms | Reduction |
|---|---:|---:|---:|
| Session summary | 424.036 | 310.007 | 26.89% |
| Rating analytics | 244.340 | 139.044 | 43.09% |
| Quiz analytics | 58.606 | 49.608 | 15.35% |
| Poll analytics | 37.204 | 30.173 | 18.90% |
| Poll analytics page 2 | 39.449 | 32.145 | 18.52% |
| Top scorers | 38.004 | 39.406 | -3.69% |

### 28.5 P95 Execution Latency

| Query | Before ms | After ms |
|---|---:|---:|
| Session summary | 632.168 | 471.720 |
| Rating analytics | 334.414 | 165.705 |
| Quiz analytics | 71.022 | 56.638 |
| Poll analytics | 42.874 | 32.739 |
| Poll analytics page 2 | 49.969 | 40.225 |
| Top scorers | 45.688 | 49.035 |

### 28.6 Benchmark Findings

Five of six measured scenarios improved.

The maximum observed average latency reduction
was 43.09 percent.

The maximum observed P95 latency reduction
was approximately 50.45 percent.

Top scorer query performance regressed slightly.

This regression is explicitly retained in
the performance report.

### 28.7 Optimization Boundaries

The SQL optimization did not introduce:

- Additional indexes.
- Redis.
- Global database memory configuration changes.
- Dedicated pre-aggregation infrastructure.

These measurements represent SQL execution
latency rather than complete HTTP request
latency.

See analytics-performance-report.md for details.

## 29. Load Testing

### 29.1 Tool

k6 is used for concurrent submission testing.

### 29.2 Test Scenario

The workload uses:

- 250 virtual participants.
- Authenticated participant accounts.
- Existing session membership.
- A live poll.
- Synchronized submission attempts.
- One response attempt per participant.

### 29.3 Configured Thresholds

- P95 HTTP latency below 500 milliseconds.
- HTTP request failure rate below 1 percent.

These are project benchmark thresholds, not
explicitly specified numerical latency targets
from the original brief.

### 29.4 Observed Results

| Metric | First Run | Second Run |
|---|---:|---:|
| Participants | 250 | 250 |
| Accepted submissions | 0 | 250 |
| Rejected submissions | 250 | 0 |
| Average HTTP latency | 633.82 ms | 816.67 ms |
| P95 HTTP latency | 1056.40 ms | 1442.66 ms |
| P99 HTTP latency | 1095.09 ms | 1501.51 ms |
| HTTP failure rate | 100% | 0% |
| Overall request rate | 22.31/s | 21.55/s |

Overall request rate includes the synchronized
waiting period and is not peak submission
throughput.

### 29.5 Persistence Verification

Following the second workload:

| Metric | Observed |
|---|---:|
| Persisted responses | 250 |
| Unique participants | 250 |
| Unique events | 250 |
| Duplicate responses | 0 |
| Processed submission records | 250 |

This demonstrates successful response processing
for the measured second-run workload.

It does not establish performance for every
possible concurrency scenario.

### 29.6 Optimization Experiment

The second workload included experimental
connection-pool and submission SQL changes.

The latency target was not achieved.

Because the first and second runs had different
acceptance outcomes, they are not a controlled
before-and-after latency comparison.

The experimental changes were reverted.

A new successful 250-participant benchmark on
the reverted final implementation has not
been recorded.

### 29.7 Load Test Conclusion

A 250-participant workload was successfully
accepted and persisted during the second run.

However:

- The P95 latency target was not achieved.
- The final reverted implementation has not
  been benchmarked successfully at this scale.
- Duplicate replay and consumer recovery
  evidence remains incomplete.
- Production-scale capacity is not established.

These limitations are documented rather than
reporting the entire load test as passed.

## 30. Security Architecture

### 30.1 Authentication Security

- bcrypt password hashing.
- RS256 access tokens.
- Restricted private signing key.
- Short-lived JWT access tokens.
- Hashed refresh token storage.
- Refresh token rotation.
- Refresh token family revocation.
- HttpOnly refresh cookies.
- Trusted-origin checks for refresh and logout.

### 30.2 Authorization Security

- Role-based guards.
- Host ownership checks.
- Participant membership checks.
- Poll lifecycle validation.
- Restricted analytics access.
- WebSocket room authorization.
- Participant-safe response DTOs.

### 30.3 Input Security

- DTO validation.
- Runtime event validation.
- Unknown-field rejection.
- Parameterized SQL queries.
- Answer configuration validation.
- UUID validation.
- Pagination bounds.

### 30.4 Infrastructure Security

- Environment-based configuration.
- Separate database roles.
- Restricted schema permissions.
- Localhost-bound development ports.
- Git exclusion of sensitive configuration.
- Non-root backend runtime containers.
- Configured CORS policies.
- Helmet security headers.

### 30.5 Rate Limiting

Rate limiting protects authentication and
business endpoints.

Representative local defaults:

| Configuration | Value |
|---|---:|
| General rate-limit window | 60000 ms |
| General request limit | 100 |
| Login request limit | 5 |
| Registration request limit | 5 |
| Session join request limit | 10 |

Limits are configurable.

Temporary load-test overrides must not remain
enabled in normal runtime configuration.

The current throttling storage is in-memory.

### 30.6 Secret Management

The following must not be committed:

- Actual .env files containing secrets.
- Private RSA signing keys.
- Database passwords.
- Access tokens.
- Refresh tokens.
- Load-test participant credentials.
- Token-containing test data.

Environment example files contain placeholders
and non-sensitive configuration.

### 30.7 Security Limitations

- Production HTTPS is not verified.
- Immediate JWT access token revocation is absent.
- Distributed rate limiting is not implemented.
- Automated refresh token security coverage
  remains incomplete.
- Reverse-proxy-aware rate limiting requires review.
- Full penetration testing has not been performed.

## 31. Failure Handling and Recovery

| Failure | Implemented or Intended Handling |
|---|---|
| Kafka unavailable | Retain pending outbox events |
| Outbox publication failure | Retry publication |
| Consumer unavailable | Resume retained Kafka events |
| Duplicate Kafka event | Idempotent persistence |
| Concurrent duplicate submission | Unique reservation constraint |
| PostgreSQL unavailable | Dependency readiness failure |
| Invalid event | DLQ handling |
| Permanent processing failure | DLQ and failure status |
| Transient processing failure | Retry handling |
| WebSocket disconnected | Reconnect and recover snapshots |
| Access token expires | Automatic renewal |
| Refresh token invalid | Require authentication |
| Service restart | Recover durable database and Kafka state |

These describe the implemented recovery mechanisms
or intended behavior under the relevant failure.

Complete end-to-end outage verification is not
established for every scenario.

### 31.1 Kafka Unavailability

Pending outbox events remain in PostgreSQL until
publication succeeds.

A queued submission is not represented as a
processed response.

### 31.2 Consumer Unavailability

Kafka retains published events according to its
configured retention policy.

The consumer can resume processing from its
committed offsets after restart.

Retained consumer restart verification evidence
remains incomplete.

### 31.3 WebSocket Unavailability

Durable response processing does not depend
on successful client notification delivery.

Clients recover current state through REST
after reconnecting.

## 32. Health Checks and Observability

### 32.1 Health Endpoints

Each backend service exposes:

| Endpoint | Purpose |
|---|---|
| GET /health/live | Application liveness |
| GET /health/ready | Dependency readiness |

Database readiness uses NestJS Terminus and
database connectivity checks.

Historical testing confirmed HTTP 503 readiness
responses during PostgreSQL unavailability.

### 32.2 Structured Error Information

Error handling includes relevant information
such as:

- Request identifier.
- Timestamp.
- HTTP status.
- Request path.
- Error classification.

Sensitive credentials and token values must
not be included in logs.

### 32.3 Operational Metrics

Important metrics include:

- HTTP request rate.
- HTTP error rate.
- P95 and P99 latency.
- Kafka consumer lag.
- Pending outbox count.
- Retry count.
- DLQ count.
- Submission processing latency.
- Active WebSocket connections.
- Submission-to-result latency.

Not all metrics are currently exported to a
dedicated monitoring platform.

## 33. Testing Strategy

The project uses a combination of:

- Unit testing.
- API integration testing.
- End-to-end testing.
- Database constraint testing.
- Authorization testing.
- Concurrent submission testing.
- Kafka integration testing.
- WebSocket integration testing.
- Manual frontend testing.
- SQL benchmarking.
- k6 load testing.

### 33.1 Historical Verification Evidence

| Category | Recorded Result |
|---|---|
| Auth unit tests | 83 passed |
| Auth E2E tests | 120 passed |
| Kafka smoke tests | 5 passed |
| Submission integration | 22 passed |
| WebSocket script checks | 32 passed |
| Analytics checks | 150 passed |
| SQL benchmark executions | 240 |
| Successful second-run load persistence | 250 responses |

These are historical results from different
implementation phases.

They must not be added together and presented
as a single final regression execution.

### 33.2 Critical Verification Gaps

- Dedicated refresh token security tests.
- Final duplicate Kafka replay evidence.
- Consumer restart recovery evidence.
- Transient retry exhaustion behavior.
- Final reverted-code concurrency benchmark.
- Clean-environment deployment verification.
- Final integrated regression coverage.

Detailed expected and actual outcomes are
maintained in testing-performance-report.md.

## 34. Docker Deployment Architecture

### 34.1 Deployment Overview

Docker Compose orchestrates the application
services and infrastructure.

```mermaid
flowchart TD
    B[Browser localhost 8080]
    F[Frontend Nginx]

    A[Auth Service]
    S[Session Service]
    R[Response Service]

    P[(PostgreSQL)]
    K[Kafka]

    AM[Auth Migration]
    SM[Session Migration]
    RM[Response Migration]
    KI[Kafka Initialization]

    B --> F
    F --> A
    F --> S
    F --> R

    A --> P
    S --> P
    R --> P

    S --> K
    K --> R
    R --> K

    P --> AM --> SM --> RM
    K --> KI
```

### 34.2 Long-Running Containers

| Component | Host Port |
|---|---:|
| Frontend Nginx | 8080 |
| Auth Service | 3001 |
| Session Service | 3002 |
| Response Service | 3003 |
| PostgreSQL | 5432 |
| Kafka | 9092 |

The local Vite development server uses port 5173.

### 34.3 Initialization Services

- auth-migrate.
- session-migrate.
- response-migrate.
- kafka-init.

Migration services execute database migrations
in dependency order.

Kafka initialization creates required business
topics.

These containers are expected to exit after
successful initialization.

### 34.4 Persistent Storage

Docker named volumes retain:

- PostgreSQL database data.
- Kafka broker data.

Removing these volumes deletes persisted
development data.

The command docker compose down -v must not
be used unless data deletion is intentional.

### 34.5 Nginx Reverse Proxy

Nginx serves the built React application and
routes backend requests.

| Frontend Path | Destination |
|---|---|
| /gateway/auth/ | Auth Service |
| /gateway/session/ | Session Service |
| /gateway/response/ | Response Service |
| /socket.io/ | Response Service WebSocket |

The proxy supports WebSocket upgrade requests.

React client-side routes use SPA fallback.

### 34.6 Startup

After configuring required environment files,
database credentials, and RSA keys:

```bash
docker compose up -d --build
```

Inspect container status:

```bash
docker compose ps -a
```

Application URL:

    http://localhost:8080

### 34.7 Latest Verified Deployment

The integrated deployment on December 17, 2026
reported:

- Six healthy long-running containers.
- Four initialization containers exited with code 0.
- Successful backend and frontend image builds.
- Successful refresh token migration verification.

This verification used an existing development
environment.

A fully clean deployment from a fresh clone and
empty database volume remains to be verified.

## 35. Environment Configuration

### 35.1 Database Variables

- DB_HOST
- DB_PORT
- DB_NAME
- DB_USERNAME
- DB_PASSWORD
- DB_SCHEMA

### 35.2 Authentication Variables

- JWT_PRIVATE_KEY_PATH
- JWT_PUBLIC_KEY_PATH
- JWT_ACCESS_TOKEN_TTL
- JWT_ISSUER
- JWT_AUDIENCE

Refresh token lifetime and cookie settings are
defined in the Auth Service refresh configuration.

Exact variable names are maintained in the
corresponding environment example files.

### 35.3 Kafka Variables

- KAFKA_BROKERS
- KAFKA_CLIENT_ID
- KAFKA_CONSUMER_GROUP_ID

Additional consumer group and timeout settings
are defined in service configuration.

### 35.4 WebSocket Variables

- WS_ALLOWED_ORIGINS
- WS_PING_INTERVAL
- WS_PING_TIMEOUT
- WS_MAX_HTTP_BUFFER_SIZE

### 35.5 Frontend Variables

- VITE_APP_NAME
- VITE_AUTH_API_URL
- VITE_SESSION_API_URL
- VITE_RESPONSE_API_URL
- VITE_SOCKET_URL
- VITE_API_TIMEOUT

The Docker frontend uses reverse proxy paths
for API access.

The development frontend can use direct local
service URLs.

No actual credentials are included in this
architecture document.

## 36. Repository Structure

```text
real-time-live-polling-platform/
  services/
    auth-service/
    session-service/
    response-service/
  frontend/
  database/
    init/
  docs/
    openapi/
    architecture.md
    requirements.md
    user-stories.md
    database-design.md
    authentication-design.md
    auth-session-persistence.md
    session-management-design.md
    poll-management-design.md
    kafka-integration-design.md
    realtime-websocket-design.md
    analytics-design.md
    analytics-performance-report.md
    frontend-design.md
    load-testing-report.md
    deployment-guide.md
    testing-performance-report.md
    ai-utilization-report.md
  scripts/
  load-tests/
  postman/
  compose.yaml
  .env.example
  .gitignore
  AI_LOG.md
  README.md
```

This is the intended final repository organization.

The final deliverables audit verifies the
presence and correctness of required files.

## 37. Architecture Decision Records

| ID | Decision | Benefit | Trade-off |
|---|---|---|---|
| ADR-01 | Three backend services | Clear responsibilities | Distributed complexity |
| ADR-02 | PostgreSQL | Relational integrity | Shared database dependency |
| ADR-03 | Separate schemas | Logical ownership | Cross-schema coupling |
| ADR-04 | Kafka | Asynchronous processing | Eventual consistency |
| ADR-05 | Transactional outbox | Durable acceptance | Additional storage and publisher |
| ADR-06 | Composite partition key | Workload distribution | No global ordering |
| ADR-07 | Unique constraints | Duplicate prevention | Index maintenance cost |
| ADR-08 | Pessimistic locking | Lifecycle consistency | Lock contention |
| ADR-09 | RS256 | Separate signing authority | Key management |
| ADR-10 | Refresh token rotation | Session continuity | Rotation complexity |
| ADR-11 | Socket.IO | Real-time communication | Connection management |
| ADR-12 | REST snapshot recovery | Authoritative state | Additional recovery requests |
| ADR-13 | SQL aggregation | Reduced infrastructure | Query execution cost |
| ADR-14 | No initial Redis | Simpler deployment | Limited distributed coordination |
| ADR-15 | TanStack Query | Server-state management | Invalidation complexity |
| ADR-16 | Nginx reverse proxy | Unified frontend access | Proxy configuration |
| ADR-17 | Docker Compose | Reproducible local environment | Limited production orchestration |

### 37.1 Rejected or Deferred Alternatives

Direct synchronous response persistence:

Rejected because it couples submission
acceptance with final response processing.

Long-lived JWT access tokens:

Rejected as the primary session persistence
solution because they increase the access
token exposure window.

Continuous frontend polling:

Rejected because it generates repeated requests
even when no relevant state changes occur.

Immediate Redis introduction:

Deferred because measured SQL optimization
provided improvements without another service.

Production Kafka clustering:

Deferred because the internship evaluation
environment uses a local single-broker setup.

## 38. Known Limitations

### 38.1 Performance

- The P95 load-test threshold was not achieved.
- The reverted final submission implementation
  has no retained successful 250-user benchmark.
- High-frequency result invalidations may
  generate excessive analytics requests.
- Top scorer SQL performance showed a regression.

### 38.2 Infrastructure

- Single PostgreSQL instance.
- Single Kafka broker.
- Replication factor one.
- Single-instance WebSocket coordination.
- No production disaster recovery setup.
- Clean-clone deployment verification pending.

### 38.3 Reliability

- Complete consumer restart evidence is pending.
- Kafka replay consumption evidence is incomplete.
- Transient retry exhaustion handling is incomplete.
- WebSocket notifications are not durable.
- Full snapshot version reconciliation is absent.

### 38.4 Security

- Production HTTPS verification is pending.
- Dedicated refresh token security tests are pending.
- Strict refresh reuse detection may affect
  overlapping legitimate requests.
- Cross-tab authentication coordination depends
  partly on browser capabilities.
- Immediate access token revocation is absent.
- Distributed rate limiting is not implemented.

### 38.5 Functional and Requirement Boundaries

- Administrative permissions require clarification.
- Host provisioning policy requires clarification.
- Transactional outbox interpretation requires
  mentor confirmation.
- Cross-device submission recovery is limited.
- Complete accessibility verification is pending.

These limitations must remain visible during
technical evaluation.

## 39. Future Enhancements

Potential improvements include:

- Multi-broker Kafka deployment.
- Horizontal service scaling.
- Redis-backed Socket.IO coordination.
- Distributed rate limiting.
- Evidence-based analytics caching.
- Incremental result aggregation.
- Coalesced result invalidations.
- Improved outbox monitoring.
- Dedicated DLQ inspection and replay tools.
- Stronger snapshot version reconciliation.
- Database backup and recovery automation.
- Separate migration and runtime database roles.
- Production TLS configuration.
- Automated CI/CD.
- Centralized metrics and distributed tracing.
- Additional controlled performance experiments.

Future improvements should be selected according
to measured workload requirements rather than
feature count.

## 40. Part 2 Boundary

Part 2 concerns API optimization of the
production application provided by Tekdi.

It is separate from the LivePoll implementation.

Part 2 requires:

- Production application access.
- Existing API call inventory.
- Duplicate and redundant request identification.
- Payload and latency measurements.
- Evidence-based optimization.
- Before-and-after comparison.
- Regression verification.
- Separate optimization documentation.

Part 2 implementation remains dependent on
Part 1 review, acceptance, and repository access.

The LivePoll SQL optimization experiments are
Part 1 engineering work and must not be
presented as completed Part 2 deliverables.

## 41. Implementation Status

| Area | Status |
|---|---|
| Requirements and architecture | Documented |
| NestJS backend foundation | Implemented |
| PostgreSQL persistence | Implemented |
| JWT authentication | Implemented |
| Refresh token persistence | Implemented |
| Session management | Implemented |
| Poll and quiz management | Implemented |
| Kafka integration | Implemented |
| Transactional outbox | Implemented; approval pending |
| Consumer idempotency | Implemented |
| Retry and DLQ | Implemented with limitations |
| WebSocket communication | Implemented |
| Poll results | Implemented |
| Leaderboard | Implemented |
| Analytics | Implemented |
| CSV export | Implemented in frontend |
| React frontend | Implemented |
| Docker deployment | Verified in existing environment |
| SQL performance optimization | Benchmarked |
| 250-participant load test | Executed; latency threshold unmet |
| Final regression verification | Incomplete |
| Final OpenAPI export | Pending final audit |
| Mentor acceptance | Pending |
| Part 2 | Awaiting repository access |

## 42. Documentation References

### Requirements

- [Requirements](requirements.md)
- [User Stories](user-stories.md)

### Backend and Database

- [Database Design](database-design.md)
- [Authentication Design](authentication-design.md)
- [Authentication Session Persistence](auth-session-persistence.md)
- [Session Management Design](session-management-design.md)
- [Poll Management Design](poll-management-design.md)
- [Kafka Integration Design](kafka-integration-design.md)
- [Realtime WebSocket Design](realtime-websocket-design.md)

### Frontend and Analytics

- [Frontend Design](frontend-design.md)
- [Analytics Design](analytics-design.md)
- [Analytics Performance Report](analytics-performance-report.md)

### Testing and Deployment

- [Testing and Performance Report](testing-performance-report.md)
- [Load Testing Report](load-testing-report.md)
- [Deployment Guide](deployment-guide.md)

### Responsible AI Usage

- [AI Utilization Report](ai-utilization-report.md)
- [AI Utilization Log](../AI_LOG.md)

### Repository Documentation

- [README](../README.md)

## 43. Conclusion

The Real-Time Live Polling & Feedback Platform
implements a service-oriented and event-driven
architecture using NestJS, PostgreSQL, Kafka,
React, and Socket.IO.

The architecture separates authentication,
session management, and asynchronous response
processing into independently runnable services.

Database transactions and unique constraints
provide consistency and duplicate protection.

Kafka decouples submission acceptance from
final response processing.

WebSocket notifications and REST snapshot
recovery support interactive client experiences.

The refresh token mechanism addresses a practical
authentication continuity issue identified during
manual testing.

Measured SQL optimization improved five of six
benchmark scenarios.

A 250-participant workload was successfully
persisted during the second load-test run,
although the latency target was not achieved.

The implementation demonstrates practical
full-stack engineering, event-driven design,
database consistency, performance analysis,
and documented architectural trade-offs.

Remaining verification gaps and production
limitations are explicitly documented.

Final acceptance remains subject to mentor
review and evaluation.

---

Prepared by Aniket Gosavi

Full-Stack Engineer Intern

Tekdi Technologies

Document Version: 2.0

December 17, 2026
