# AI Utilization and Justification Report

## 1. Project Information

- Project: Real-Time Live Polling & Feedback Platform
- Developer: Aniket Gosavi
- AI Tool: ChatGPT
- Report Date: 12 December 2026
- Current Phase: Kafka integration
- Status: In Progress

## 2. Purpose of This Report

This report documents the use of artificial intelligence
during project development.

It explains:

- Where AI assistance was used.
- Why AI assistance was required.
- What suggestions and code were generated.
- How generated outputs were evaluated.
- What mistakes were identified.
- How implementation results were verified.
- Which decisions require further developer or mentor review.

This report will be updated throughout the project.

## 3. AI Usage Objectives

AI assistance was used for:

- Understanding unfamiliar technologies.
- Breaking down project requirements.
- Exploring architecture alternatives.
- Generating initial implementation drafts.
- Understanding configuration files.
- Investigating development errors.
- Preparing automated test cases.
- Structuring technical documentation.

AI-generated outputs are treated as suggestions and
drafts rather than automatically correct solutions.

## 4. AI Utilization Summary

| Area | AI Assistance | Verification Status |
| --- | --- | --- |
| Project planning | Development roadmap | Draft prepared |
| Requirements | Requirements and acceptance criteria | Documented |
| Architecture | Architecture alternatives and design draft | Proposed |
| NestJS fundamentals | Concept explanations | Developer review required |
| Service initialization | CLI commands and setup guidance | Executed |
| Environment configuration | Configuration code | Verified |
| Global validation | Configuration and test code | Standalone tests passed |
| Exception handling | Filter implementation and debugging | API tests passed |
| Swagger | Documentation configuration | Configured |
| Health checks | Endpoint implementation | Tests passed |
| Jest configuration | Compatibility investigation | Tests passed |
| Git security | Ignore rules and verification commands | Verified |
| Documentation | Report and README drafts | Developer review required |

## 5. Detailed AI Utilization

### 5.1 Project Planning

Purpose:

To organize the internship assignment into manageable
development phases.

AI Contribution:

- Suggested a development roadmap.
- Divided the project into daily implementation tasks.
- Identified dependencies between project components.
- Suggested feature-based Git branches.

Justification:

The project includes multiple backend services, a frontend,
database integration, event processing, real-time
communication, and performance testing.

A structured roadmap helps organize implementation.

Verification:

The roadmap was compared with the provided project brief.

Limitations:

The roadmap is a proposed development schedule.
Actual completion depends on implementation progress,
testing results, and mentor feedback.

### 5.2 Requirements Analysis

Purpose:

To convert the project brief into structured functional
and non-functional requirements.

AI Contribution:

- Drafted requirements documentation.
- Suggested user stories.
- Suggested acceptance criteria.
- Identified assumptions and open questions.

Output Files:

- docs/requirements.md
- docs/user-stories.md

Verification:

The documentation was committed through a dedicated
requirements analysis pull request.

A merged pull request does not independently establish
mentor approval of every requirement or assumption.

### 5.3 System Architecture

Purpose:

To explore an architecture suitable for real-time
polling and concurrent response processing.

AI Contribution:

- Compared monolithic and service-oriented architectures.
- Suggested three independently runnable backend services.
- Proposed PostgreSQL schema separation.
- Suggested REST and Kafka communication patterns.
- Proposed WebSocket-based real-time communication.
- Suggested idempotency and concurrency strategies.
- Drafted architecture documentation.

Output File:

- docs/architecture.md

Proposed Services:

- Auth Service
- Session Service
- Response Service

Justification:

Service separation supports independent responsibilities
and event-driven response processing.

Important Design Decision:

The Transactional Outbox Pattern was proposed to improve
response acceptance reliability during Kafka outages.

This approach requires mentor confirmation because the
assignment specifies Kafka-based response ingestion.

Current Status:

The architecture remains a proposed design.
Database, Kafka, and reliability mechanisms have not
yet been implemented or validated.

### 5.4 NestJS Backend Foundation

Purpose:

To establish three independently runnable NestJS services.

AI Contribution:

- Explained NestJS modules, controllers, and services.
- Explained dependency injection.
- Suggested NestJS CLI initialization commands.
- Provided environment configuration examples.
- Generated initial application configuration code.

Developer Actions:

- Executed service initialization commands.
- Installed required dependencies.
- Configured local environment files.
- Started backend services.
- Executed HTTP requests and automated tests.

Verification:

The three backend services were initialized and
basic HTTP responses were verified.

### 5.5 Global Validation

Purpose:

To establish consistent request validation behavior.

AI Contribution:

Suggested the following ValidationPipe configuration:

```typescript
new ValidationPipe({
  whitelist: true,
  forbidNonWhitelisted: true,
  transform: true,
});
```

Justification:

- Restrict unexpected request properties.
- Reject non-whitelisted properties.
- Transform input into DTO instances.

AI also generated standalone validation tests.

Verification:

Four validation tests passed independently in each
backend service.

Total Validation Tests Passed: 12

Limitations:

The current tests verify standalone ValidationPipe
behavior using a test-only DTO.

HTTP-level validation and final authentication DTO
testing remain pending.

### 5.6 Global Exception Handling

Purpose:

To provide consistent API error responses.

AI Contribution:

Generated an initial HttpExceptionFilter implementation
with the following response fields:

- statusCode
- errorCode
- message
- timestamp
- path
- requestId

The implementation also avoids exposing internal server
error details in client responses.

Verification:

Structured API 404 responses were verified using
manual HTTP requests and automated E2E tests.

Limitations:

Unmatched routes outside the configured API prefix
currently return the default Express HTML response.

### 5.7 Swagger Documentation

Purpose:

To provide interactive API documentation.

AI Contribution:

- Suggested Swagger package installation.
- Generated DocumentBuilder configuration.
- Suggested service-specific API titles.
- Configured bearer authentication documentation.

Current Swagger URLs:

- Auth Service: http://localhost:3001/docs
- Session Service: http://localhost:3002/docs
- Response Service: http://localhost:3003/docs

Limitations:

Bearer authentication documentation does not mean
JWT authentication has already been implemented.

Business endpoint documentation will be added
during subsequent development phases.

### 5.8 Health Check Implementation

Purpose:

To establish basic service health endpoints.

AI Contribution:

- Suggested NestJS Terminus.
- Generated health module and controller examples.
- Suggested liveness and readiness endpoints.
- Generated corresponding E2E tests.

Verification:

All six health endpoint tests passed across
the three backend services.

Limitations:

Readiness checks do not yet verify PostgreSQL,
Kafka, or other external dependencies.

### 5.9 Automated Testing

Purpose:

To establish repeatable foundation verification.

AI Contribution:

- Generated unit test examples.
- Generated E2E test cases.
- Suggested shared application configuration.
- Assisted with Jest compatibility investigation.
- Suggested debugging commands.

Verification:

| Service | Unit Tests | E2E Tests | Total Passed |
| --- | --- | --- | --- |
| Auth Service | 5 | 4 | 9 |
| Session Service | 5 | 4 | 9 |
| Response Service | 5 | 4 | 9 |
| Total | 15 | 12 | 27 |

All 27 tests passed during the recorded test runs.

These results cover foundation functionality only.

## 6. AI Mistakes and Debugging

### 6.1 Incorrect API Test URL

AI-Generated Suggestion:

The initial E2E test requested:

```text
GET /not-found
```

The test expected a structured JSON response.

Observed Result:

The request returned an Express HTML 404 response.

Impact:

Three E2E tests failed across the backend services.

Investigation:

- Inspected HTTP response headers.
- Inspected raw response content.
- Tested a registered controller exception.
- Compared prefixed and non-prefixed runtime URLs.

Actual Findings:

| Endpoint | Result |
| --- | --- |
| /not-found | HTML 404 |
| /api/v1/not-found | JSON 404 |

Correction:

The E2E test was updated to use:

```text
GET /api/v1/not-found
```

No production exception filter changes were required.

Verification:

All three corrected API error tests passed.

Learning Point:

AI-generated tests must be checked against the actual
application routing configuration.

A failing test does not automatically indicate that
production implementation is incorrect.

### 6.2 Node.js Upgrade Did Not Resolve Jest Error

Observed Error:

```text
Must use import to load ES Module
```

AI Suggestion:

Upgrade Node.js to improve compatibility with
the installed framework and dependencies.

Observed Result:

The Node.js upgrade alone did not resolve the
Jest module-loading error.

Further Investigation:

- Checked installed dependency versions.
- Verified native Node.js module loading.
- Inspected Jest configuration.
- Tested experimental VM module support.

Successful Configuration:

```bash
node --experimental-vm-modules ./node_modules/jest/bin/jest.js
```

Verification:

Unit and E2E tests successfully executed across
all three services.

Learning Point:

Runtime compatibility and test-runner compatibility
must be investigated separately.

Limitation:

The experimental VM modules warning remains.

