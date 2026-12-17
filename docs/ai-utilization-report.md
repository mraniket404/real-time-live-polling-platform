# AI Utilization and Justification Report

## 1. Project Information

- Project: Real-Time Live Polling & Feedback Platform
- Developer: Aniket Gosavi
- Organization: Tekdi Technologies
- Role: Full-Stack Engineering Intern
- Report Date: 17 December 2026
- Assignment Scope: Part 1
- AI Tool Used: OpenAI ChatGPT
- Level of AI Assistance: Substantial

## 2. Purpose of This Report

This report documents the use of artificial intelligence
throughout the development of the Real-Time Live Polling
& Feedback Platform.

The objectives of this report are to:

- Explain where and why AI assistance was used.
- Document significant AI-assisted development activities.
- Identify accepted, modified, and rejected suggestions.
- Record implementation mistakes and corrective actions.
- Present actual validation and performance evidence.
- Explain architectural decisions and their trade-offs.
- Maintain transparency regarding AI-generated work.
- Identify remaining limitations and learning objectives.

This report consolidates the previous phase-specific AI
utilization reports and the chronological AI_LOG.md.

## 3. AI Tool and Level of Assistance

### 3.1 Tool Used

OpenAI ChatGPT

### 3.2 Purpose of Usage

ChatGPT was used for:

- Technical concept explanations.
- Requirements analysis.
- Project planning.
- System architecture design.
- Implementation guidance.
- Source code generation.
- Database schema and SQL design.
- Configuration generation.
- Debugging and troubleshooting.
- Automated test generation.
- Performance analysis.
- Security considerations.
- Technical documentation.

### 3.3 Level of AI Contribution

AI assistance was substantial throughout the project.

The assistance included implementation-level code,
complete source file drafts, configuration files,
database migrations, test scripts, terminal commands,
and documentation.

AI contribution was not limited to conceptual guidance.

AI-generated implementation is not represented as
entirely independently authored work.

## 4. AI-Assisted Development Methodology

The development process generally followed these steps:

1. Identify a project requirement or technical problem.
2. Discuss possible implementation approaches.
3. Obtain AI-generated guidance or implementation drafts.
4. Apply relevant changes to the local project.
5. Build and execute the application.
6. Run functional, integration, or regression tests.
7. Inspect actual results and terminal outputs.
8. Investigate unexpected behavior.
9. Correct or revert unsuitable changes.
10. Document implementation decisions and limitations.

Generated code was evaluated through local execution
rather than assuming correctness based on AI responses.

Passing tests provide evidence of tested behavior,
but do not establish complete correctness or
production readiness.

## 5. AI Utilization by Development Phase

| Phase | AI Contribution | Level of Assistance |
|---|---|---|
| Requirements analysis | Requirements, user stories, acceptance criteria | Substantial |
| Architecture | Service boundaries, communication, reliability | Substantial |
| Backend foundation | NestJS setup and configuration | Substantial |
| Database foundation | PostgreSQL, TypeORM, migrations and constraints | Substantial |
| Authentication | JWT, RBAC, password security and API protection | Substantial |
| Session management | CRUD, lifecycle and membership | Substantial |
| Poll and quiz management | Business rules, transactions and validation | Substantial |
| Kafka integration | Outbox, consumers, retries and event processing | Substantial |
| WebSocket integration | Authentication, rooms and notifications | Substantial |
| Analytics | SQL aggregation, leaderboard and optimization | Substantial |
| Frontend integration | Token renewal and backend integration | Substantial |
| Docker deployment | Deployment configuration and troubleshooting | Substantial |
| Performance testing | Benchmark design and optimization review | Substantial |
| Documentation | Architecture, README and technical reports | Substantial |

## 6. Significant AI Interactions

The following descriptions summarize significant
AI interactions.

They are accurate prompt summaries rather than
verbatim conversation transcripts.

### 6.1 Requirements Analysis and Project Planning

Prompt Summary:

Analyze the internship project brief and prepare
a structured implementation roadmap with functional
requirements, non-functional requirements, user
stories, and acceptance criteria.

AI Contribution:

- Suggested development phases.
- Identified dependencies between components.
- Prepared requirements documentation.
- Suggested user stories and acceptance criteria.
- Identified open architectural questions.
- Recommended feature-based Git branches.

Output:

- docs/requirements.md
- docs/user-stories.md
- Initial development roadmap.

Validation:

Requirements documentation was prepared with reference
to the provided assignment brief.

A merged pull request does not independently establish
mentor approval of every requirement or assumption.

### 6.2 System Architecture

Prompt Summary:

Design an architecture capable of handling concurrent
poll submissions, asynchronous processing, duplicate
prevention, and real-time result delivery.

AI Contribution:

- Proposed three independently runnable backend services.
- Suggested PostgreSQL schema ownership boundaries.
- Compared monolithic and service-oriented approaches.
- Proposed REST and Kafka communication.
- Suggested asynchronous response processing.
- Proposed the Transactional Outbox Pattern.
- Suggested consumer idempotency.
- Compared WebSocket and SSE approaches.

Selected Architecture:

- Auth Service.
- Session Service.
- Response Service.
- PostgreSQL.
- Kafka.
- React.
- Socket.IO.

Justification:

The architecture separates authentication, session
management, and response processing responsibilities.

The separation supports asynchronous processing
and clearer service boundaries.

Trade-offs:

- Additional deployment complexity.
- Cross-service dependency management.
- Eventual consistency.
- Shared PostgreSQL infrastructure dependency.
- More complex debugging and integration testing.

### 6.3 NestJS Backend Foundation

Prompt Summary:

Implement a consistent NestJS foundation for the
three backend services with validation, configuration,
exception handling, Swagger, and health checks.

AI Contribution:

- NestJS service initialization.
- Environment configuration.
- Shared application configuration.
- Global ValidationPipe implementation.
- Structured exception filters.
- Swagger documentation.
- Health check endpoints.
- Jest and Supertest test configuration.

Validation:

- Services initialized and executed locally.
- Versioned API responses inspected.
- Automated foundation tests executed.
- Environment file protection reviewed.

Observed foundation results:

- Unit tests: 15/15 passed.
- E2E tests: 12/12 passed.

### 6.4 PostgreSQL Database Foundation

Prompt Summary:

Design and implement a secure PostgreSQL database
foundation for three NestJS services using TypeORM,
migrations, constraints, indexes, and separate roles.

AI Contribution:

- Database schema design.
- Entity definitions.
- Primary and foreign keys.
- Unique and check constraints.
- Database indexes.
- TypeORM configuration.
- Migration scripts.
- Deterministic seed data.
- Database permission configuration.
- Concurrency verification scripts.

Engineering Decisions:

- Shared PostgreSQL instance with separate schemas.
- Explicit migrations instead of automatic synchronization.
- Database constraints instead of application-only
  duplicate prevention.
- Least-privilege database access.
- Separate development and testing environments.

Observed Results:

- Database verification tests and groups: 63/63 passed.
- Additional seed integrity checks: 10/10 passed.
- Backend unit tests: 15/15 passed.
- Backend E2E tests: 24/24 passed.
- Backend builds: 3/3 passed.

Concurrent database insert verification:

- Total insert attempts: 24.
- Successful inserts: 6.
- Duplicate inserts prevented: 18.
- Unexpected errors: 0.

These results establish duplicate prevention under
the tested database conditions, not unlimited
concurrency guarantees.

### 6.5 Authentication and Authorization

Prompt Summary:

Implement secure user registration, login, JWT
authentication, role-based access control, and
protected API endpoints.

AI Contribution:

- Authentication module architecture.
- Registration and login DTOs.
- Password hashing implementation.
- RS256 JWT generation and verification.
- Authentication guards.
- Role-based authorization guards.
- Protected profile endpoint.
- Rate limiting.
- Helmet and CORS configuration.
- Authentication test scripts.

Engineering Decisions:

- bcrypt password hashing.
- RS256 access tokens.
- Access token lifetime of 900 seconds.
- Public-key verification in downstream services.
- Database-backed duplicate account prevention.
- Role-based and resource-level authorization.
- Existing Oxlint tooling retained.

Observed Authentication Results:

- Unit tests: 83/83 passed.
- E2E tests: 120/120 passed.
- Combined automated tests: 203 passed.
- Manual registration checks: 12/12 passed.
- Manual login checks: 12/12 passed.
- Manual JWT guard checks: 8/8 passed.
- Manual security checks: 14/14 passed.

These are historical authentication-phase results
recorded before the later refresh token changes.

### 6.6 Session Management

Prompt Summary:

Implement session creation, management, lifecycle
transitions, participant joining, authorization,
and session state recovery.

AI Contribution:

