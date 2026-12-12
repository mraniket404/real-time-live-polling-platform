# Database Design and Technical Documentation

## Real-Time Live Polling & Feedback Platform

**Developer:** Aniket Gosavi
**Project Phase:** Part 1 – Database Foundation
**Database:** PostgreSQL 17
**ORM:** TypeORM
**Status:** Implementation in progress; final verification pending

---

## 1. Introduction

The database foundation provides structured and reliable storage for users, live sessions, polls, poll options, participant memberships, responses, and quiz scores.

The database design focuses on:

- Data integrity
- Service-level ownership
- Duplicate response prevention
- Transactional consistency
- Efficient query execution
- Reproducible database setup
- Security and access control
- Future scalability

## 2. Database Technology Selection

PostgreSQL was selected because the application requires relational data, transactional consistency, foreign key constraints, unique constraints, and analytical queries.

| Technology | Responsibility |
|---|---|
| PostgreSQL | Persistent relational storage |
| TypeORM | Entity mapping and database access |
| Docker | Reproducible database environment |
| SQL migrations | Version-controlled schema changes |
| bcrypt | Password hashing for development seed users |

PostgreSQL provides the ACID transaction guarantees required for reliable response persistence.

## 3. Database Architecture

The current architecture uses one PostgreSQL database with three logically separated schemas.

Database name: `live_polling_db`

| Service | Schema | Database role |
|---|---|---|
| Auth Service | auth | auth_user |
| Session Service | session | session_service_user |
| Response Service | response | response_user |

Each service owns its respective schema and connects using separate database credentials.

This approach reduces infrastructure complexity during development while maintaining explicit ownership boundaries.

The services share a physical database instance. Therefore, the current architecture does not provide complete physical database isolation.

## 4. Database Environment

| Configuration | Development | Testing |
|---|---|---|
| Database | live_polling_db | live_polling_test_db |
| Host | 127.0.0.1 | 127.0.0.1 |
| Port | 5432 | 5433 |
| PostgreSQL version | 17 | 17 |
| Container | live-polling-postgres | live-polling-postgres-test |

Development and testing environments are separated to prevent automated tests from modifying development records.

## 5. Entity Relationship Diagram

```mermaid
erDiagram
    USERS ||--o{ SESSIONS : hosts
    USERS ||--o{ SESSION_PARTICIPANTS : joins
    USERS ||--o{ RESPONSES : submits

    SESSIONS ||--o{ POLLS : contains
    SESSIONS ||--o{ SESSION_PARTICIPANTS : includes

    POLLS ||--o{ OPTIONS : provides
    POLLS ||--o{ RESPONSES : receives

    RESPONSES ||--o{ RESPONSE_OPTIONS : contains
    OPTIONS ||--o{ RESPONSE_OPTIONS : selected
```

## 6. Database Tables

### 6.1 auth.users

Stores registered users and their assigned application roles.

| Column | Data type | Constraint |
|---|---|---|
| id | UUID | Primary Key |
| name | VARCHAR(100) | NOT NULL |
| email | VARCHAR(255) | UNIQUE, NOT NULL |
| password_hash | VARCHAR(255) | NOT NULL |
| role | ENUM | NOT NULL |
| created_at | TIMESTAMPTZ | NOT NULL |
| updated_at | TIMESTAMPTZ | NOT NULL |

Supported roles:

- ADMIN
- HOST
- PARTICIPANT

Password hashes are excluded from default TypeORM entity selections.

### 6.2 session.sessions

Stores live session information and lifecycle status.

| Column | Data type | Constraint |
|---|---|---|
| id | UUID | Primary Key |
| host_id | UUID | Foreign Key |
| title | VARCHAR(200) | NOT NULL |
| description | TEXT | Nullable |
| join_code | VARCHAR(10) | UNIQUE |
| status | ENUM | NOT NULL |
| scheduled_at | TIMESTAMPTZ | Nullable |
| started_at | TIMESTAMPTZ | Nullable |
| ended_at | TIMESTAMPTZ | Nullable |
| created_at | TIMESTAMPTZ | NOT NULL |
| updated_at | TIMESTAMPTZ | NOT NULL |

Supported session states:

- DRAFT
- LIVE
- ENDED

### 6.3 session.polls

Stores poll questions, poll types, quiz configuration, and lifecycle information.

| Column | Data type | Constraint |
|---|---|---|
| id | UUID | Primary Key |
| session_id | UUID | Foreign Key |
| question | TEXT | NOT NULL |
| type | ENUM | NOT NULL |
| status | ENUM | NOT NULL |
| is_quiz | BOOLEAN | Default false |
| points | INTEGER | Default 0 |
| position | INTEGER | NOT NULL |
| rating_min | INTEGER | Nullable |
| rating_max | INTEGER | Nullable |
| opened_at | TIMESTAMPTZ | Nullable |
| closed_at | TIMESTAMPTZ | Nullable |
| created_at | TIMESTAMPTZ | NOT NULL |
| updated_at | TIMESTAMPTZ | NOT NULL |