### 6.3 TypeScript Root Directory Configuration

Observed Error:

```text
TS5011
```

Impact:

Test compilation failed.

AI Contribution:

Suggested explicit rootDir configuration in
TypeScript configuration files.

Resolution:

- Configured rootDir in tsconfig.json.
- Configured the build root directory in
  tsconfig.build.json.

Verification:

Automated tests compiled successfully.
Earlier production builds also completed successfully.

Learning Point:

Development, testing, and production build
configurations may require different source boundaries.

### 6.4 Missing Git Ignore Configuration

Observed Issue:

The root .gitignore file was empty.

Impact:

Local environment files were not protected by
Git ignore rules.

AI Contribution:

Suggested ignore rules and Git verification commands.

Developer Actions:

- Checked environment file existence.
- Checked Git tracking status.
- Inspected ignore configuration.
- Updated the root .gitignore.
- Verified effective ignore rules.

Verification:

All three service .env files were ignored.

No nested .env files were found in the Git index.

The .env.example files remained available for tracking.

Learning Point:

Security configuration must be verified through actual
Git commands rather than assumed from documentation.

## 7. AI Output Validation Process

The validation process used during development includes:

1. Reviewing the suggested implementation.
2. Applying changes to the local development environment.
3. Executing the relevant commands.
4. Inspecting actual terminal output.
5. Investigating errors and unexpected behavior.
6. Updating the implementation or test configuration.
7. Re-running automated tests.
8. Recording verified results.

Passing tests provide evidence for the tested behavior.
They do not establish complete correctness or security.

## 8. Accepted, Modified, and Deferred Suggestions

| Suggestion | Decision | Reason |
| --- | --- | --- |
| Three backend services | Adopted for foundation | Matches assignment requirement |
| Shared configureApp function | Adopted | Consistent runtime and test configuration |
| Global ValidationPipe | Adopted | Consistent input validation |
| Structured exception filter | Adopted | Consistent versioned API errors |
| Swagger integration | Adopted | API documentation |
| Terminus health endpoints | Adopted | Basic service health verification |
| Initial non-prefixed 404 test | Modified | Did not match API namespace behavior |
| Node.js upgrade as Jest fix | Insufficient alone | Error remained after upgrade |
| Experimental VM modules | Adopted | Verified Jest compatibility |
| Transactional Outbox Pattern | Pending | Requires mentor confirmation |
| Redis integration | Deferred | Requires performance justification |
| Additional unmatched route middleware | Not implemented | Current API tests pass without it |

## 9. Responsible AI Usage Guidelines

The following guidelines apply throughout development:

- Do not blindly accept generated code.
- Understand implementation behavior before submission.
- Validate important suggestions using actual execution.
- Do not fabricate test results or performance metrics.
- Do not expose credentials or private keys to AI tools.
- Record significant AI assistance in AI_LOG.md.
- Record incorrect suggestions and their corrections.
- Seek mentor confirmation for ambiguous requirements.
- Use official documentation for important technical
  decisions.
- Avoid unnecessary architectural complexity.
- Be prepared to explain and modify implemented code.

These guidelines represent the intended development
process and must be followed in subsequent phases.

## 10. Developer Understanding and Reflection

The developer should independently complete this section
after reviewing the implementation.

### 10.1 Concepts Understood

Developer reflection: Pending.

Topics to review:

- NestJS dependency injection.
- Modules, controllers, and services.
- Environment-based configuration.
- Global validation.
- Exception filters.
- API versioning.
- Unit and E2E testing.
- Git ignore rules.

### 10.2 Tasks That Could Be Completed Without AI

Developer reflection: Pending.

Describe which tasks can now be implemented
independently without AI assistance.

### 10.3 Tasks That Required AI Assistance

Developer reflection: Pending.

Describe which concepts or implementation tasks
required additional assistance and why.

### 10.4 Independent Implementation Exercise

Developer verification: Pending.

Suggested exercise:

- Create a small NestJS endpoint independently.
- Define and validate a DTO.
- Handle an invalid request.
- Write an automated test.
- Explain the complete request lifecycle.

### 10.5 Lessons Learned

Developer reflection: Pending.

Record personal learning outcomes based on actual
development and debugging experience.

## 11. AI Usage in Future Development

AI assistance may be used for:

- Understanding PostgreSQL and TypeORM.
- Reviewing database schema alternatives.
- Understanding JWT authentication.
- Exploring Kafka producer and consumer behavior.
- Reviewing concurrency and idempotency strategies.
- Understanding WebSocket communication.
- Investigating test failures.
- Reviewing performance measurements.

The developer should first attempt to understand
requirements and design implementation approaches
independently.

Significant AI assistance must be documented.

## 12. Part 2 AI Utilization

Part 2 involves auditing and optimizing the assigned
production application.

Current Status: Not Started.

AI usage in Part 2 will be documented after access
to the assigned application is provided.

Production source code and confidential information
must not be shared with external AI tools unless
explicitly permitted by company policy.

## 13. Current Limitations

- The architecture has not been fully implemented.
- Mentor confirmation of selected design decisions
  is pending.
- Business functionality testing is pending.
- Database and Kafka integration are pending.
- Performance and reliability testing are pending.
- Independent developer reflections are pending.
- Final foundation build and audit verification
  remains pending confirmation.

## 14. Conclusion

AI assistance has been used extensively during
project planning, architecture drafting, backend
foundation implementation, testing, debugging,
and documentation.

Generated suggestions were evaluated through
development commands, HTTP requests, and automated
tests where applicable.

The recorded foundation tests passed successfully.

Incorrect or insufficient AI suggestions were
identified and corrected during development.

The remaining project phases require further
implementation, independent developer understanding,
mentor feedback, and actual technical verification.

This report will be maintained throughout the
internship assignment.

## 15. Detailed AI Usage Log

Refer to the following file for individual AI
interaction records:

[AI_LOG.md](../AI_LOG.md)


# Day 3 – AI Utilization and Justification Report

**Date:** December 10, 2026

**Project:** Real-Time Live Polling & Feedback Platform

**Phase:** PostgreSQL Database Foundation

**Developer:** Aniket Gosavi

**AI Tool:** OpenAI ChatGPT

**Branch:** `feat/database-foundation`

## 1. Objective

The objective of this phase was to establish a structured, secure, testable, and reproducible PostgreSQL database foundation for the three backend services.

AI was used for technical guidance, implementation assistance, code generation, troubleshooting, test preparation, and documentation.

AI-generated outputs were not treated as automatically correct. Implementation results were evaluated through local execution and database verification.

## 2. Areas of AI Utilization

| Area | Purpose of AI Assistance | Validation Method |
|---|---|---|
| PostgreSQL configuration | Docker Compose configuration | Container health and database connectivity |
| Database architecture | Schema ownership and relationships | PostgreSQL catalogue inspection |
| TypeORM configuration | Database connection and entity configuration | Backend builds and integration tests |
| Database entities | Column definitions and relationships | Migration execution and schema inspection |
| Constraints | Data integrity and duplicate prevention | SQL constraint tests |
| Indexes | Query performance considerations | EXPLAIN ANALYZE |
| Migrations | Schema version management | Migration execution and catalogue verification |
| Seed scripts | Reproducible development fixtures | Record counts and integrity checks |
| Concurrency | Duplicate submission prevention | Concurrent SQL insert tests |
| Database permissions | Least-privilege service access | Role and permission tests |
| Integration testing | Backend and database connectivity | Jest and Supertest |
| Troubleshooting | Development environment issues | Command execution and output inspection |
| Documentation | Technical report preparation | Comparison with implementation evidence |

## 3. Level of AI Assistance

AI assistance during this phase was substantial.

ChatGPT provided implementation examples, complete code drafts, PowerShell commands, SQL scripts, TypeORM entity definitions, migration guidance, automated test scripts, and documentation drafts.

The developer executed commands in the local development environment, provided terminal outputs, and participated in troubleshooting.

The generated implementation must continue to be reviewed and understood by the developer before final submission.

AI-generated implementation is not represented as independently authored work.

## 4. Significant AI-Assisted Activities

The following prompt descriptions are summaries of the interactions rather than verbatim transcripts.

### Activity 1: Database Architecture

**Prompt summary:** Design the PostgreSQL database foundation for three independently runnable backend services.

**AI output:**

- Shared PostgreSQL database with separate service-owned schemas.
- Entity and relationship definitions.
- Database roles and permission boundaries.
- Primary keys, foreign keys, unique constraints, and check constraints.

**Design rationale:**

Separate schemas provide logical ownership boundaries while maintaining relational integrity through PostgreSQL constraints.

**Validation:**

Schema ownership, role permissions, table relationships, and database constraints were inspected and tested.

**Limitation:**

A shared PostgreSQL instance introduces infrastructure coupling between services.

### Activity 2: TypeORM Integration

**Prompt summary:** Configure TypeORM database connectivity for all three NestJS services.