- Session controllers and services.
- Session DTOs.
- Secure join code generation.
- Session lifecycle rules.
- Host ownership validation.
- Participant membership management.
- Pessimistic database locking.
- Idempotent participant joining.
- Session state snapshots.
- Search, filtering and pagination.
- Functional regression test scripts.

Engineering Decisions:

- Verify JWTs locally using the Auth Service public key.
- Protect conflicting lifecycle operations using
  database transactions and locking.
- Enforce membership uniqueness at database level.
- Return participant-specific response data.
- Use REST snapshots for initial state recovery.

Observed Results:

- Unit tests: 9/9 passed.
- Session CRUD: 20/20 passed.
- Session lifecycle: 18/18 passed.
- Participant joining: 18/18 passed.
- Swagger verification: 20/20 passed.

### 6.7 Poll and Quiz Management

Prompt Summary:

Implement poll and quiz configuration, CRUD operations,
lifecycle transitions, concurrency protection, and
paginated poll retrieval.

AI Contribution:

- Poll configuration DTOs.
- Poll-specific business validation.
- Quiz scoring configuration.
- Transactional poll and option creation.
- Poll lifecycle management.
- Host and participant response mapping.
- Batch retrieval of poll options.
- Pagination and filtering.
- Concurrent operation test scripts.

Engineering Decisions:

- Represent quiz behavior using an isQuiz property.
- Reuse existing choice-based poll structures.
- Lock the session before locking the poll.
- Persist poll and option changes transactionally.
- Use batch retrieval to avoid N+1 queries.
- Use REPEATABLE READ where consistent related
  reads are required.
- Prevent participant access to correct-answer metadata.

Observed Validation:

- Initial poll creation: 27/30 passed.
- Initial poll retrieval: 22/22 passed.
- Five concurrent poll creation requests completed
  with distinct poll positions.

An additional 32-case successful execution was
recorded, but the exact suite requires confirmation.

An explicit null validation defect was identified
and corrected. Final successful regression evidence
for that specific correction remains unconfirmed
in the supplied records.

### 6.8 Kafka and Asynchronous Response Processing

Prompt Summary:

Implement reliable asynchronous response processing
using Kafka, transactional persistence, duplicate
prevention, retry policies, and scoring.

AI Contribution:

- Kafka producer and consumer configuration.
- Event structure and validation.
- Topic and partition-key design.
- Transactional Outbox Pattern.
- Submission reservation logic.
- Consumer idempotency.
- Manual offset management.
- Retry strategies.
- Response persistence and scoring.
- Lifecycle event integration.
- Kafka integration test scripts.

#### Transactional Outbox Pattern

The traditional approach of separately updating
the database and publishing a Kafka event can
introduce inconsistent states when one operation
succeeds and the other fails.

The outbox approach stores the relevant database
changes and an outgoing event within a transaction.

A separate publishing mechanism delivers pending
outbox events to Kafka.

Benefits:

- Reduces the risk of losing accepted submissions.
- Supports recovery from temporary Kafka unavailability.
- Avoids relying exclusively on an immediate broker
  acknowledgement.

Trade-offs:

- Additional database writes.
- Outbox publishing and cleanup complexity.
- Potential duplicate event delivery.
- Eventual consistency.
- Additional monitoring requirements.

The use of outbox-based acceptance before Kafka
broker acknowledgement remains subject to mentor
confirmation against the assignment's ingestion
requirements.

#### Kafka Idempotency

Kafka messages may be delivered more than once.

Database constraints and idempotent processing logic
were introduced to prevent duplicate durable effects
when events are retried or replayed.

Manual offset management was used to coordinate
message acknowledgement with processing outcomes.

This does not constitute a claim of universal
exactly-once delivery across the entire system.

Observed Results:

- Kafka smoke checks: 5/5 passed.
- Session Service unit tests: 131/131 passed.
- Response Service unit tests: 20/20 passed.
- Kafka integration scenarios: 22/22 passed.

Complete retry-exhaustion, failure-recovery and
lifecycle ordering evidence remains incomplete.

### 6.9 Real-Time WebSocket Integration

Prompt Summary:

Implement secure real-time communication between
hosts and participants using Socket.IO and the
existing Kafka-based backend.

AI Contribution:

- Secure Socket.IO adapter.
- WebSocket JWT authentication.
- Room authorization.
- Session-specific rooms.
- Private user rooms.
- Centralized broadcast service.
- Kafka consumer integration.
- JWT expiration handling.
- Reconnection and state recovery tests.