Supported poll types:

- SINGLE_CHOICE
- MULTIPLE_CHOICE
- RATING
- SHORT_TEXT

Supported poll states:

- DRAFT
- OPEN
- CLOSED

### 6.4 session.options

Stores available answer options for choice-based polls.

| Column | Data type | Constraint |
|---|---|---|
| id | UUID | Primary Key |
| poll_id | UUID | Foreign Key |
| text | TEXT | NOT NULL |
| is_correct | BOOLEAN | Default false |
| position | INTEGER | NOT NULL |
| created_at | TIMESTAMPTZ | NOT NULL |

Correct answer information must not be exposed to participants before the appropriate quiz result stage.

### 6.5 session.session_participants

Represents participant membership in a session.

| Column | Data type | Constraint |
|---|---|---|
| id | UUID | Primary Key |
| session_id | UUID | Foreign Key |
| participant_id | UUID | Foreign Key |
| joined_at | TIMESTAMPTZ | NOT NULL |

Composite unique constraint:

```sql
UNIQUE (session_id, participant_id)
```

This prevents duplicate session memberships.

### 6.6 response.responses

Stores processed participant responses.

| Column | Data type | Constraint |
|---|---|---|
| id | UUID | Primary Key |
| event_id | UUID | UNIQUE |
| poll_id | UUID | Foreign Key |
| participant_id | UUID | Foreign Key |
| text_answer | TEXT | Nullable |
| rating_value | INTEGER | Nullable |
| score | INTEGER | Default 0 |
| submitted_at | TIMESTAMPTZ | NOT NULL |
| processed_at | TIMESTAMPTZ | NOT NULL |

The event identifier supports future Kafka consumer idempotency.

The composite unique constraint on poll_id and participant_id prevents duplicate response persistence.

### 6.7 response.response_options

Represents selected options associated with a response.

| Column | Data type | Constraint |
|---|---|---|
| response_id | UUID | Primary Key, Foreign Key |
| option_id | UUID | Primary Key, Foreign Key |

Composite primary key:

```sql
PRIMARY KEY (response_id, option_id)
```

This prevents the same option from being recorded multiple times for a response.

## 7. Database Normalization

The database design follows relational normalization principles.

### First Normal Form

Each column stores an atomic value. Multiple selected options are represented using separate response_options records.

### Second Normal Form

The response_options table uses a composite primary key, and its records represent complete response-option relationships.

### Third Normal Form

User, session, poll, option, and response information are maintained in separate tables to reduce redundant storage and update anomalies.

The design aims to satisfy Third Normal Form. Further normalization decisions will be reviewed when additional business requirements are implemented.

## 8. Foreign Key Relationships

| Source | Referenced table | Delete policy |
|---|---|---|
| sessions.host_id | auth.users | RESTRICT |
| polls.session_id | session.sessions | RESTRICT |
| options.poll_id | session.polls | RESTRICT |
| session_participants.session_id | session.sessions | RESTRICT |
| session_participants.participant_id | auth.users | RESTRICT |
| responses.poll_id | session.polls | RESTRICT |
| responses.participant_id | auth.users | RESTRICT |
| response_options.response_id | response.responses | CASCADE |
| response_options.option_id | session.options | RESTRICT |

Restrictive deletion protects existing relationships.

Response options are dependent on their parent response and are removed when that response is deleted.

Business-level deletion policies will be implemented in the corresponding services.

## 9. Unique Constraints

The database design includes five business unique constraints:

1. Unique user email.
2. Unique session join code.
3. Unique session-participant membership.
4. Unique response event identifier.
5. Unique poll-participant response.

The response constraints are particularly important for concurrency and event-driven processing.

## 10. Check Constraints

The database design includes seven check constraints:

- Poll points must be non-negative.
- Poll position must be greater than or equal to one.
- Non-quiz polls must have zero points.
- Rating polls must have a valid rating range.
- Option position must be greater than or equal to one.
- Response score must be non-negative.
- Text answers and rating values cannot both be populated.

Additional business rules, including option ownership, participant membership, answer format, and poll lifecycle validation, require application-level enforcement.

## 11. Indexing Strategy

Primary Key and UNIQUE constraints provide automatic indexes.

The design additionally defines six explicit indexes.

| Index | Purpose |
|---|---|
| IDX_sessions_host_id | Host session lookup |
| IDX_sessions_status | Session status filtering |
| IDX_polls_session_position | Ordered poll retrieval |
| IDX_options_poll_position | Ordered option retrieval |
| IDX_responses_participant_id | Participant response lookup |
| IDX_response_options_option_id | Option distribution aggregation |

Expected business index inventory:

- Automatic indexes: 12
- Explicit indexes: 6
- Total: 18