**AI output:**

- Environment-based database configuration.
- TypeORM asynchronous module initialization.
- Entity registration.
- Database readiness checks.
- Explicit migration configuration.

**Validation:**

All three services successfully built and connected to the expected database using their assigned database roles.

The database integration E2E tests passed.

### Activity 3: Database Constraints and Indexes

**Prompt summary:** Implement and verify relational integrity, duplicate prevention, and indexes.

**AI output:**

- Foreign key relationships.
- Unique constraints for event identifiers and participant responses.
- Check constraints.
- Query-oriented indexes.
- SQL verification scripts.

**Validation:**

Database tests confirmed constraint enforcement and the presence of 18 business-table indexes.

Fourteen representative SQL query execution plans were examined.

**Limitation:**

The initial query analysis used a small seeded dataset. Production-scale performance has not yet been established.

### Activity 4: Seed Data Generation

**Prompt summary:** Prepare deterministic development and testing data for users, sessions, polls, options, memberships, and responses.

**AI output:**

- Fixed UUID-based seed records.
- Transactional seed scripts.
- Environment safety checks.
- Seed integrity verification.
- Repeated seed execution verification script.

**Validation:**

A total of 112 seed records across seven business tables were verified.

All ten seed integrity checks passed.

**Limitation:**

The separate repeated-execution fingerprint test has been prepared, but its execution results remain pending confirmation.

### Activity 5: Database Concurrency Testing

**Prompt summary:** Verify that simultaneous insert attempts cannot create duplicate participant responses.

**AI output:**

- Concurrent PowerShell jobs.
- Independent PostgreSQL connections.
- SQL conflict handling.
- Duplicate detection and cleanup procedures.

**Validation:**

| Metric | Observed Result |
|---|---:|
| Concurrent insert attempts | 24 |
| Successful inserts | 6 |
| Duplicate inserts prevented | 18 |
| Unexpected errors | 0 |

Temporary test records were removed, and seed integrity was verified again.

**Limitation:**

These tests validate database-level concurrency behaviour. They do not yet validate Kafka event processing or concurrent HTTP submission APIs.

### Activity 6: Backend Integration Testing

**Prompt summary:** Prepare integration tests for all three backend services using an isolated PostgreSQL database.

**AI output:**

- Jest and Supertest test suites.
- Database connection verification.
- Service role verification.
- Entity registration checks.
- Liveness and readiness endpoint tests.
- Structured error-response tests.

**Validation:**

All 24 E2E integration tests passed.

All 15 unit tests also passed.

### Activity 7: Consolidated Verification

**Prompt summary:** Execute remaining service verification tasks together to reduce manual execution time.

**AI output:**

A consolidated PowerShell procedure covering builds, unit tests, linting, production dependency audits, E2E tests, seed integrity, and Git whitespace validation.

**Validation:**

The remaining consolidated verification completed in 68.11 seconds.

All application tests passed. Git whitespace verification identified two documentation formatting issues.

## 5. AI Mistakes and Corrections

### Issue 1: Reserved PostgreSQL Identifier

An earlier AI-assisted database role configuration used `session_user` as a role name.

PostgreSQL treats `SESSION_USER` as a special SQL identifier. This caused role creation problems and an unintended role resolution during a grant operation.

**Correction:**

The service role was renamed to `session_service_user`.

Role creation, schema ownership, and database access were subsequently verified.

**Learning point:**

Generated SQL identifiers must be checked against database-specific syntax and reserved identifiers.

### Issue 2: Incorrect Working Directory Handling

An earlier command loop used relative service paths in a way that resulted in repeated execution against the Response Service instead of independently verifying all three services.

**Correction:**

Absolute service paths and explicit directory handling were introduced.

Subsequent builds and integration tests verified each service independently.

**Learning point:**

Automation scripts must validate their execution context rather than assume the current working directory.

### Issue 3: Documentation Whitespace

AI-assisted documentation contained trailing whitespace.

Git whitespace validation detected the issue in `docs/architecture.md`.

**Correction procedure:**

A PowerShell whitespace cleanup procedure was provided.

Final verification of the correction remains pending confirmation.

**Learning point:**

Generated documentation should undergo repository formatting checks before committing.

### Issue 4: Verification Script Availability

An attempted verification command failed because the referenced PowerShell script was not present at the expected location.

The complete script and file creation instructions were subsequently provided.

The exact reason for the missing file was not established.

**Learning point:**

Required script paths should be verified before execution.

## 6. Alternative Approaches Considered

| Decision | Alternative | Rationale for Selected Approach |
|---|---|---|
| Separate PostgreSQL schemas | Independent databases | Simpler local infrastructure and relational integrity |
| Explicit migrations | Automatic schema synchronization | Reviewable and reproducible schema changes |
| Database unique constraints | Application-only duplicate checks | Stronger protection against concurrent inserts |
| Query-based aggregation | Precomputed aggregates | Lower initial implementation complexity |
| Sequential testing | Parallel testing | Reduced resource contention on the development machine |
| Isolated test database | Testing against development data | Protection of development records |

These decisions should be reassessed when application requirements, mentor feedback, and performance measurements justify changes.

## 7. Responsible AI Usage

The following practices guide AI-assisted development:

- Generated code must be reviewed before final submission.
- Implementation decisions must be explainable without AI assistance.
- Test results must be based on actual execution.
- Credentials and production secrets must not be committed.
- AI-generated suggestions must be validated against project requirements.
- Known errors and limitations must be documented.
- Unverified functionality must not be represented as completed.
- Significant AI interactions must be recorded in `AI_LOG.md`.

## 8. Verified Results

| Verification Category | Result |
|---|---|
| Database verification tests and groups | 63/63 passed |
| Backend unit tests | 15/15 passed |
| Backend E2E integration tests | 24/24 passed |
| Additional seed integrity checks | 10/10 passed |
| Backend builds | 3/3 passed |
| Lint errors | 0 |
| Lint warnings | 0 |
| Reported production dependency vulnerabilities | 0 |

These results establish the verified state of the current database and backend foundation.

## 9. Pending Validation

The following AI-assisted outputs require additional execution evidence:

- Complete migration rollback and reapplication verification.
- Repeated seed execution and fingerprint comparison.
- Synthetic 100,000-record index benchmark.
- Final Git whitespace and secret protection checks.
- Development dependency vulnerability review.
- Independent developer review of generated implementation.

Application-level Kafka processing, authentication workflows, real-time communication, and load testing remain outside the completed database foundation verification.

## 10. Developer Learning and Self-Assessment

The technical concepts covered during this phase include:

- PostgreSQL schema ownership.
- Relational database normalization.
- Primary and foreign keys.
- Unique and check constraints.
- Database transactions.
- Database-level concurrency control.
- TypeORM entities and migrations.
- Database indexing and execution plans.
- Least-privilege database access.
- Seed idempotency.
- Unit and integration testing.

The developer should complete the following personal assessment before final submission:

- Concepts that can be explained independently: [To be completed by developer]
- Components that can be implemented without AI: [To be completed by developer]
- AI-generated code independently reviewed: [To be completed by developer]
- Areas requiring additional practice: [To be completed by developer]
- Implementation decisions personally evaluated or modified: [To be completed by developer]

This section is intentionally left for the developer's own assessment rather than generating unsupported claims of independent understanding.

## 11. Conclusion

AI provided substantial implementation and troubleshooting assistance during the database foundation phase.

Local execution and testing provided evidence for the verified implementation behaviour.

The developer remains responsible for understanding the generated code, evaluating architectural decisions, addressing outstanding limitations, and demonstrating the implementation independently during the final technical evaluation.

# Day 4 — Authentication and Authorization: AI Utilization and Justification

## 1. AI Tool Used

- Tool: ChatGPT
- Implementation area: Authentication and Authorization
- Purpose: Technical guidance, implementation assistance, debugging, automated test development, security analysis, and documentation.

AI provided substantial assistance in preparing implementation code, configuration, test cases, debugging recommendations, and technical documentation.

The generated suggestions were applied and tested in the local development environment. Successful test execution provides evidence of tested behavior but does not independently establish complete correctness or security.

## 2. Areas of AI Assistance

| Area | AI Contribution | Validation Method |
|---|---|---|
| Authentication architecture | Suggested JWT-based authentication and RS256 signing | Architecture review and JWT tests |
| Registration | Suggested DTOs, service logic, and duplicate email handling | HTTP and E2E tests |
| Password security | Suggested bcrypt hashing and byte-length validation | Password security tests |
| Login | Suggested credential verification and generic authentication errors | Login unit and E2E tests |
| JWT authentication | Generated configuration, strategy, and guard implementations | JWT security and profile tests |
| Authorization | Suggested Roles decorator and RolesGuard | RBAC E2E tests |
| Rate limiting | Suggested named throttler configuration | HTTP security and E2E tests |
| Database concurrency | Suggested concurrent registration test scenarios | Concurrent HTTP tests |
| API documentation | Generated Swagger decorators and contract tests | OpenAPI E2E tests |
| Technical documentation | Assisted with architecture, README, and testing reports | Local review required |