Engineering Decisions:

- Keep the realtime module inside the Response Service.
- Avoid introducing a fourth backend service.
- Verify JWT signatures locally.
- Validate session ownership and participant membership.
- Separate shared and private notifications.
- Disconnect clients when access tokens expire.
- Recover persistent state through REST after reconnecting.
- Treat WebSocket notification delivery as best effort
  rather than making it part of durable persistence.

Observed Results:

- WebSocket authentication: 7/7 passed.
- WebSocket integration: 15/15 passed.
- JWT expiration: 4/4 passed.
- Reconnection and state recovery: 6/6 passed.

The latest successful Day 8 regression executions
reported 183 checks, including 151 previously
implemented backend unit tests.

These were separate successful test executions,
not one uninterrupted regression run.

### 6.10 Results, Leaderboard and Analytics

Prompt Summary:

Implement authorized results and leaderboard APIs,
poll-level analytics, session-level analytics, and
optimize SQL queries without unnecessary infrastructure.

AI Contribution:

- SQL aggregation.
- Result and leaderboard API design.
- Analytics service and controller drafts.
- Pagination and response schemas.
- PostgreSQL execution-plan analysis.
- Original-versus-optimized SQL benchmarking.
- Swagger response DTOs.

Engineering Decisions:

- Use PostgreSQL aggregation.
- Preserve existing calculation semantics.
- Preserve API response contracts.
- Avoid introducing Redis without measured justification.
- Retain existing production memory configuration.
- Evaluate indexes using query execution evidence.

Observed Validation:

- Integration and consistency checks: 150 successful.
- SQL benchmark: 240 measured executions.
- Maximum observed average latency reduction: 43.094%.
- Maximum observed P95 latency reduction: 50.449%.

The improvement percentages represent the best
individual measured benchmark results.

They do not represent improvements across every query
or the complete application.

The optimized Top Scorers query showed a small
latency regression.

The benchmarks used controlled synthetic workloads
and must not be described as production API results.

### 6.11 Frontend Integration and Deployment

AI assistance was used for frontend authentication
integration, request handling, WebSocket credentials,
and Docker deployment troubleshooting.

The application includes a React frontend integrated
with the backend services.

The deployment configuration supports running the
application and its supporting infrastructure using
Docker.

The later authentication session persistence entry
documents successful application and infrastructure
startup after configuration corrections.

Detailed frontend implementation and complete
frontend regression evidence are not fully preserved
in the supplied AI interaction records.

### 6.12 Performance Optimization and Experimentation

AI was used to investigate potential performance
improvements and evaluate optimization approaches.

Performance changes were considered acceptable only
when supported by measured results and when existing
functional behavior remained intact.

An unsuccessful load-test optimization was reverted
according to the development history.

The exact before-and-after measurements and detailed
experiment records are not available in the supplied
AI log.

Therefore, this report does not claim a numerical
performance improvement from that experiment.

Optimization principles:

- Establish a baseline.
- Measure before modifying the implementation.
- Preserve correctness and API contracts.
- Compare results under equivalent conditions.
- Revert unsuccessful optimizations.
- Avoid unnecessary architectural complexity.

### 6.13 Authentication Session Persistence

Date: 17 December 2026.

Problem:

During manual application testing, users were logged
out when the existing 15-minute JWT access token
expired.

Prompt Summary:

Implement secure session persistence using short-lived
access tokens, refresh token rotation, HttpOnly cookies,
PostgreSQL storage, and automatic frontend token renewal.

AI Contribution:

- Refresh token schema and migration.
- Refresh token generation and hashing.
- Token rotation and revocation.
- Backend authentication changes.
- Frontend refresh management.
- Request interception.
- WebSocket credential renewal.
- Docker migration and configuration troubleshooting.

Engineering Decisions:

- Retain the existing 15-minute access token lifetime.
- Introduce a 7-day refresh session lifetime.
- Store refresh token hashes instead of raw tokens.
- Use HttpOnly cookies for refresh token transport.
- Rotate refresh tokens during renewal.
- Revoke refresh token families during logout.
- Avoid automatically replaying failed mutation requests.

Alternative Considered:

Increase the access token lifetime.

Reason for Not Selecting This Alternative:

A longer-lived access token would increase the
potential exposure period of a compromised token.

Refresh token rotation supports longer user sessions
while retaining short-lived access credentials.

