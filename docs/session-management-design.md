# Session Management — Technical Design

**Project:** Real-Time Live Polling & Feedback Platform
**Service:** Session Service
**Author:** Aniket Gosavi
**Date:** 11 December 2026
**Branch:** `feat/session-management`

## 1. Introduction

The Session Service manages session creation, host ownership, session lifecycle, participant membership, and participant state recovery.

It is independently runnable and uses PostgreSQL for persistence and RS256 JWT verification for authentication.

## 2. Implemented Features

- Session CRUD operations.
- Host-specific resource ownership.
- Search, filtering, and pagination.
- Secure join code generation.
- Session lifecycle management.
- Participant joining.
- Idempotent membership creation.
- Concurrent joining protection.
- Late-joiner support.
- Participant state recovery.
- Role-based authorization.
- Request validation and rate limiting.
- CORS and HTTP security headers.
- Swagger API documentation.

## 3. Technology Stack

| Technology | Purpose |
|---|---|
| NestJS | Backend framework |
| TypeScript | Type safety |
| PostgreSQL | Persistent storage |
| TypeORM | Database access and transactions |
| Passport JWT | Authentication |
| RS256 | Asymmetric token verification |
| Class Validator | DTO validation |
| NestJS Throttler | Rate limiting |
| Helmet | HTTP security headers |
| Swagger | API documentation |
| Jest | Unit testing |

## 4. Service Architecture

```mermaid
flowchart TD
    Client[Client Application] --> Guards[Authentication and Authorization Guards]
    Guards --> RateLimit[User Rate Limiting]
    RateLimit --> Controller[Sessions Controller]
    Controller --> Service[Sessions Service]
    Controller --> Joining[Session Joining Service]
    Service --> ORM[TypeORM]
    Joining --> ORM
    ORM --> DB[(PostgreSQL)]
```

Controllers handle HTTP requests. Business logic, database transactions, and lifecycle validation are implemented within services.

## 5. Module Structure

```text
src/
├── auth/
│   ├── decorators/
│   ├── enums/
│   ├── guards/
│   ├── interfaces/
│   ├── strategies/
│   └── auth.module.ts
├── common/
│   ├── filters/
│   ├── guards/
│   └── configure-app.ts
├── config/
│   ├── database.config.ts
│   ├── jwt.config.ts
│   └── security.config.ts
├── sessions/
│   ├── dto/
│   ├── entities/
│   ├── enums/
│   ├── utils/
│   ├── sessions.controller.ts
│   ├── sessions.service.ts
│   ├── session-joining.service.ts
│   └── sessions.module.ts
├── polls/
├── options/
├── session-participants/
├── database/
├── health/
├── app.module.ts
└── main.ts
```

## 6. Session Lifecycle

```mermaid
stateDiagram-v2
    [*] --> DRAFT
    DRAFT --> LIVE: Host starts session
    LIVE --> ENDED: Host ends session
```

### DRAFT

- Session metadata can be updated.
- Session can be deleted subject to database constraints.
- Participants cannot join.

### LIVE

- Participants can join.
- Session metadata cannot be updated.
- Session cannot be deleted.
- Host can end the session.

### ENDED

- New participant joining is rejected.
- Session cannot be restarted.
- Session cannot be updated or deleted.
- Existing participants can retrieve their session state.

Ending a session also closes its open polls within the same database transaction.

## 7. Database Design

The Session Service uses the existing PostgreSQL session schema.

Relevant tables:

- `session.sessions`
- `session.session_participants`
- `session.polls`
- `session.options`

Session ownership is represented by `host_id`.

Participant membership is protected by a composite unique constraint on `session_id` and `participant_id`.

Database synchronization is disabled. Database schema changes are managed through migrations.

## 8. Join Code Generation

Join codes contain six uppercase alphanumeric characters.

The generation alphabet excludes visually ambiguous characters.

Node.js cryptographic random number generation is used instead of `Math.random()`.

A database uniqueness constraint prevents duplicate join codes. Session creation performs bounded retries when a join code collision occurs.

The input validator accepts existing six-character alphanumeric seed codes.

## 9. Authentication and Authorization

The Session Service verifies access tokens using the Auth Service public RSA key.

Token verification includes:

- Signature validation.
- RS256 algorithm enforcement.
- Issuer validation.
- Audience validation.
- Expiration validation.
- User identifier validation.
- Role validation.

The private signing key remains within the Auth Service.

Host and participant identities are extracted from verified JWT claims instead of client-supplied identity fields.

Administrative session permissions remain pending clarification.

## 10. API Endpoints

Base URL: `http://localhost:3002/api/v1`

| Method | Endpoint | Role | Success |
|---|---|---|---|
| POST | `/sessions` | HOST | 201 |
| GET | `/sessions` | HOST | 200 |
| GET | `/sessions/:id` | HOST | 200 |
| PATCH | `/sessions/:id` | HOST | 200 |
| DELETE | `/sessions/:id` | HOST | 204 |
| POST | `/sessions/:id/start` | HOST | 200 |
| POST | `/sessions/:id/end` | HOST | 200 |
| POST | `/sessions/join` | PARTICIPANT | 200 |
| GET | `/sessions/:id/state` | PARTICIPANT | 200 |

## 11. Host Ownership

Session operations are restricted to the authenticated host.