## 3. Significant AI-Assisted Requests

The following entries summarize the implementation requests rather than reproducing exact historical prompts.

| ID | Request Summary | AI Output |
|---|---|---|
| AUTH-AI-01 | Design the authentication module | Authentication architecture and implementation plan |
| AUTH-AI-02 | Implement registration and password security | DTOs, user service, registration logic, and validation |
| AUTH-AI-03 | Implement secure login | Credential verification and safe user response mapping |
| AUTH-AI-04 | Implement RS256 JWT authentication | RSA key generation, JWT configuration, and authentication guards |
| AUTH-AI-05 | Implement role-based authorization | Role metadata decorator and authorization guard |
| AUTH-AI-06 | Implement authenticated profile retrieval | Protected endpoint and account-state verification |
| AUTH-AI-07 | Implement API security | Helmet, CORS, and rate limiting configuration |
| AUTH-AI-08 | Prepare automated authentication tests | Unit tests, E2E tests, and concurrency scenarios |
| AUTH-AI-09 | Debug implementation and testing errors | Corrective changes and verification commands |
| AUTH-AI-10 | Prepare technical documentation | Authentication design, architecture updates, README, and testing reports |

## 4. Technical Decisions and Justification

### 4.1 RS256 Instead of HS256

AI suggested asymmetric JWT signing because the project contains independently runnable services.

RS256 allows the Authentication Service to retain the private signing key while other services can verify tokens using the public key.

This reduces the need to distribute signing credentials across services.

Cross-service verification remains pending implementation.

### 4.2 bcrypt Password Hashing

AI suggested bcrypt with a cost factor of 12.

The implementation uses salted password hashing rather than reversible encryption or plaintext password storage.

The cost factor is an initial configuration. Its suitability under realistic authentication workloads requires benchmarking.

### 4.3 Database-Level Duplicate Protection

AI identified the possibility of concurrent requests passing the initial email availability check.

The PostgreSQL unique email constraint provides the final duplicate registration protection.

Application-level checks improve error handling but do not replace database constraints.

Concurrent registration behavior was included in the E2E testing suite.

### 4.4 Public Registration Role Restriction

Public registration assigns the PARTICIPANT role.

Accepting unrestricted role values from clients would create a privilege escalation risk.

Host provisioning and Admin-specific permissions remain subject to requirement confirmation.

### 4.5 In-Memory Rate Limiting

Named throttlers were selected for independent registration, login, and general API limits.

Redis-based distributed rate limiting was not introduced during this implementation phase.

The current approach is limited to a single application instance.

## 5. AI-Generated Mistakes and Corrective Actions

### Issue 1 — Unsupported Validation Decorator

**AI suggestion:** Use MaxByteLength from class-validator.

**Problem:** The installed package did not export the suggested decorator, resulting in a TypeScript compilation error.

**Correction:** Implemented a custom validator using Buffer.byteLength() to enforce the bcrypt UTF-8 byte-length limitation.

**Validation:** The corrected implementation compiled successfully, and dedicated validator tests passed.

**Lesson:** AI-generated imports and library APIs must be checked against installed dependency versions.

### Issue 2 — Unicode Request Encoding

**AI suggestion:** Execute a PowerShell registration test containing Unicode password characters.

**Problem:** The initial request encoding did not preserve the intended Unicode input, resulting in an unexpected successful registration.

**Correction:** Updated the HTTP request script to send UTF-8 encoded JSON.

**Validation:** The corrected registration verification passed all 12 cases.

**Lesson:** Test data encoding must be verified before interpreting validation results.

### Issue 3 — Invalid Registration Test Fixtures

**AI suggestion:** Generate unique test email addresses using multiple UUID values.

**Problem:** The generated email local-part exceeded the supported length, causing valid registration scenarios to return HTTP 400.

**Correction:** Shortened generated identifiers and added a fixture length assertion.

**Validation:** The corrected registration and application E2E suites passed all 24 tests.

**Lesson:** A failing test may indicate incorrect test fixtures rather than a production implementation defect.

### Issue 4 — Rate Limiting Configuration

**AI suggestion:** Retrieve dynamic rate limit configuration through the Express application object.

**Problem:** The initial implementation produced unexpected HTTP 500 responses during registration and login security tests.

**Initial result:** 8 of 14 manual security tests passed.

**Correction:** Replaced the dynamic lookup approach with named throttlers and explicit endpoint-level throttler selection.

**Final result:** All 14 manual security tests passed.

**Lesson:** Framework configuration should follow supported integration patterns and be verified through regression testing.

### Issue 5 — Incorrect Static Analysis Tool

**AI suggestion:** Execute ESLint for final source code verification.

**Problem:** ESLint could not find a configuration file because the project uses Oxlint instead.

**Investigation:** Inspected installed dependencies and the existing package.json lint script.

**Correction:** Retained the existing project tooling and executed:

`npm run lint -- --deny-warnings`

**Actual result:**

- Files analyzed: 57
- Rules applied: 96
- Errors: 0
- Warnings: 0
- Execution time: 14 milliseconds

**Lesson:** Existing project configuration must be inspected before recommending new commands or dependencies.

## 6. Suggestions Replaced or Deferred

| Suggestion | Decision | Reason |
|---|---|---|
| Unsupported MaxByteLength import | Replaced | Not available in the installed package |
| Long UUID-based email fixtures | Replaced | Generated invalid email addresses |
| Dynamic Express-based throttler configuration | Replaced | Produced unexpected HTTP 500 responses |
| ESLint configuration | Not required | Existing project uses Oxlint |
| Redis-based distributed rate limiting | Deferred | Additional infrastructure is not currently justified |
| Refresh token implementation | Deferred | Requires additional lifecycle and security design |
| Immediate JWT revocation | Deferred | Requires a defined revocation strategy |
| RSA key rotation | Deferred | Requires additional key lifecycle management |

## 7. Verification Evidence

| Verification | Latest Confirmed Result |
|---|---|
| Unit tests | 83/83 passed |
| Unit test suites | 11/11 passed |
| E2E tests | 120/120 passed |
| E2E test suites | 8/8 passed |
| Combined automated tests | 203 passed |
| Static analysis | Zero warnings and zero errors |
| Manual registration verification | 12/12 passed |
| Manual login verification | 12/12 passed |
| Manual JWT guard verification | 8/8 passed |
| Manual security verification | 14/14 passed |

Manual HTTP verification results are recorded separately from automated test totals.

Additional RBAC unit tests, final regression checks, dependency audits, and production Swagger browser verification remain pending confirmation.

## 8. Responsible AI Usage

AI-generated code and documentation must not be treated as automatically correct.

The implementation process includes local compilation, test execution, dependency inspection, database verification, and review of unexpected behavior.

The identified mistakes demonstrate why generated code requires validation.

No unexecuted test results or unmeasured production performance metrics are presented as verified outcomes.

Private RSA keys, database credentials, and authentication tokens must not be included in committed documentation or shared with AI tools.

## 9. Independent Understanding and Personal Reflection

This section must be completed by the developer using their own understanding.

- Authentication concepts I can explain independently:
- Implementation decisions I personally reviewed and approved:
- Code I modified or implemented independently:
- Problems I investigated independently:
- AI suggestions I questioned or corrected:
- Features I could implement without AI assistance:
- Areas where I still require further learning:

## 10. Conclusion

AI provided substantial assistance during the Authentication Service implementation.

The development process included several corrections to inaccurate or incompatible AI-generated suggestions.

The verified automated tests and static analysis results provide evidence of the implemented behavior under the tested conditions.

Independent understanding, code review, final regression verification, and subsequent cross-service integration remain essential before considering the authentication architecture complete.
---

# Day 5 — AI Utilization and Justification Report

**Date:** 11 December 2026

**Development Phase:** Session Management

**Service:** Session Service

**Branch:** `feat/session-management`

**AI Tool:** ChatGPT

## 1. Objective

The objective of AI assistance during this development phase was to support technical design, implementation, debugging, testing, documentation, and understanding of session management concepts.

AI assistance was used extensively throughout this phase, including the generation of implementation code, regression test scripts, configuration files, and technical documentation.

Generated outputs required local execution, compatibility checks, and technical review.

## 2. Areas of AI Assistance

| Area | Purpose |
|---|---|
| Session architecture | Design service responsibilities and workflows |
| JWT authentication | Implement cross-service token verification |
| Session CRUD | Generate controllers, services, and DTOs |
| Join code generation | Implement cryptographically secure identifiers |
| Session lifecycle | Design controlled state transitions |
| Database transactions | Protect concurrent operations |
| Participant joining | Implement idempotent membership creation |
| State recovery | Design participant-specific session snapshots |
| Security | Configure rate limiting, CORS, and Helmet |
| Testing | Generate functional regression scripts |
| Debugging | Analyze compilation and runtime errors |
| Documentation | Prepare technical and testing reports |