Observed Validation:

- Docker images built successfully.
- Six application and infrastructure services
  reported healthy status.
- Four migration and initialization services
  completed successfully.
- Refresh token table creation was verified.
- Session persistence after a hard browser refresh
  was manually confirmed.
- Automatic token renewal was reported successful
  during manual testing.

Remaining Security Verification:

- Automated refresh token rotation tests.
- Refresh token reuse and revocation tests.
- Concurrent refresh behavior.
- Cookie security and CSRF protection review.
- Production HTTPS verification.

This feature improves authentication usability beyond
the initial access-token-only implementation.

## 7. Accepted AI Suggestions and Justification

| Suggestion | Justification |
|---|---|
| Three backend services | Clear separation of responsibilities |
| PostgreSQL schema separation | Logical ownership and relational integrity |
| Explicit migrations | Reproducible database changes |
| Database unique constraints | Concurrent duplicate prevention |
| RS256 JWT | Separation of signing and verification keys |
| bcrypt | Adaptive password hashing |
| RBAC | Role-based authorization |
| Resource ownership checks | Authorization beyond authentication |
| Pessimistic locking | Control conflicting lifecycle operations |
| Transactional Outbox Pattern | Reliable asynchronous event publishing |
| Kafka idempotency | Prevent duplicate processing effects |
| Manual offset management | Coordinate processing and acknowledgement |
| Socket.IO rooms | Targeted realtime notifications |
| REST state recovery | Recover state after disconnection |
| SQL batch retrieval | Avoid unnecessary repeated queries |
| PostgreSQL aggregation | Avoid unnecessary caching infrastructure |
| Refresh token rotation | Maintain sessions with short-lived access tokens |
| HttpOnly refresh cookies | Reduce JavaScript access to refresh credentials |
| Docker deployment | Reproducible application environment |

Acceptance of an AI suggestion does not establish
that it was independently designed by the developer
or approved by the mentor.

## 8. Rejected, Modified and Deferred Suggestions

| Suggestion or Approach | Decision | Reason |
|---|---|---|
| Redis caching without measurements | Deferred | Additional infrastructure was not justified |
| Redis-based distributed rate limiting | Deferred | Further scaling requirements needed |
| Redis Socket.IO adapter | Deferred | Initial single-instance deployment |
| Separate realtime backend service | Not introduced | Existing Response Service was suitable |
| Automatic schema synchronization | Not selected | Explicit migrations improve control |
| Application-only duplicate checks | Not selected | Unsafe under competing concurrent inserts |
| Unsupported MaxByteLength import | Replaced | Installed dependency incompatibility |
| Dynamic throttler configuration | Replaced | Unexpected HTTP 500 errors |
| Introducing ESLint | Not required | Oxlint already available |
| Additional speculative database indexes | Deferred | Measurements required |
| Increased PostgreSQL work_mem | Not retained | Inconsistent performance improvements |
| Cursor-based pagination | Deferred | No demonstrated requirement |
| Increasing JWT access token lifetime | Not selected | Larger access token exposure period |
| Unsuccessful load-test optimization | Reverted | No justified improvement established |
| Runtime database extension installation | Disabled | Preserve restricted database permissions |

Deferred suggestions may be reconsidered when
requirements and actual measurements justify them.

## 9. AI Mistakes and Corrective Actions

### 9.1 Incorrect API 404 Test Assumption

Problem:

The initial test assumed that non-versioned
unmatched routes returned structured JSON errors.

Observed Behavior:

- /not-found returned an HTML 404 response.
- /api/v1/not-found returned a structured JSON 404.

Correction:

Updated the test to match the intended versioned
API namespace.

Lesson:

Tests must reflect the application's actual API
contract.

### 9.2 Jest Compatibility Issues

Problem:

An initial Node.js upgrade suggestion did not
fully resolve the Jest compatibility problem.

Correction:

Used the compatible Jest execution configuration
and explicitly selected the relevant configuration
where required.

Lesson:

Inspect the complete toolchain rather than relying
on a single dependency upgrade.

### 9.3 Unsupported Password Validation Import

Problem:

The proposed MaxByteLength import was unavailable
in the installed validation package.

Correction:

Implemented custom UTF-8 byte-length validation
compatible with the installed dependencies.

Lesson:

Generated imports must be verified against actual
package versions.

### 9.4 Invalid Authentication Test Fixtures

Problem:

