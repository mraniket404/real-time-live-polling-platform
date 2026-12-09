## Entry 003 — Requirements and User Stories

- Date: 2026-12-07
- Tool: ChatGPT
- Purpose: Requirements analysis and acceptance criteria preparation.
- Prompt Summary: Continue the project setup and prepare requirements and user stories based on the internship brief.
- AI Output: Draft requirements specification, user stories, acceptance criteria, and open design questions.
- Accepted or Rejected Changes: Pending developer review.
- Validation: Pending comparison with the official project brief.
- AI Mistakes Identified: Pending review.
- Could This Be Done Without AI?: Developer assessment pending.
- Learning Outcome: Developer reflection pending.

## Entry 004 — System Architecture Design

**Date:** December 7, 2026

**AI Tool:** ChatGPT

**Purpose:** Architecture exploration, technical concept explanations, design trade-off analysis, and initial architecture documentation.

**Prompt Summary:** Requested step-by-step assistance in designing the architecture of the Real-Time Live Polling & Feedback Platform, including service responsibilities, PostgreSQL ownership, Kafka communication, concurrency handling, idempotency, real-time communication, and failure recovery.

**AI Assistance Received:**

- Proposed three independently runnable NestJS services.
- Compared database ownership strategies.
- Suggested REST API endpoints and JWT verification.
- Proposed Kafka topics, partition keys, consumer groups, and retry policies.
- Explained concurrency problems and idempotent processing.
- Proposed submission reservations and the Transactional Outbox Pattern.
- Compared WebSocket and SSE approaches.
- Proposed Socket.IO room management and reconnection strategies.
- Generated an initial architecture document and Mermaid diagrams.

**Developer Decisions and Justifications:** Pending independent developer review.

**AI Suggestions Modified or Rejected:** Pending developer review. The transactional outbox proposal requires confirmation against the project requirements.

**Validation Performed:** Architecture concepts and proposed workflows have been discussed. No implementation, integration testing, concurrency testing, or performance testing has been completed for these design decisions.

**Potential Issues Identified:**

- Database reservation and Kafka publishing can fail independently.
- Transactional outbox storage may require clarification against the Kafka-first ingestion requirement.
- Duplicate event delivery requires idempotent database operations.
- WebSocket updates can be missed during disconnection.
- A single Kafka broker does not provide production-grade high availability.

**Could This Be Completed Without AI?** Pending developer reflection.

**Learning Outcomes:** To be completed by the developer after independently reviewing and explaining the architecture.

**Status:** Proposed architecture; developer review and implementation validation pending.

---

## Entry 005 - NestJS Backend Foundation

### Date

8-9 December 2026

### AI Tool

ChatGPT

### Development Phase

Day 2 - Backend Foundation

### Purpose of AI Usage

- Understand NestJS fundamentals.
- Initialize three independent backend services.
- Configure environment variables.
- Implement global validation and exception handling.
- Configure Swagger documentation.
- Implement health check endpoints.
- Generate automated tests.
- Investigate TypeScript and Jest compatibility issues.
- Verify Git environment file protection.
- Prepare technical documentation.

### Prompt Summary

Requested step-by-step guidance for implementing the
NestJS backend foundation according to the internship
project requirements.

Requested complete implementation examples, terminal
commands, code explanations, automated tests, debugging
assistance, and documentation.

### AI-Generated Outputs

AI provided implementation drafts and guidance for:

- NestJS service initialization.
- Environment configuration.
- Application modules.
- Shared application configuration.
- Global ValidationPipe configuration.
- HttpExceptionFilter implementation.
- Swagger configuration.
- Health modules and controllers.
- Unit tests.
- End-to-end tests.
- TypeScript configuration.
- Jest execution scripts.
- Git ignore rules.
- Technical documentation.

### Files Created or Updated

Within each backend service:

- .env
- .env.example
- package.json
- package-lock.json
- tsconfig.json
- tsconfig.build.json
- src/app.module.ts
- src/main.ts
- src/common/configure-app.ts
- src/common/filters/http-exception.filter.ts
- src/common/validation.spec.ts
- src/health/health.module.ts
- src/health/health.controller.ts
- test/app.e2e-spec.ts

Repository-level files:

- .gitignore
- README.md
- docs/testing-performance-report.md
- docs/ai-utilization-report.md
- AI_LOG.md

Documentation drafts require final developer review.

### Implementation Decisions

The backend foundation consists of three independently
runnable NestJS services:

| Service | Port |
| --- | --- |
| Auth Service | 3001 |
| Session Service | 3002 |
| Response Service | 3003 |

The following foundation configurations were adopted:

- Environment-based service configuration.
- Global API prefix: /api/v1.
- Global request validation.
- Structured API exception responses.
- Swagger API documentation.
- Basic liveness and readiness endpoints.
- Shared runtime and test application configuration.

### Issue 1 - Node.js Engine Compatibility

Observed Problem:

The initial Node.js version was v22.16.0.

Dependency installation reported engine compatibility
warnings for NestJS development dependencies.

AI Assistance:

Suggested checking installed Node.js versions and
upgrading through Node Version Manager.

Developer Actions:

- Checked Node.js installation paths.
- Verified NVM installation.
- Upgraded Node.js to v22.22.3.
- Later upgraded Node.js to v24.15.0 during Jest debugging.