## 3. Significant AI Interactions

The following prompt summaries describe the main areas where AI assistance was requested.

### Interaction 1 — Session Management Architecture

**Prompt summary:**

Provide a step-by-step implementation plan for Session Management using the existing NestJS, PostgreSQL, and JWT architecture.

**AI contribution:**

- Proposed service responsibilities.
- Defined session lifecycle transitions.
- Suggested API endpoints.
- Proposed host ownership restrictions.
- Suggested participant-specific response structures.

**Validation:**

The proposed architecture was implemented incrementally and tested through session CRUD and lifecycle regression scripts.

**Observed result:**

- Session CRUD: 20/20 tests passed.
- Session lifecycle: 18/18 tests passed.

### Interaction 2 — Cross-Service Authentication

**Prompt summary:**

Implement JWT verification in the Session Service using the Auth Service public RSA key.

**AI contribution:**

- JWT verification configuration.
- Passport JWT strategy.
- Authentication guard.
- Role-based authorization guard.
- Current user decorator.
- Auth module integration.

**Justification:**

Local JWT verification avoids an additional authentication service network request for each protected session API operation.

**Validation:**

Authenticated host operations succeeded. Unauthorized access, missing tokens, and incorrect roles were rejected in the regression tests.

### Interaction 3 — Session CRUD and Join Codes

**Prompt summary:**

Implement session creation, listing, filtering, pagination, retrieval, updating, deletion, and secure join code generation.

**AI contribution:**

- Request and response DTOs.
- Session controller and service implementation.
- Parameterized search queries.
- Pagination logic.
- Cryptographic join code generation.
- Host ownership checks.

**Validation:**

The session creation workflow was executed locally, and the created session was inspected in PostgreSQL.

The CRUD regression suite passed all 20 tests.

### Interaction 4 — Session Lifecycle and Concurrency

**Prompt summary:**

Implement session start and end operations with transaction-based concurrency protection.

**AI contribution:**

- Pessimistic locking strategy.
- Lifecycle transition validation.
- Transactional start and end operations.
- Closing open polls when a session ends.
- Concurrent lifecycle regression tests.

**Validation:**

Concurrent start and end requests were tested.

The lifecycle regression suite passed all 18 tests.

The automatic closing of existing open polls requires additional integration verification during Poll Management development.

### Interaction 5 — Participant Joining

**Prompt summary:**

Implement secure participant joining using join codes while preventing duplicate membership records.

**AI contribution:**

- Join request DTO.
- Participant-safe response DTOs.
- Separate joining service.
- Shared session locking.
- Conflict-safe membership insertion.
- Concurrent joining tests.

**Issue identified:**

The initially suggested TypeORM query builder conflict-handling method was unavailable in the installed version.

**Modification:**

The unsupported method was replaced with parameterized PostgreSQL SQL:

```sql
INSERT INTO session.session_participants (
    session_id,
    participant_id
)
VALUES ($1, $2)
ON CONFLICT (session_id, participant_id)
DO NOTHING
RETURNING id;
```

**Validation:**

The final participant joining regression passed all 18 test cases after resolving a rate limit conflict.

### Interaction 6 — Late Joiner and State Recovery

**Prompt summary:**

Implement participant state recovery and return active polls to participants joining an ongoing session.

**AI contribution:**

- Participant state endpoint.
- Membership validation.
- Active poll retrieval.
- Participant-specific option mapping.
- State recovery and late-joiner regression scripts.

**Issue identified:**

The initial late-joiner test assumed that an unjoined seeded participant was available.

All seeded participants were already members of the selected live session.

**Modification:**

The test setup was updated to register a new participant before joining the existing session.

**Validation status:**

Completion was reported by the developer. Detailed final console evidence remains to be recorded.

### Interaction 7 — Security Configuration

**Prompt summary:**

Implement Helmet, CORS restrictions, user-based rate limiting, and security regression tests.

**AI contribution:**

- Security configuration validation.
- Shared application configuration.
- User-based throttler guard.
- Dedicated participant joining rate limit.
- Security regression scripts.

**Issue identified:**

An initial security regression execution failed six Helmet and CORS checks.

**Modification:**

The shared application configuration and bootstrap integration were reviewed and updated.

**Validation status:**

A subsequent 18/18 test summary was reported. The exact invocation and restored runtime security configuration require confirmation.

### Interaction 8 — Regression Testing and Debugging

**Prompt summary:**

Analyze failed regression test output and resolve HTTP 429 responses.

**AI contribution:**

- Identified rate limit conflicts between functional tests and security controls.
- Suggested temporary environment variable overrides.
- Suggested separate functional and security regression execution.
- Introduced temporary runtime configuration logging.

**Issue identified:**

The participant joining regression initially returned HTTP 429 instead of the expected HTTP 409.

The initial environment variable override did not affect the already running service.

**Modification:**

Temporary environment variables were set in the service terminal before restarting the Session Service.

**Validation:**

The participant joining regression subsequently passed all 18 tests.

Temporary overrides and debugging statements must be removed before final submission.

### Interaction 9 — Technical Documentation

**Prompt summary:**

Prepare Session Management technical documentation, architecture updates, testing reports, and AI utilization records.

**AI contribution:**

AI generated substantial documentation drafts describing the implemented features, architectural decisions, observed test results, encountered errors, and current limitations.

**Validation requirement:**

The developer must review the generated documentation against the actual repository implementation before committing it.

## 4. AI-Generated Errors and Corrections

| Issue | Detection Method | Correction |
|---|---|---|
| Unsupported TypeORM conflict API | TypeScript compilation error | Parameterized PostgreSQL conflict handling |
| Seed join codes rejected | Compatibility review | Accept existing alphanumeric seed codes |
| Late-joiner test setup assumption | Runtime test failure | Register a new participant |
| Missing security headers | Security regression tests | Review application bootstrap configuration |
| Functional tests exceeded rate limits | HTTP 429 responses | Separate functional and security testing |
| Environment override not applied | Repeated regression failure | Restart service with effective environment variables |

These issues demonstrate that AI-generated code and recommendations require compatibility checks and runtime validation.

## 5. Developer Execution and Verification

The developer performed the following activities locally:

- Installed required dependencies.
- Created and updated implementation files.
- Configured environment variables.
- Started and restarted backend services.
- Executed PostgreSQL commands.
- Ran compilation and unit tests.
- Executed API regression scripts.
- Shared actual error messages and console outputs.
- Applied corrections and reran failed tests.
- Prepared documentation for repository inclusion.

The implementation code, test scripts, and documentation were substantially AI-assisted.

The developer's independent design decisions and conceptual understanding should be recorded separately based on actual personal review.

## 6. Verified Technical Results

| Verification | Observed Result |
|---|---|
| Production build | Successful |
| Unit testing | 9/9 passed |
| Session CRUD | 20/20 passed |
| Session lifecycle | 18/18 passed |
| Participant joining | 18/18 passed |
| Swagger testing | 20/20 passed |
| Static analysis | 0 warnings and 0 errors |
| Production dependency audit | 0 reported vulnerabilities |

Additional regression suites require final evidence confirmation.

No formal load testing metrics were generated or claimed during this phase.

## 7. Justification for AI Usage

AI assistance was used to accelerate implementation, explain unfamiliar framework concepts, generate test coverage, identify compatibility issues, and structure technical documentation.

However, generated solutions were not automatically assumed to be correct.

Compilation, local service execution, database inspection, and regression testing were necessary to evaluate the generated outputs.

The extensive use of AI during this phase must be disclosed accurately during project evaluation.

## 8. Independent Learning and Reflection

The following section must be completed by the developer in their own words after reviewing the implementation.

### Concepts Understood

[Describe the concepts you can independently explain, including JWT verification, database transactions, pessimistic locking, idempotency, and rate limiting.]

### Independent Technical Decisions

[Describe decisions you personally evaluated or made, including the alternatives considered.]

### Ability to Implement Without AI

[Identify which components you could implement independently and which components still require further practice.]

### Most Important Learning

[Describe the most important technical lesson learned during this development phase.]

### Remaining Learning Areas

[Identify concepts that require additional study before the technical walkthrough.]

## 9. Responsible AI Usage

- AI-generated code requires manual review.
- Compilation success alone does not establish correctness.
- Test results must reflect actual execution.
- Performance metrics must not be fabricated.
- Credentials and private keys must not be included in AI prompts or committed to the repository.
- Any credentials previously exposed during debugging should be rotated.
- Temporary testing configurations must not remain active in the final application.
- AI assistance must be acknowledged accurately.
- The developer must be able to explain and modify the implementation during technical evaluation.

## 10. Conclusion

AI assistance contributed substantially to Session Management design, implementation, testing, debugging, and documentation.

