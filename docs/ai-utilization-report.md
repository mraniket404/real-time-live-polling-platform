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