Index effectiveness will be evaluated using realistic data volumes and PostgreSQL execution plans.

The session status index may provide limited benefit when the column has low selectivity.

Additional indexes will only be introduced when justified by measured query performance.

## 12. Concurrency and Duplicate Prevention

Application-level existence checks alone cannot guarantee duplicate prevention under concurrent requests.

The database enforces:

```sql
UNIQUE (poll_id, participant_id)
```

and:

```sql
UNIQUE (event_id)
```

The proposed consumer implementation will use transactional insertion with conflict handling.

```sql
INSERT INTO response.responses (...)
VALUES (...)
ON CONFLICT DO NOTHING
RETURNING id;
```

If a new response is inserted, its associated options and score will be persisted within the same transaction.

If a conflict occurs, the consumer must determine whether the event is a valid duplicate or a conflicting submission before deciding how to proceed.

Kafka offset management and consumer processing are not implemented as part of the database foundation.

## 13. Transaction Management

Transactions will be used to maintain consistency across related operations.

Example response persistence workflow:

1. Begin transaction.
2. Insert response.
3. Insert selected options.
4. Persist the calculated score.
5. Commit transaction.

If any required operation fails, the transaction must be rolled back.

Kafka offset acknowledgment will occur only after successful database processing in the future consumer implementation.

## 14. Database Security

The database security approach includes:

- Separate database credentials for each service.
- Schema-level ownership.
- Restricted cross-schema privileges.
- Column-level REFERENCES permissions.
- Limited cross-schema SELECT permissions.
- Password hashing.
- Environment-based credential configuration.
- Git exclusion of local environment files.
- Localhost-bound PostgreSQL ports.

The session and response roles must not receive access to user password hashes.

Current service roles own their respective schemas. A future production hardening step should separate migration credentials from restricted runtime credentials.

## 15. Migration Strategy

TypeORM migrations are used instead of automatic schema synchronization.

Configuration:

```typescript
synchronize: false
```

The planned migration inventory is:

| Service | Migration purpose |
|---|---|
| Auth | InitialAuthSchema |
| Auth | GrantAuthReferences |
| Session | InitialSessionSchema |
| Session | AddSessionCrossSchemaConstraints |
| Session | GrantResponsePollReadAccess |
| Response | InitialResponseSchema |
| Response | AddResponseCrossSchemaConstraints |

Migration execution order:

1. Auth Service.
2. Session Service.
3. Response Service.

Rollback must follow the reverse dependency order.

Initial migrations have been executed during development. The complete seven-migration inventory, fresh database initialization, and rollback reproducibility require final verification.

## 16. Development Seed Data

The seed scripts are designed to generate deterministic development fixtures.

| Entity | Expected records |
|---|---:|
| Users | 13 |
| Sessions | 3 |
| Polls | 6 |
| Options | 16 |
| Session participants | 20 |
| Responses | 30 |
| Response options | 24 |
| Total | 112 |

Seed users include one administrator, two hosts, and ten participants.

The seed dataset covers:

- Draft, live, and ended sessions.
- Multiple poll types.
- Quiz scoring.
- Participant memberships.
- Option distribution.
- Rating aggregation.
- Leaderboard calculations.

Seed scripts must only execute against explicitly permitted local development or test databases.

Seeded responses are synthetic database fixtures and do not represent actual Kafka processing.

## 17. Analytics Query Strategy

The initial analytics approach uses PostgreSQL aggregation queries.

Planned analytics include:

- Poll response counts.
- Option distribution.
- Participation rate.
- Average rating.
- Average response time.
- Quiz leaderboard.

The initial participation rate definition is:

```text
Participation Rate =
Unique Responding Participants /
Total Session Participants × 100
```

This definition may require refinement for late-joining participants.

Response time is measured as the difference between the poll opening timestamp and the server-recorded submission timestamp.

Queries involving multiple one-to-many relationships must avoid unnecessary intermediate row multiplication.

Cross-schema analytics access will require explicitly justified permissions or service interfaces.

Redis caching and pre-aggregated result tables are deferred until performance measurements demonstrate their necessity.

## 18. Database Testing Strategy

The prepared database testing suite covers:

- Primary Key constraints.
- Foreign Key constraints.
- Unique constraints.
- Check constraints.
- Database permissions.
- Transaction rollback.
- Index inventory and query execution plans.
- Concurrent duplicate insertions.
- Seed integrity.
- NestJS database integration.

The concurrency tests are designed to verify duplicate persistence prevention using separate database connections.

These tests

## Day 7 — Submission infrastructure

The session schema now also contains submission_requests and outbox_events, described in [Kafka integration design](kafka-integration-design.md). These are operational tables, not final response storage. Runtime TypeORM configuration uses synchronize: false, uuidExtension: pgcrypto and installExtensions: false. Response Service receives restricted column-level access to poll configuration and option correctness for scoring. Earlier table and index counts describe the database foundation before these migrations.