Local execution identified multiple compatibility and configuration issues that required corrections.

The development phase demonstrates the importance of validating AI-generated outputs through compilation, database inspection, functional testing, and technical review.

Further independent practice and developer-authored reflection are required before the final technical evaluation.



---

## Day 6 — Poll and Quiz Management

### 1. Development Objective

Implement poll and quiz management within the
Session Service, including configuration validation,
CRUD operations, lifecycle management, concurrency
protection, and paginated retrieval.

### 2. AI Tool Used

Tool: ChatGPT

Date: 11 December 2026

Usage areas:

- Technical design assistance.
- Business rule definition.
- Code generation and implementation guidance.
- DTO validation.
- Database transaction design.
- Concurrency protection.
- Automated test generation.
- Debugging assistance.
- Technical documentation.

AI assistance was substantial during this phase.

### 3. AI Assistance Summary

| Area | AI Contribution |
|---|---|
| Poll architecture | Suggested module structure and responsibilities |
| Poll DTOs | Generated validation and response DTOs |
| Business validation | Suggested poll-specific configuration rules |
| Quiz configuration | Suggested correct-answer and points validation |
| Poll creation | Assisted with transactional implementation |
| Poll retrieval | Suggested batch option fetching |
| Poll modification | Assisted with update and deletion logic |
| Poll lifecycle | Suggested controlled state transitions |
| Concurrency | Recommended consistent locking order |
| Pagination | Assisted with filtering and response metadata |
| Testing | Generated automated functional test scripts |
| Swagger | Assisted with API documentation verification |
| Documentation | Drafted technical design and reporting sections |

### 4. Architectural Suggestions

AI suggested representing quizzes through an
isQuiz property instead of introducing a separate
poll type.

This approach reuses the existing choice poll
configuration and database structure.

AI also suggested:

- Session-first pessimistic locking.
- Transactional poll and option persistence.
- REPEATABLE READ isolation for related read queries.
- Batch option retrieval to avoid N+1 queries.
- Explicit host and participant response mapping.
- Offset-based pagination.
- Parameterized search queries.

These suggestions require developer understanding,
validation, and review against project requirements.

### 5. Design Decisions and Trade-offs

#### Pessimistic Locking

Suggested benefit:

Coordinate conflicting poll and session operations.

Trade-off:

Concurrent writes within the same session may
experience lock contention.

Validation:

Five concurrent poll creation requests completed
successfully with distinct poll positions.

Large-scale throughput remains unverified.

#### Batch Option Retrieval

Suggested benefit:

Avoid executing an individual option query for
every poll.

Trade-off:

Options must be grouped by poll ID in application
memory.

Performance improvement has not yet been quantified.

#### Offset Pagination

Suggested benefit:

Simple implementation and frontend integration.

Trade-off:

Large offsets may become expensive.

Cursor-based pagination may be evaluated later
if supported by performance measurements.

### 6. AI-Related Defect and Correction

Defect: Explicit null validation.

The earlier implementation used optional field
validation that allowed null values to bypass
validation.

An automated test submitted an explicit null
configuration value.

Expected response: HTTP 400.

Actual response: HTTP 201.

The invalid request created an additional poll.

Initial test execution:

- Passed: 27
- Failed: 3
- Total: 30

AI assisted in identifying the behavior of the
IsOptional decorator and suggested conditional
validation using ValidateIf.

The intended correction permits omitted optional
fields but rejects explicit null values for
non-nullable configuration fields.

The correction was reported as completed.

Final successful regression output must be
recorded before declaring the defect resolved.

### 7. Test Contract Modification

The original poll listing endpoint returned
an array of poll objects.

Pagination changed the response contract to
an object containing data and meta properties.

Existing retrieval tests required modification
to remain compatible with the new API contract.

AI assisted in updating the assertions while
preserving the original 22 test cases.

Final execution against the updated contract
requires confirmation.

### 8. Additional Debugging Assistance

Two local service endpoints were initially
unreachable.

AI suggested starting the Session Service and
Response Service in separate terminals.

A missing Swagger test file also caused a
MODULE_NOT_FOUND error.

AI provided the missing test script and
execution instructions.

These were local execution and test setup issues.

### 9. Validation of AI Suggestions

Validation activities included:

- Executing automated API tests.
- Inspecting actual HTTP responses.
- Checking database persistence.
- Executing concurrent creation requests.
- Reviewing role and ownership restrictions.
- Comparing expected and actual test results.

AI-generated code was not considered correct
solely because it was generated successfully.

Final regression evidence is maintained in
the testing and performance report.

### 10. Suggestions Deferred or Not Introduced

The following features were not introduced
during this implementation phase:

- Redis-based caching.
- Distributed rate limiting.
- Cursor-based pagination.
- Additional search indexes without measurements.
- Kafka lifecycle event broadcasting.
- Real-time WebSocket integration.

These features may be considered when justified
by functional or performance requirements.

### 11. Developer Contribution

The developer executed local setup commands,
integrated code into the repository, ran test
scripts, inspected terminal outputs, and
reported observed failures for investigation.

Independent design decisions, manual code changes,
and code review activities should be recorded
by the developer based on actual work performed.

### 12. Developer Reflection

Complete this section independently before
final submission.

- Which poll business rules can I explain?
- Why is the session row locked before the poll row?
- Why does IsOptional allow explicit null values?
- How does batch retrieval prevent N+1 queries?
- Why is REPEATABLE READ used for retrieval?
- What AI suggestions did I independently modify?
- Which parts could I implement without AI?
- What limitations did I identify independently?

### 13. Responsible AI Usage

AI-generated suggestions require technical review,
testing, and independent understanding.

No fabricated test results or performance
measurements are included in this report.

Implementation-level limits and lifecycle decisions
remain subject to project requirement review.

### 14. Conclusion

AI assisted extensively with implementation,
testing, debugging, and documentation during
the Poll and Quiz Management phase.

Automated testing identified a validation defect
that required correction.

The developer remains responsible for understanding
the implementation, validating its behavior,
and explaining architectural decisions during
the technical evaluation.


## Day 7 — Kafka assistance and justification

Date: 2026-12-12. Tool: ChatGPT. Assistance level: substantial code and documentation generation.

Prompt summaries: requested step-by-step Kafka implementation, complete event/consumer source files, lifecycle integration, debugging and documentation consolidation. AI proposed transactional outbox, partition keys, validation, retry and scoring logic, generated integration scripts and supplied source updates. Outbox acceptance before broker acknowledgment requires mentor confirmation.

Corrections: AI-generated lifecycle SQL caused text/varchar parameter ambiguity and HTTP 500; PostgreSQL logs identified the defect and explicit casts corrected it. A KafkaModule self-import was corrected. Jest configuration ambiguity was addressed by selecting jest.config.ts explicitly. Runtime extension installation was disabled to preserve restricted database permissions. The earlier ZIP download path assumption was incorrect for the developer's Windows configuration.

Validation: developer executed commands and supplied logs. Kafka smoke 5/5, Session unit 131/131, earlier Response unit 20/20, corrected integration 22/22, Session lint clean. Recovery, retry exhaustion and lifecycle ordering evidence remain incomplete. AI-generated documentation was reorganized from the uploaded archive; source code was not independently executed in this review.

Developer assessment: independent justification of outbox, offset commits, locking, retry policy and scoring remains to be completed. Personal learning reflection and whether the task could be completed without AI must be written by the developer, not inferred.

See [AI_LOG](../AI_LOG.md) for chronological records. The assistance accelerated implementation and debugging but does not establish independent understanding.


---

## Day 8 — AI Utilization for Real-Time WebSocket Integration

**Date:** 12 December 2026
**Project:** Real-Time Live Polling & Feedback Platform
**Developer:** Aniket Gosavi
**Implementation Phase:** Real-Time WebSocket Integration
**AI Tool:** ChatGPT

## 1. Purpose of AI Utilization

AI assistance was used during the implementation,
debugging, testing, and documentation of the realtime
communication layer.

The primary objectives were:

- Understand NestJS WebSocket architecture.
- Understand Socket.IO connection and room management.
- Design secure WebSocket authentication.
- Integrate realtime notifications with Kafka consumers.
- Understand JWT expiration handling.
- Develop integration testing scenarios.
- Diagnose implementation and regression failures.
- Prepare technical documentation.

AI-generated suggestions and code required local
implementation, execution, verification, and correction.

## 2. AI Utilization Summary

| Area | Purpose | Level of Assistance |
|---|---|---|
| WebSocket architecture | Component design and responsibilities | Substantial |
| Socket authentication | RS256 JWT verification | Substantial |
| Room authorization | Ownership and membership validation | Substantial |
| WebSocket gateway | Connection and event handling | Substantial |
| Secure adapter | Transport and origin configuration | Substantial |
| Broadcast service | Targeted notification delivery | Substantial |
| Kafka integration | Connect consumers with broadcasts | Substantial |
| Testing | Generate automated test scripts | Substantial |
| Debugging | Analyze errors and propose corrections | Substantial |
| Documentation | Draft technical documentation | Substantial |