Long UUID-based email fixtures produced invalid
email addresses.

Correction:

Adjusted the generated test fixtures.

Lesson:

Test data must satisfy the same validation rules
as application inputs.

### 9.5 Incorrect Throttler Configuration

Problem:

A dynamic Express-based throttler configuration
produced unexpected HTTP 500 responses.

Correction:

Replaced the incompatible approach with the
supported rate-limiting configuration.

Lesson:

Security configuration must be validated using
actual request behavior.

### 9.6 Unsupported TypeORM Conflict API

Problem:

A suggested TypeORM conflict-handling approach
produced a compilation error.

Correction:

Used parameterized PostgreSQL conflict handling
compatible with the existing implementation.

Lesson:

Framework APIs must be checked against installed
versions.

### 9.7 Explicit Null Validation Defect

Problem:

The initial poll DTO implementation used optional
validation that allowed explicit null values
to bypass validation.

Expected Response:

HTTP 400.

Actual Response:

HTTP 201.

Correction:

Used conditional validation that skips omitted
fields but validates explicit null values.

The correction was reported as implemented.

Final successful regression output specifically
covering this correction remains unconfirmed.

Lesson:

Automated tests should cover omitted, null,
invalid, and boundary input values separately.

### 9.8 Kafka Lifecycle SQL Type Ambiguity

Problem:

Generated lifecycle SQL caused PostgreSQL
text/varchar parameter ambiguity and HTTP 500.

Correction:

Inspected PostgreSQL logs and introduced explicit
type casts.

Validation:

The corrected Kafka integration execution
reported 22/22 successful scenarios.

Lesson:

Generated SQL must be validated against actual
database types and execution behavior.

### 9.9 WebSocket TypeScript Error

Problem:

The initial SecureIoAdapter implementation
produced a TS2345 compilation error.

Correction:

Revised the adapter configuration to satisfy
the expected Socket.IO server options.

Validation:

The corrected implementation compiled successfully.

Lesson:

TypeScript assertions do not replace runtime
configuration validation.

### 9.10 Missing Kafka Broadcast Integration

Problem:

The initial WebSocket integration execution
passed only 7 of 15 scenarios.

Investigation:

Some required broadcast integration changes
were missing from the Kafka module and consumers.

Correction:

- Imported RealtimeModule.
- Connected lifecycle and response consumers
  to broadcast methods.
- Rebuilt and restarted the Response Service.

Final Result:

15/15 integration scenarios passed.

Lesson:

Generating code does not guarantee that all
required changes exist in the actual repository.

### 9.11 Automated Source Replacement Failure

Problem:

An AI-generated PowerShell replacement script
could not locate the expected source code block.

Correction:

Provided corrected source files for manual
replacement and repeated verification.

Lesson:

Source-aware changes are preferable to fragile
text replacement scripts.

### 9.12 SQL Benchmark Configuration Issues

Problems:

- SQL transformation initially failed because
  expected source text did not match.
- Test database permissions were incomplete.
- Increasing work_mem did not improve all queries.
- The optimized Top Scorers query regressed slightly.

Corrections:

- Normalized source line endings.
- Applied required test database migrations
  and read permissions.
- Retained existing production memory configuration.
- Recorded both improvements and regressions.

Lesson:

An optimization should not be accepted solely
because it improves one isolated measurement.

### 9.13 Docker and PostgreSQL Authentication Issues

Problems:

- Missing Docker Compose service definitions.
- Missing Dockerfiles.
- Missing cookie-parser dependencies.
- PostgreSQL authentication error 28P01.
- PowerShell command escaping issues.

Corrections:

- Recovered deployment files from the earlier
  frontend and deployment commit.
- Installed required dependencies.
- Synchronized database authentication configuration.
- Rebuilt and started Docker services.
- Verified migration and initialization outcomes.

Lesson:

Environment configuration, persistent database
state, dependency changes, and deployment files
must be considered together during troubleshooting.

## 10. Engineering Decisions and Trade-offs

