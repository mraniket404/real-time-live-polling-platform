
# Poll and Quiz Management — Technical Design

## 1. Introduction

The Poll and Quiz Management module enables hosts to
create, configure, manage, and conduct interactive
polls within their owned sessions.

This module is implemented within the Session Service
of the Real-Time Live Polling and Feedback Platform.

## 2. Objectives

- Support multiple poll types.
- Support quiz configuration and scoring rules.
- Enforce host ownership and role-based authorization.
- Maintain consistent poll lifecycle transitions.
- Prevent invalid poll configurations.
- Protect correct answers from participants.
- Support search, filtering, and pagination.
- Maintain consistency during concurrent operations.

## 3. Technology Stack

| Technology | Purpose |
|---|---|
| NestJS | Backend framework |
| TypeScript | Type-safe implementation |
| PostgreSQL | Persistent storage |
| TypeORM | Database access and transactions |
| class-validator | Request validation |
| class-transformer | DTO transformation |
| Passport JWT | Authentication |
| Swagger | API documentation |
| Jest | Unit testing |
| Node.js | Automated API testing |

## 4. Module Structure

```text
src/polls/
├── dto/
│   ├── create-poll-option.dto.ts
│   ├── create-poll.dto.ts
│   ├── update-poll.dto.ts
│   ├── poll-response.dto.ts
│   ├── poll-query.dto.ts
│   └── paginated-poll-response.dto.ts
├── entities/
│   └── poll.entity.ts
├── enums/
│   ├── poll-type.enum.ts
│   └── poll-status.enum.ts
├── utils/
│   ├── poll-validation.util.ts
│   └── poll-validation.util.spec.ts
├── polls.controller.ts
├── polls.service.ts
└── polls.module.ts
```

## 5. Supported Poll Types

| Type | Description |
|---|---|
| SINGLE_CHOICE | Select one option |
| MULTIPLE_CHOICE | Select multiple options |
| RATING | Select a numeric rating |
| SHORT_TEXT | Submit a text response |

Quiz functionality is represented through the isQuiz
property rather than introducing a separate poll type.

## 6. Business Validation Rules

### General Rules

- Question length: 3 to 500 characters.
- Option text length: 1 to 200 characters.
- Choice polls require 2 to 10 options.
- Duplicate options are rejected.
- Option comparison is case-insensitive.
- Protected fields cannot be supplied by clients.

### Single Choice

- Requires valid choice options.
- A single-choice quiz requires exactly one
  correct option.

### Multiple Choice

- Requires valid choice options.
- A multiple-choice quiz requires at least one
  correct option.

### Rating

- Requires minimum and maximum rating values.
- Minimum rating must be less than maximum rating.
- Supported rating boundaries are 1 to 10.
- Choice options are not allowed.

### Short Text

- Choice options are not allowed.
- Rating configuration is not allowed.

## 7. Quiz Configuration

Quiz functionality is supported for single-choice
and multiple-choice polls.

Quiz rules:

- isQuiz must be true.
- Points must be between 1 and 100.
- Correct answers must satisfy poll-type rules.
- Normal polls must have zero points.
- Normal polls cannot contain correct answers.

Actual participant scoring will be implemented in
the Response Service.

## 8. Poll Lifecycle

```mermaid
stateDiagram-v2
    [*] --> DRAFT
    DRAFT --> OPEN: Host opens poll
    OPEN --> CLOSED: Host closes poll
    OPEN --> CLOSED: Session ends
    CLOSED --> [*]
```

### DRAFT

- Initial poll status.
- Host can update or delete the poll.
- Poll is not available for participant responses.

### OPEN

- Poll belongs to a live session.
- Poll is visible to eligible participants.
- Poll configuration cannot be modified.

### CLOSED

- Poll no longer accepts new responses.
- Poll configuration remains immutable.
- Poll can be retrieved for historical analysis.

Reopening closed polls is not supported in the
current implementation.