AI assistance included implementation-level code,
not only conceptual explanations.

The generated implementation was evaluated through
local builds, automated tests, and integration testing.

## 3. Significant AI Interactions

The following entries summarize the purpose of
significant AI interactions.

They are prompt summaries rather than verbatim
conversation transcripts.

### 3.1 WebSocket Architecture

Prompt summary:

Design a secure realtime communication layer for
the existing NestJS and Kafka-based application.

AI suggested:

- Use Socket.IO within the Response Service.
- Separate authentication from room authorization.
- Create a dedicated realtime gateway.
- Create a dedicated broadcast service.
- Integrate Kafka consumers with realtime broadcasting.

Implementation outcome:

The realtime module was introduced within the
Response Service.

The existing service boundaries were preserved.

A separate fourth backend service was not introduced.

Justification:

The Response Service already consumes response and
lifecycle events, making it a suitable location for
initial realtime notification delivery.

Validation:

- Backend compilation.
- WebSocket authentication testing.
- WebSocket integration testing.

### 3.2 WebSocket Authentication

Prompt summary:

Implement secure Socket.IO authentication using
existing RS256 JWT access tokens.

AI suggested:

- Extract JWT from handshake authentication.
- Verify signatures using the Auth Service public key.
- Validate issuer, audience, and expiration.
- Validate authenticated user identity and role.
- Reject unauthorized connections.

Implementation outcome:

SocketAuthService was introduced.

The Response Service verifies JWTs without requiring
the Auth Service private signing key.

Justification:

Local token verification avoids an additional
authentication API request for every WebSocket
connection.

Validation:

- Valid Host JWT accepted.
- Valid Participant JWT accepted.
- Missing JWT rejected.
- Invalid JWT rejected.
- Tampered JWT rejected.

### 3.3 Room Authorization

Prompt summary:

Prevent unauthorized users from joining another
host's session or an unjoined participant session.

AI suggested:

- Use session-specific Socket.IO rooms.
- Use private user-specific rooms.
- Verify host ownership using PostgreSQL.
- Verify participant membership using PostgreSQL.
- Restrict participant room access to live sessions.

Implementation outcome:

RoomAuthorizationService was introduced.

Restricted cross-schema read permissions were added
for session ownership and membership validation.

Justification:

A valid JWT identifies the user but does not prove
that the user has permission to access a particular
session.

Resource-level authorization is therefore required.

Validation:

- Session owner allowed.
- Another host rejected.
- Joined participant allowed.
- Unjoined participant rejected.
- Private notification isolation verified within
  the tested observation window.

### 3.4 Secure Socket.IO Adapter

Prompt summary:

Configure secure WebSocket transport, allowed origins,
heartbeat intervals, and incoming message limits.

AI suggested:

- WebSocket-only transport.
- Environment-based origin allowlist.
- Configurable heartbeat intervals.
- Incoming message size limits.
- Disabled per-message compression.

Implementation outcome:

SecureIoAdapter and WebSocket configuration were
introduced.

An initial TypeScript compilation error occurred
during adapter implementation.

The adapter implementation was corrected and
subsequently compiled successfully.

Validation:

- Unauthorized origin rejected.
- Missing origin rejected.
- Backend build passed.
- Lint verification passed.

### 3.5 Realtime Broadcast Service

Prompt summary:

Create a reusable broadcast service for session,
poll, result, leaderboard, and submission events.

AI suggested:

- Session rooms for shared notifications.
- Private user rooms for submission notifications.
- Centralized event name constants.
- Dedicated broadcast methods.

Implementation outcome:

RealtimeBroadcastService was introduced.

Implemented notifications include:

- session:updated
- session:ended
- poll:opened
- poll:closed
- results:updated
- leaderboard:updated
- submission:processed
- submission:failed

Justification:

Centralized broadcasting avoids duplicating room
selection and event emission logic across consumers.

Result and leaderboard events currently indicate
that persistent data has changed.

Complete aggregate data is not yet included in
these notifications.

### 3.6 Kafka Consumer Integration

Prompt summary:

Connect existing Kafka lifecycle and response
consumers with the realtime broadcast service.

AI suggested:

- Import RealtimeModule into KafkaModule.
- Inject RealtimeBroadcastService.
- Broadcast validated lifecycle events.
- Broadcast submission status after persistence.
- Broadcast result and leaderboard invalidations.
- Preserve manual Kafka offset management.

Implementation outcome:

Kafka consumers were connected to the realtime layer.

Successful response processing follows this sequence:

1. Validate the Kafka event.
2. Persist the response transaction.
3. Publish processing status.
4. Broadcast realtime notifications.
5. Commit the Kafka consumer offset.

Broadcast failures are handled separately from
durable response processing.

Justification:

A temporary WebSocket notification failure should
not invalidate a successfully persisted response.

Validation:

The corrected integration test passed all 15
scenarios.

### 3.7 JWT Expiration Handling

Prompt summary:

Disconnect authenticated WebSocket clients when
their JWT access tokens expire.

AI suggested:

- Store the verified expiration timestamp.
- Schedule an expiration timer.
- Emit auth:expired before disconnection.
- Clear the timer when the socket disconnects.
- Reject reconnection using expired tokens.

Implementation outcome:

JWT expiration handling was integrated into the
Realtime Gateway.

Validation:

- Expired JWT rejected.
- Valid short-lived JWT accepted.
- Expiration notification received.
- Socket disconnected after expiration.
- Reconnection with expired JWT rejected.

Latest test result:

    4/4 PASS

Token revocation and immediate role-change enforcement
remain outside the current implementation.

### 3.8 Reconnection and State Recovery

Prompt summary:

Recover the latest session state when a participant
misses notifications during a network disconnection.

AI suggested:

- Reconnect using a valid access token.
- Rejoin the authorized session room.
- Fetch the latest session state using REST.
- Restore active polls.
- Resume receiving realtime notifications.

Implementation outcome:

Manual reconnection and state recovery were tested
using Socket.IO integration scripts.

The existing session state endpoint was reused:

    GET /api/v1/sessions/:id/state

Validation:

    6/6 PASS

Automatic React frontend reconnection and snapshot
reconciliation remain pending.

## 4. AI-Assisted Testing

AI assistance was used to draft automated testing
scripts covering authentication, authorization,
event delivery, expiration, and reconnection.

| Test Script | Purpose | Latest Result |
|---|---|---|
| test-websocket-auth.cjs | Authentication and origin validation | 7/7 PASS |
| test-websocket-integration.cjs | Room access and realtime notifications | 15/15 PASS |
| test-websocket-expiry.cjs | JWT expiration handling | 4/4 PASS |
| test-websocket-reconnection.cjs | Manual reconnection and state recovery | 6/6 PASS |

The scripts were executed against locally running
backend services.

AI-generated expected results were not treated as
actual execution results.

Only observed execution outcomes were recorded
as verified test evidence.

## 5. AI-Generated Errors and Corrections

### 5.1 TypeScript Adapter Compilation Error

Problem:

The initial SecureIoAdapter implementation produced
a TypeScript type compatibility error involving
Socket.IO server configuration.

Observed error category:

    TS2345

AI-generated issue:

The initial configuration object did not satisfy
the expected ServerOptions type.

Corrective action:

The adapter configuration was revised to satisfy
the required method signature.

Validation:

The corrected implementation compiled successfully.

Learning point:

AI-generated code must be checked against the
actual installed library versions and TypeScript
method signatures.

The final type assertion should receive additional
review because type assertions do not provide
runtime validation.

### 5.2 Missing Kafka Broadcast Integration

Problem:

The initial WebSocket integration test passed
only 7 of 15 scenarios.

Observed result:

    Passed: 7
    Failed: 8
    Total: 15

Several realtime notifications were not received.

Investigation:

Source inspection showed that some required
broadcast integration changes were missing.

Affected components included:

- KafkaModule.
- LifecycleConsumerService.
- ResponseConsumerService.

Corrective action:

- Added RealtimeModule integration.
- Connected lifecycle events to broadcast methods.
- Connected response processing to broadcast methods.
- Rebuilt and restarted the Response Service.
- Repeated the integration test.

Final result:

    Passed: 15
    Failed: 0
    Total: 15

Learning point:

Providing or generating implementation code does
not guarantee that the required changes have been
applied to the actual project files.

Source inspection and integration testing are
necessary to verify implementation completeness.

### 5.3 Automated Source Replacement Failure

Problem:

An AI-generated PowerShell replacement script
failed to locate the expected source code block.

Observed error:

    Success processing block not found. File unchanged.

Corrective action:

The complete corrected source file was provided
for manual replacement.

The actual project file was subsequently updated
and regression testing was repeated.

Validation:

- Response Service unit tests: 20/20 PASS.
- WebSocket integration tests: 15/15 PASS.

