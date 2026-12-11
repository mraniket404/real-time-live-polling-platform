# AI Utilization and Justification Report

## 1. Project Information

- Project: Real-Time Live Polling & Feedback Platform
- Developer: Aniket Gosavi
- AI Tool: ChatGPT
- Report Date: 9 December 2026
- Current Phase: Backend Foundation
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