## 9. Session and Poll Lifecycle Relationship

| Session Status | Create | Edit Draft | Open | Close |
|---|---|---|---|---|
| DRAFT | Yes | Yes | No | No |
| LIVE | Yes | Yes | Yes | Yes |
| ENDED | No | No | No | No |

Ending a session automatically closes its open polls.

Historical poll retrieval remains available to the
session owner.

## 10. API Endpoints

Base URL:

http://localhost:3002/api/v1

| Method | Endpoint | Success Status |
|---|---|---|
| POST | /sessions/:id/polls | 201 |
| GET | /sessions/:id/polls | 200 |
| GET | /polls/:id | 200 |
| PATCH | /polls/:id | 200 |
| DELETE | /polls/:id | 204 |
| POST | /polls/:id/open | 200 |
| POST | /polls/:id/close | 200 |

All poll management endpoints require an authenticated
user with the HOST role and appropriate ownership.

## 11. Request Processing Flow

```mermaid
flowchart TD
    A[Host HTTP Request] --> B[JWT Authentication]
    B --> C[Role Authorization]
    C --> D[Rate Limit Guard]
    D --> E[DTO Validation]
    E --> F[Polls Controller]
    F --> G[Polls Service]
    G --> H[Ownership Validation]
    H --> I[Business Validation]
    I --> J[Database Transaction]
    J --> K[PostgreSQL]
    K --> L[Response DTO]
    L --> M[HTTP Response]
```

The controller delegates business operations to the
service layer.

Database entities are explicitly mapped to response
DTOs.

## 12. Database Design

The module uses existing tables within the session
database schema.

### session.polls

Important attributes:

- id
- session_id
- question
- type
- status
- is_quiz
- points
- position
- rating_min
- rating_max
- opened_at
- closed_at
- created_at
- updated_at

### session.options

Important attributes:

- id
- poll_id
- text
- is_correct
- position
- created_at

### Entity Relationships

```mermaid
erDiagram
    SESSIONS ||--o{ POLLS : contains
    POLLS ||--o{ OPTIONS : contains
    POLLS ||--o{ RESPONSES : receives
    OPTIONS ||--o{ RESPONSE_OPTIONS : selected
    RESPONSES ||--o{ RESPONSE_OPTIONS : contains
```

Foreign key constraints maintain referential integrity.

## 13. Transaction Management

Poll creation, updates, deletion, opening, and closing
are performed using database transactions.

READ COMMITTED isolation is used for write operations.

Poll creation and option insertion are performed
within the same transaction.

If an operation fails, its transaction is rolled back.

REPEATABLE READ isolation is used for poll retrieval
to maintain a consistent snapshot across poll and
option queries.

## 14. Concurrency Protection

Write operations follow a consistent locking order:

1. Acquire the session row lock.
2. Acquire the poll row lock when applicable.
3. Validate ownership and lifecycle state.
4. Perform the required database changes.
5. Commit the transaction.

Pessimistic write locks serialize conflicting
operations on the same session.

Poll positions are allocated while holding the
session lock.

This approach reduces race conditions between:

- Concurrent poll creation.
- Concurrent poll opening.
- Concurrent poll closing.
- Poll opening and session ending.
- Poll modification and lifecycle transitions.

The trade-off is reduced write concurrency within
the same session. This must be evaluated during
performance testing.

## 15. Search and Filtering

The poll listing endpoint supports:

| Parameter | Purpose |
|---|---|
| search | Search poll questions |
| type | Filter by poll type |
| status | Filter by lifecycle status |
| isQuiz | Filter quiz or normal polls |
| page | Select page number |
| limit | Select page size |

Search uses case-insensitive literal substring
matching.

Query parameters are passed through parameterized
database queries.

Multiple filters are combined using AND conditions.

## 16. Pagination

Default configuration:

- Page: 1
- Limit: 10
- Maximum limit: 100
- Maximum page number: 100000