Learning point:

Text-based source replacement is sensitive to
formatting and differences between expected and
actual source content.

The exact reason for the failed text match was
not independently established.

Source-aware editing and direct file inspection
are preferable to fragile text replacement.

### 5.4 Authentication Rate-Limit Issue

Problem:

Repeated integration test execution triggered
HTTP 429 responses during authentication.

AI suggested:

Allow the configured authentication rate-limit
window to reset before repeating the tests.

Corrective action:

The affected integration and reconnection tests
were executed again after waiting.

Validation:

- Integration tests: 15/15 PASS.
- Reconnection tests: 6/6 PASS.

Learning point:

Test execution must account for existing security
controls rather than unnecessarily disabling them.

### 5.5 Temporary JWT Expiration Test Failures

Problem:

The expiration test suite temporarily passed
only 1 of 4 scenarios.

AI suggested checking:

- Public key configuration.
- JWT issuer and audience.
- Running service configuration.
- Test execution environment.

A subsequent execution passed all four tests.

The exact root cause was not established.

The issue must not be reported as a confirmed
configuration defect.

### 5.6 Incomplete Reconnection Test Output

Problem:

One reconnection test execution returned without
a complete test summary.

AI suggested:

- Repeat execution with Node.js diagnostic flags.
- Inspect the process exit code.
- Verify the complete test output.

Validation:

The subsequent execution passed all six scenarios
and returned exit code 0.

The exact cause of the earlier incomplete output
remains unconfirmed.

## 6. Accepted AI Suggestions

| Suggestion | Reason for Acceptance |
|---|---|
| Socket.IO integration | Supports room-based realtime communication |
| Local RS256 verification | Preserves signing-key separation |
| Dedicated authentication service | Separates token validation responsibilities |
| Dedicated room authorization service | Enforces resource-level permissions |
| Centralized broadcast service | Reduces duplicated notification logic |
| Private user rooms | Protects submission-specific notifications |
| JWT expiration timers | Limits expired authenticated connections |
| REST state recovery | Recovers missed notifications |
| Automated integration scripts | Provides repeatable functional verification |
| Best-effort broadcasting | Separates notification delivery from durable processing |

These suggestions were implemented or adopted in
the current architecture.

The developer must be able to explain and justify
each decision independently during evaluation.

## 7. Deferred Design Suggestions

### 7.1 Redis-Based Socket.IO Adapter

Redis-based coordination was deferred.

Reason:

The current implementation uses a single Response
Service instance.

Multi-instance broadcasting should be introduced
when horizontal scaling requirements justify it.

### 7.2 Immediate Session-End Room Eviction

Immediate removal of all clients from session
rooms was deferred.

Reason:

Responses accepted before session closure may
complete asynchronous processing after closure.

Connected clients may still require final result
notifications.

This decision requires further lifecycle and
authorization review.

### 7.3 Broadcast Coalescing

High-frequency result notification coalescing
was deferred.

Reason:

The aggregate APIs and frontend integration
are not yet complete.

The final strategy should be evaluated using
measured event frequency and API request volume.

### 7.4 Distributed Rate Limiting

Distributed WebSocket rate limiting was not
implemented during this phase.

Reason:

The initial implementation focuses on a single
service instance.

Message-level abuse protection remains a security
review item.

## 8. Independent Validation and Evidence

AI-generated implementation suggestions were
evaluated through the following activities:

- Local source file inspection.
- Dependency installation.
- TypeScript compilation.
- Application startup verification.
- Kafka consumer startup inspection.
- Automated unit testing.
- WebSocket integration testing.
- JWT expiration testing.
- Reconnection testing.
- Lint verification.
- Production dependency auditing.

### Latest Verified Regression Results

| Category | Passed | Failed |
|---|---:|---:|
| Session Service unit tests | 131 | 0 |
| Response Service unit tests | 20 | 0 |
| WebSocket authentication | 7 | 0 |
| WebSocket integration | 15 | 0 |
| JWT expiration | 4 | 0 |
| Reconnection | 6 | 0 |
| Total | 183 | 0 |

The results represent the latest successful
execution of each test category.

They do not establish that all possible defects
have been identified.

## 9. Responsible AI Usage

The following principles apply to AI-assisted
development:

- Do not treat generated code as automatically correct.
- Validate implementation against project requirements.
- Inspect actual source files before applying changes.
- Verify generated code using local execution.
- Record implementation failures honestly.
- Do not fabricate test results.
- Do not fabricate performance measurements.
- Do not commit private keys or environment secrets.
- Preserve existing service boundaries.
- Document unresolved limitations.
- Review AI-generated code before final submission.
- Explain implementation decisions independently.

AI assistance does not replace developer
responsibility for the submitted implementation.

## 10. Security and Confidentiality

The realtime implementation uses environment-based
configuration and public-key JWT verification.

Private signing keys and actual environment secrets
must not be included in source code, documentation,
Git commits, or shared AI prompts.

Synthetic JWTs and generated test credentials
are restricted to local testing.

Any accidentally disclosed development credentials
should be rotated.

The current dependency audit results do not replace
a complete application security assessment.

## 11. Developer Learning Objectives

The following concepts require independent
understanding before the final technical evaluation:

- WebSocket protocol and Socket.IO abstraction.
- HTTP requests versus persistent connections.
- JWT signature verification.
- RS256 private and public key separation.
- Authentication versus authorization.
- Socket.IO rooms and targeted broadcasting.
- Session ownership and participant membership.
- Kafka producer and consumer responsibilities.
- Manual Kafka offset management.
- Database transaction boundaries.
- Idempotent response processing.
- Eventual consistency.
- Best-effort realtime delivery.
- JWT expiration and connection cleanup.
- REST-based state recovery.
- Integration testing and regression testing.

Understanding must be demonstrated through
independent explanation and practical debugging.

## 12. Could the Implementation Be Completed Without AI?

The implementation is technically achievable using
official framework documentation, library references,
independent coding, and manual testing.

AI assistance accelerated component design,
implementation drafting, test generation, and
debugging during this phase.

However, the extent to which the developer could
independently reproduce the complete implementation
has not yet been assessed.

Independent implementation exercises and mentor
review are required to establish that capability.

## 13. Developer Reflection

The following questions must be answered by the
developer in their own words before final submission.

### What did I understand independently?

Developer reflection pending.

### Which AI-generated suggestion required the most correction?

Developer reflection pending.

### Which components can I implement without AI assistance?

Developer reflection pending.

### What would I change if implementing the realtime layer again?

Developer reflection pending.

### How did I verify that the generated code was correct?

Developer reflection pending.

These reflections must not be replaced with
AI-generated claims of personal understanding.

## 14. Remaining Verification

- Dedicated realtime service unit tests.
- Additional authorized-client payload validation tests.
- WebSocket message rate limiting.
- Room cleanup stress testing.
- Token revocation and role-change handling.
- Automatic frontend reconnection.
- Frontend event deduplication.
- Snapshot reconciliation.
- Multi-instance broadcasting evaluation.
- Remaining Kafka recovery verification.
- Load testing with 200 or more participants.

No unverified performance or production readiness
claims are included.

## 15. References

- NestJS WebSocket Gateways:
  https://docs.nestjs.com/websockets/gateways

- NestJS WebSocket Adapters:
  https://docs.nestjs.com/websockets/adapter

- Socket.IO Rooms:
  https://socket.io/docs/v4/rooms/

- Socket.IO Middleware:
  https://socket.io/docs/v4/middlewares/

- Socket.IO Disconnection Handling:
  https://socket.io/docs/v4/tutorial/handling-disconnections

- KafkaJS Documentation:
  https://kafka.js.org/docs/getting-started

These references are provided for independent
technical review.

They do not imply that every implementation decision
was independently derived from these references.

## 16. Related Project Documentation

- docs/architecture.md
- docs/realtime-websocket-design.md
- docs/kafka-integration-design.md
- docs/authentication-design.md
- docs/testing-performance-report.md
- AI_LOG.md

## 17. Conclusion

AI assistance contributed substantially to the
design, implementation, debugging, testing, and
documentation of the Day 8 realtime communication
layer.

Implementation-level suggestions required local
verification and correction.

The initial integration failures demonstrated
the importance of inspecting actual source files
and executing automated tests.

The latest successful regression executions
passed 183 checks.

Remaining security, recovery, frontend, and
performance work must be completed before final
production readiness assessment.

Independent understanding and developer reflection
remain essential requirements for the final
technical evaluation.

## Frontend and Deployment Phase

AI assistance was used extensively for frontend
implementation, Docker configuration, testing scripts,
debugging and documentation.

Generated suggestions were evaluated through builds,
runtime checks, manual verification and measured
performance benchmarks.

The submission optimization experiment was rejected
because it increased measured latency.

AI-generated code and documentation should not be
considered independently verified without supporting
implementation and test evidence.

See AI_LOG_013 for additional details.