| Decision | Benefit | Trade-off |
|---|---|---|
| Service separation | Independent responsibilities | Deployment complexity |
| Shared PostgreSQL instance | Simpler relational infrastructure | Shared infrastructure dependency |
| Pessimistic locking | Protect conflicting operations | Potential lock contention |
| Transactional outbox | Reliable event persistence | Additional writes and publishing logic |
| Kafka processing | Asynchronous workload handling | Eventual consistency |
| Consumer idempotency | Prevent duplicate effects | Additional persistence logic |
| Local JWT verification | Avoid repeated Auth Service requests | Immediate revocation is more complex |
| Socket.IO | Real-time targeted notifications | Connection management overhead |
| REST state recovery | Recover authoritative state | Additional recovery requests |
| PostgreSQL aggregation | Avoid unnecessary infrastructure | Database query cost |
| Offset pagination | Simpler API implementation | Large offsets may become expensive |
| Refresh token rotation | Improved session persistence | Additional security and lifecycle complexity |
| Docker deployment | Reproducible environment | Configuration and resource overhead |

## 11. Consolidated Validation Evidence

The following table presents observed results from
different implementation phases.

These results do not represent one complete
final regression execution.

| Validation Category | Recorded Result |
|---|---|
| Backend foundation unit tests | 15/15 passed |
| Backend foundation E2E tests | 12/12 passed |
| Database verification | 63/63 passed |
| Database integration E2E tests | 24/24 passed |
| Additional seed integrity checks | 10/10 passed |
| Authentication unit tests | 83/83 passed |
| Authentication E2E tests | 120/120 passed |
| Session CRUD | 20/20 passed |
| Session lifecycle | 18/18 passed |
| Participant joining | 18/18 passed |
| Session Swagger verification | 20/20 passed |
| Initial poll retrieval | 22/22 passed |
| Kafka smoke verification | 5/5 passed |
| Kafka integration | 22/22 passed |
| Session Service unit tests | 131/131 passed |
| Response Service unit tests | 20/20 passed |
| WebSocket authentication | 7/7 passed |
| WebSocket integration | 15/15 passed |
| WebSocket JWT expiration | 4/4 passed |
| WebSocket reconnection | 6/6 passed |
| Analytics integration and consistency | 150 successful checks |
| SQL benchmark | 240 measured executions |
| Maximum average SQL latency reduction | 43.094% |
| Maximum P95 SQL latency reduction | 50.449% |
| Docker application and infrastructure | Six services healthy |
| Migration and initialization services | Four successful |
| Refresh token table | Creation verified |
| Browser refresh persistence | Manual verification passed |
| Automatic token renewal | Manual success reported |

Historical test suites may overlap across phases.

Their counts must not be added together to claim
a total number of unique passing tests.

The results do not establish:

- Complete production readiness.
- Unlimited scalability.
- Absence of all security vulnerabilities.
- Guaranteed exactly-once event delivery.
- Successful execution of unrecorded test scenarios.

## 12. Developer Contribution

The documented developer activities include:

- Executing local development commands.
- Integrating implementation files into the project.
- Running database migrations.
- Starting and restarting application services.
- Executing automated test scripts.
- Providing actual terminal outputs.
- Reporting compilation and runtime errors.
- Performing manual application testing.
- Applying corrective changes.
- Managing project documentation.
- Participating in performance evaluation.
- Reverting an unsuccessful optimization.

AI assistance was substantial in completing
these activities.

The extent of independently authored code and
independent architectural decisions must be
described separately based on actual developer
experience.

## 13. Technical Learning Areas

The project introduced or reinforced the
following technical concepts:

### Backend Engineering

- NestJS modules, controllers and services.
- Dependency injection.
- DTO validation.
- Exception handling.
- REST API design.
- Swagger documentation.
- Automated testing.

### Database Engineering

- PostgreSQL relational design.
- Schema ownership.
- TypeORM migrations.
- Transactions.
- Database constraints.
- Pessimistic locking.
- Transaction isolation.
- Indexes and execution plans.
- SQL aggregation.
- Query optimization.

### Authentication and Security

- Password hashing.
- RS256 JWT authentication.
- Public and private key separation.
- RBAC.
- Resource ownership validation.
- Rate limiting.
- Refresh token rotation.
- Token hashing and revocation.
- HttpOnly cookies.

### Event-Driven Architecture

- Kafka producers and consumers.
- Topics and partitions.
- Consumer groups.
- Offset management.
- Transactional Outbox Pattern.
- Idempotency.
- Retry strategies.
- Eventual consistency.

### Real-Time Communication

- WebSocket connections.
- Socket.IO rooms.
- Event broadcasting.
- Private notifications.
- Connection authentication.
- Token expiration.
- Reconnection and state recovery.

### DevOps and Performance