Offset-based pagination is implemented using:

offset = (page - 1) * limit

Polls are ordered by position and ID.

Example response:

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

The response includes the total number of matching
records and navigation metadata.

## 17. Query Optimization

Poll listing uses database-level pagination.

Only options associated with the current page of
polls are retrieved.

Options are fetched in a batch using the poll IDs
instead of executing an individual option query
for every poll.

This avoids the conventional N+1 query pattern.

Existing indexes support session-based poll retrieval
and poll-based option retrieval.

Large offsets and substring search may become
expensive as data volume increases.

Cursor-based pagination and additional search
indexes may be evaluated if performance measurements
justify them.

## 18. Security

Security mechanisms include:

- RS256 JWT authentication.
- Host role authorization.
- Session ownership validation.
- Poll ownership validation.
- UUID validation.
- Request DTO validation.
- Protected field rejection.
- Parameterized database queries.
- User-based rate limiting.
- Explicit response mapping.

A host cannot access another host's polls.

Participants cannot access host-only poll management
endpoints.

## 19. Participant Data Protection

Participants receive active poll information through
the session joining and state recovery endpoints.

Participant responses exclude the isCorrect property
from poll options.

Correct answers remain available only through
authorized host management responses.

Real-time participant updates must preserve the
same data protection rules.

## 20. Error Handling

| Status | Meaning |
|---|---|
| 400 | Invalid request or configuration |
| 401 | Missing or invalid authentication |
| 403 | Insufficient role permissions |
| 404 | Resource missing or not owned |
| 409 | Invalid lifecycle transition or conflict |
| 429 | Rate limit exceeded |
| 500 | Unexpected internal error |

Errors follow the shared structured exception
response format.

## 21. Testing Strategy

Testing covers:

- Poll configuration validation.
- Creation of all supported poll types.
- Quiz configuration.
- Ownership and role authorization.
- Poll retrieval and option ordering.
- Poll updates and deletion.
- Poll lifecycle transitions.
- Concurrent operations.
- Participant-safe responses.
- Search and filtering.
- Pagination and metadata.
- OpenAPI documentation.

Actual test execution results are maintained in
docs/testing-performance-report.md.

Functional concurrency tests do not replace the
required 200-participant load test.

## 22. API Documentation

Interactive Swagger documentation:

http://localhost:3002/docs

OpenAPI JSON endpoint:

http://localhost:3002/docs-json

Repository export:

docs/openapi/session-service.openapi.json

## 23. Current Limitations

- Closed polls cannot be reopened.
- Quiz functionality is limited to choice polls.
- Offset-based pagination is used.
- Rate limiting is currently in-memory.
- Poll lifecycle changes are not yet broadcast
  through Kafka and WebSockets.
- Participant response submission is not yet
  implemented.
- Quiz scoring and live leaderboard processing
  are pending.
- Large-scale performance validation is pending.

## 24. Future Integration

Upcoming modules will integrate:

- Kafka event publishing.
- Participant response submission.
- Duplicate submission prevention.
- Idempotent response processing.
- Retry and dead-letter handling.
- Real-time WebSocket updates.
- Quiz scoring and leaderboard.
- Poll and session analytics.
- CSV export.
- Load and failure testing.

The Poll Management module provides the lifecycle
and configuration foundation for these features.

## 25. Design Decisions Requiring Review

The following are implementation-level decisions:

- Poll and option length limits.
- Maximum number of options.
- Rating boundaries.
- Maximum quiz points.
- No reopening of closed polls.
- Support for multiple open polls.
- Offset-based pagination limits.
- Session-level serialization of write operations.

These decisions should be reviewed against mentor
feedback and performance requirements.

## 26. Conclusion

The Poll and Quiz Management module provides
structured poll configuration, lifecycle management,
authorization, transactional database operations,
and paginated retrieval.

The next implementation phase will connect poll
management to the event-driven response processing
architecture.