Final Recorded Environment:

- Node.js: v24.15.0
- npm: v11.12.1

### Issue 2 - TypeScript Compilation Failure

Observed Error:

TS5011 - Explicit rootDir configuration required.

AI Assistance:

Suggested updating TypeScript configuration files.

Changes Applied:

- Configured rootDir in tsconfig.json.
- Configured the production build root directory
  in tsconfig.build.json.

Verification:

Automated tests compiled successfully after the
configuration and subsequent compatibility fixes.

Earlier production builds also passed.

### Issue 3 - Jest ES Module Compatibility

Observed Error:

Must use import to load ES Module.

Initial AI Suggestion:

Upgrade Node.js to improve dependency compatibility.

Actual Result:

The Node.js upgrade alone did not resolve the
Jest module-loading error.

Further Investigation:

- Inspected installed package versions.
- Verified native Node.js module loading.
- Inspected Jest configuration.
- Tested experimental VM module support.

Successful Solution:

Updated the relevant Jest execution scripts to use:

node --experimental-vm-modules

Verification:

Unit and E2E tests passed across all three services.

Remaining Limitation:

Jest reports an experimental VM modules warning.

### Issue 4 - Incorrect AI-Generated E2E Test

Initial AI-Generated Test:

GET /not-found

Expected Result:

Structured JSON error response.

Actual Result:

Express HTML 404 response.

Impact:

One E2E test failed in each backend service.

Investigation:

- Inspected HTTP response status.
- Inspected response headers.
- Inspected raw response content.
- Tested a registered controller exception.
- Compared actual runtime HTTP responses.

Observed Results:

| Endpoint | Response |
| --- | --- |
| /not-found | HTML 404 |
| /api/v1/not-found | JSON 404 |

Correction:

Updated the test to use the versioned API namespace.

GET /api/v1/not-found

The existing production exception filter did not
require modification.

Verification:

All three corrected E2E tests passed.

AI Mistake:

The initial generated test did not account for
the configured API namespace behavior.

Remaining Limitation:

Unmatched routes outside the API prefix can return
the default Express HTML response.

### Issue 5 - Missing Git Ignore Rules

Observed Problem:

The root .gitignore file was empty.

Actual environment files existed but were not ignored.

AI Assistance:

Suggested Git inspection commands and a corrected
.gitignore configuration.

Developer Actions:

- Verified environment file existence.
- Checked the Git index.
- Inspected the root .gitignore.
- Updated ignore rules.
- Verified effective ignore behavior.

Verification:

- All three service .env files are ignored.
- No nested .env files were found in the Git index.
- .env.example files remain available for tracking.

### Automated Testing Results

| Service | Unit Passed | E2E Passed | Total |
| --- | --- | --- | --- |
| Auth Service | 5 | 4 | 9 |
| Session Service | 5 | 4 | 9 |
| Response Service | 5 | 4 | 9 |
| Total | 15 | 12 | 27 |

Recorded Results:

- Total automated tests: 27
- Passed: 27
- Failed: 0
- Total test suites: 9

The results are based on actual recorded terminal output
from the latest unit and E2E test runs.

### Security Verification

Verified:

- Environment file ignore rules.
- Environment file tracking status.
- Example environment file availability.
- Rejection of unexpected DTO properties.

Earlier production dependency audits reported zero
known production dependency vulnerabilities.

Final build, lint, and dependency audit verification
after the latest changes remains pending confirmation.

### Suggestions Modified or Rejected

| Suggestion | Decision |
| --- | --- |
| Initial non-prefixed 404 test | Corrected |
| Node.js upgrade as the complete Jest fix | Insufficient |
| Experimental VM modules configuration | Adopted |
| Additional fallback error middleware | Not implemented |
| Shared application configuration | Adopted |
| Standalone validation tests | Adopted |

### Output Validation

The developer executed the suggested commands and
provided actual terminal output.

Validation included:

- Service startup checks.
- HTTP requests.
- Unit tests.
- End-to-end tests.
- Dependency inspection.
- Git ignore verification.
- Earlier build and lint checks.

### Developer Understanding

Pending independent developer reflection.

The developer must explain:

- Why three services were created.
- How NestJS dependency injection works.
- How global validation works.
- How exception filters work.
- Why the API error test initially failed.
- Why Jest required additional configuration.
- How Git ignore rules protect local configuration.

### Could This Task Be Completed Without AI?

Pending developer reflection.

The developer should identify which implementation
tasks can now be completed independently and which
required AI assistance.

### Personal Learning Outcomes

Pending developer reflection.

Record actual concepts learned and debugging skills
developed during this phase.

### Current Limitations

- Database integration is pending.
- Kafka integration is pending.
- Authentication and authorization are pending.
- Business APIs are pending.
- Readiness checks do not verify external dependencies.
- HTTP-level DTO validation tests are pending.
- Performance and concurrency testing are pending.
- Final documentation review is pending.

### AI Contribution Summary

AI provided substantial implementation drafts,
configuration examples, explanations, debugging
suggestions, tests, and documentation drafts.

The developer applied changes and executed verification
commands in the local development environment.

Generated outputs require independent developer
understanding and review before final submission.

### Status

Backend foundation automated testing and environment
file ignore verification completed.

Final code quality verification, documentation review,
Git commit, and pull request remain pending.