- Docker containers.
- Docker Compose.
- Health checks.
- Database initialization.
- Environment configuration.
- Performance benchmarking.
- Average and P95 latency.
- Regression analysis.
- Optimization trade-offs.

These are technical learning areas covered during
development, not claims of independently verified
mastery.

## 14. Independent Developer Reflection

This section must be completed by the developer
using actual personal experience.

### 14.1 Concepts I Can Explain Independently

[Developer reflection pending.]

### 14.2 Components I Can Implement Without AI

[Developer reflection pending.]

### 14.3 AI Suggestions I Personally Evaluated

[Developer reflection pending.]

### 14.4 Problems I Investigated Independently

[Developer reflection pending.]

### 14.5 Most Important Lessons Learned

[Developer reflection pending.]

### 14.6 Areas Requiring Further Practice

[Developer reflection pending.]

### 14.7 Could This Project Be Completed Without AI?

The application is technically achievable using
official documentation, framework references,
independent implementation, debugging, and testing.

AI accelerated architecture exploration,
implementation drafting, troubleshooting,
test generation, and documentation.

However, the developer's ability to independently
reproduce the complete implementation has not
been formally assessed.

## 15. Responsible AI Usage

The following principles were used to guide
AI-assisted development:

- Treat generated code as a draft requiring validation.
- Verify implementation against actual requirements.
- Inspect installed dependencies and configuration.
- Execute tests instead of relying on predicted results.
- Record both successful and failed experiments.
- Do not fabricate performance measurements.
- Do not claim unexecuted tests as successful.
- Avoid unnecessary infrastructure.
- Preserve existing security controls.
- Protect credentials and sensitive information.
- Disclose substantial AI-generated contributions.
- Record unresolved problems and limitations.
- Seek mentor clarification for ambiguous requirements.
- Maintain responsibility for the submitted work.

## 16. Security and Confidentiality

The following information must not be included
in committed documentation or unauthorized AI prompts:

- Production credentials.
- Private RSA signing keys.
- Database passwords.
- Raw refresh tokens.
- Active authentication tokens.
- Confidential company source code.
- Sensitive user information.
- Production environment configuration secrets.

Development and test credentials should remain
restricted to their intended environments.

Dependency audits provide useful evidence but do
not replace an application-level security review.

## 17. Remaining Limitations and Review Items

- Independent developer review of AI-generated code.
- Completion of personal learning reflections.
- Mentor confirmation of outbox acceptance semantics.
- Complete Kafka retry exhaustion verification.
- Complete Kafka failure-recovery verification.
- Lifecycle event ordering verification.
- Dedicated WebSocket security and stress tests.
- Multi-instance broadcasting evaluation.
- Complete final frontend regression evidence.
- Automated refresh token security regression tests.
- Production HTTPS and cookie security verification.
- Complete final post-refresh authentication regression.
- Complete application-level performance evidence.
- Documentation of the reverted load-test experiment.
- Final production readiness assessment.

Items without recorded verification evidence are
not represented as successfully completed.

## 18. Part 2 - Production API Optimization

Part 2 concerns auditing and optimizing assigned
production applications.

This report covers the Real-Time Live Polling
& Feedback Platform under Part 1.

The supplied records do not establish the current
implementation or completion status of Part 2.

Part 2 AI assistance must be documented separately
when relevant work and validation evidence are
available.

Confidential production code and data must only
be shared with AI tools when permitted by
organizational policy.

## 19. Related Documentation

- README.md
- AI_LOG.md
- docs/requirements.md
- docs/user-stories.md
- docs/architecture.md
- docs/authentication-design.md
- docs/kafka-integration-design.md
- docs/realtime-websocket-design.md
- docs/testing-performance-report.md

The chronological AI interaction records are
maintained in:

[AI_LOG.md](../AI_LOG.md)

## 20. Conclusion

OpenAI ChatGPT provided substantial assistance
throughout the development of the Real-Time Live
Polling & Feedback Platform.

The assistance covered architecture design,
implementation-level code generation, database
design, authentication, Kafka processing,
real-time communication, analytics, deployment,
testing, debugging, and documentation.

Several AI-generated suggestions required
correction, modification, or rejection after
local execution and technical evaluation.

The project demonstrates the importance of
combining AI-assisted development with actual
implementation, testing, measured performance
analysis, and transparent documentation.

AI assistance accelerated development but does
not replace independent technical understanding,
engineering responsibility, security review,
or mentor evaluation.