The service uses both the session identifier and host identifier when retrieving owned resources.

Unauthorized access to another host's session returns HTTP 404 to avoid exposing resource existence.

## 12. Search and Pagination

Session listing supports:

- Title and description search.
- Status filtering.
- Page number.
- Page size.

Search parameters are passed through parameterized queries.

Results use deterministic ordering based on creation time and session identifier.

Pagination limits unnecessary data retrieval and response payload size.

## 13. Participant Joining

```mermaid
sequenceDiagram
    participant P as Participant
    participant API as Session Service
    participant DB as PostgreSQL

    P->>API: Submit join code
    API->>API: Validate JWT and role
    API->>API: Normalize join code
    API->>DB: Begin transaction
    API->>DB: Read and lock session
    DB-->>API: Session details
    API->>API: Verify LIVE status
    API->>DB: Insert membership if absent
    API->>DB: Retrieve membership and active polls
    API->>DB: Commit transaction
    API-->>P: Participant-safe session state
```

Joining is permitted only when the session is LIVE.

Repeated joining requests return the existing membership instead of creating duplicate records.

## 14. Concurrency Control

Session lifecycle operations use pessimistic write locks.

Participant joining uses a shared session lock within a database transaction.

Membership insertion uses PostgreSQL `ON CONFLICT DO NOTHING`.

The composite unique constraint prevents duplicate memberships during concurrent requests.

Database constraints provide the final consistency guarantee.

## 15. Late-Joiner Support

Participants joining an existing live session receive the currently open polls.

The response includes participant-safe poll information and available options.

Correct answer indicators are excluded from participant responses.

When no polls are open, the service returns an empty active-poll array.

## 16. Participant State Recovery

The participant state endpoint provides the current session snapshot.

Only existing session members can retrieve this state.

For live sessions, the response includes active polls.

For ended sessions, the response includes the ended session state and an empty active-poll array.

This endpoint will support state recovery after future WebSocket reconnections.

WebSocket communication is not implemented in this development phase.

## 17. Security Configuration

The service implements:

- JWT authentication.
- Role-based authorization.
- Host ownership validation.
- DTO input validation.
- Parameterized database queries.
- CORS origin validation.
- Helmet security headers.
- User-based rate limiting.
- Structured exception responses.

Default local rate limits:

| Configuration | Value |
|---|---|
| General protected session API limit | 100 requests per minute |
| Participant join limit | 10 requests per minute |
| Rate limit window | 60 seconds |

Rate limiting uses in-memory storage. Distributed rate limiting remains a future improvement.

## 18. Error Handling

| Status | Purpose |
|---|---|
| 400 | Invalid request data |
| 401 | Missing or invalid authentication |
| 403 | Insufficient role permissions |
| 404 | Resource not found or inaccessible |
| 409 | Invalid lifecycle transition or resource conflict |
| 429 | Rate limit exceeded |
| 500 | Unexpected internal error |

Errors use the shared structured exception response format.

## 19. Testing

The regression plan covers:

- Unit testing.
- Session CRUD.
- Session lifecycle.
- Participant joining.
- Concurrent joining.
- Participant state recovery.
- Late-joiner behavior.
- Security and rate limiting.
- Swagger documentation.

The expected regression suite contains 135 test cases.

Confirmed console results and remaining verification details are maintained in `testing-performance-report.md`.

Functional regression tests required temporary rate limit overrides. Security tests must use the original configured limits.

## 20. API Documentation

Swagger UI:

`http://localhost:3002/docs`

OpenAPI JSON:

`http://localhost:3002/docs-json`

The API documentation includes request DTOs, response DTOs, authentication requirements, endpoint descriptions, and relevant HTTP status codes.

## 21. Design Decisions

| Decision | Reason |
|---|---|
| Local JWT verification | Avoid remote authentication requests for every API call |
| Database uniqueness constraints | Prevent duplicate records under concurrency |
| Pessimistic locking | Serialize conflicting lifecycle operations |
| Separate joining service | Separate membership logic from host management |
| Participant-specific DTOs | Prevent protected information exposure |
| REST state snapshot | Support initial loading and future reconnection |
| Pagination | Limit response size and database retrieval |

## 22. Current Limitations

- Kafka event publishing is not yet integrated with session lifecycle operations.
- Real-time WebSocket communication is not yet implemented.
- Poll and quiz management will be implemented in the next development phase.
- Rate limiting currently uses in-memory storage.
- Administrative session permissions require clarification.
- Functional regression scripts use the development database.
- Some test fixtures require cleanup.
- Join code collision handling should be reviewed against the actual database constraint name.
- JWT role changes may remain effective in existing tokens until token expiration.
- High-concurrency load testing has not yet been performed.

## 23. Next Development Phase

The next phase will implement Poll and Quiz Management, including:

- Single-choice polls.
- Multiple-choice polls.
- Rating polls.
- Short-text polls.
- Quiz correct answers and points.
- Poll creation and modification.
- Poll opening and closing.
- Host ownership validation.
- Participant-safe poll responses.

## 24. Conclusion

The Session Service establishes the foundation for live polling sessions through controlled lifecycle transitions, authenticated host operations, concurrent participant joining, and participant state recovery.

Kafka-based response processing and real-time communication will build upon this foundation in subsequent development phases.
