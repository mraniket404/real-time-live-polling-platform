# Testing and Performance Report

## 1. Project Information

- Project: Real-Time Live Polling & Feedback Platform
- Developer: Aniket Gosavi
- Phase: Backend Foundation
- Report Date: 9 December 2026
- Status: In Progress

## 2. Testing Objectives

The objectives of foundation testing are to:

- Verify independent backend service initialization.
- Validate basic controller behavior.
- Verify API versioning.
- Validate input validation and transformation.
- Verify structured exception responses.
- Verify health check endpoints.
- Prevent sensitive environment files from being committed.
- Establish a foundation for future business logic testing.

## 3. Testing Environment

| Component | Version / Technology |
| --- | --- |
| Operating System | Windows |
| Node.js | v24.15.0 |
| npm | v11.12.1 |
| Backend Framework | NestJS |
| Programming Language | TypeScript |
| Testing Framework | Jest |
| HTTP Testing | Supertest |
| Validation | class-validator |
| Transformation | class-transformer |
| Linting | Oxlint |
| Version Control | Git |

## 4. Services Under Test

| Service | Port |
| --- | --- |
| Auth Service | 3001 |
| Session Service | 3002 |
| Response Service | 3003 |

## 5. Testing Strategy

### 5.1 Unit Testing

Unit tests verify individual components and validation
behavior independently.

Current coverage includes:

- Basic controller response.
- Valid DTO input.
- Invalid email rejection.
- Short password rejection.
- Unknown property rejection.

### 5.2 End-to-End Testing

End-to-end tests verify HTTP behavior using a NestJS
testing application and Supertest.

The testing application uses the same configureApp()
function as the runtime application.

Current coverage includes:

- API version prefix.
- Liveness endpoint.
- Readiness endpoint.
- Structured API error response.

### 5.3 Performance Testing

Performance testing will be conducted using k6 after
database integration, Kafka integration, and response
submission functionality are implemented.

No load testing has been performed at this stage.

## 6. Unit Test Cases

The following test cases were executed independently
for all three backend services.

### UT-001: Controller Response

- Input: Call the root controller method.
- Expected Result: Hello World!
- Actual Result: Hello World!
- Status: PASS

### UT-002: Valid Input

- Input:
  - email: test@example.com
  - password: test1234
- Expected Result: Valid DTO instance.
- Actual Result: Input accepted and transformed.
- Status: PASS

### UT-003: Invalid Email

- Input:
  - email: invalid-email
  - password: test1234
- Expected Result: BadRequestException.
- Actual Result: BadRequestException.
- Status: PASS

### UT-004: Short Password

- Input:
  - email: test@example.com
  - password: 123
- Expected Result: BadRequestException.
- Actual Result: BadRequestException.
- Status: PASS

### UT-005: Unknown Property

- Input:
  - email: test@example.com
  - password: test1234
  - role: ADMIN
- Expected Result: Reject unknown property.
- Actual Result: BadRequestException.
- Status: PASS

The validation tests use a test-only DTO and do not
represent the final authentication implementation.

## 7. End-to-End Test Cases

### E2E-001: API Version Prefix

- Method: GET
- Endpoint: /api/v1
- Expected Status: 200
- Expected Response: Hello World!
- Actual Result: Expected response received.
- Status: PASS

### E2E-002: Liveness Check

- Method: GET
- Endpoint: /health/live
- Expected Status: 200
- Expected Response: Service status and service name.
- Actual Result: Expected response received.
- Status: PASS

### E2E-003: Readiness Check

- Method: GET
- Endpoint: /health/ready
- Expected Status: 200
- Expected Response: Readiness status is ok.
- Actual Result: Expected response received.
- Status: PASS

Note: External database and Kafka dependencies are not
yet included in readiness checks.

### E2E-004: Structured API Error

- Method: GET
- Endpoint: /api/v1/not-found
- Expected Status: 404
- Expected Content-Type: application/json
- Actual Status: 404
- Actual Content-Type: application/json
- Status: PASS

Expected response structure:

```json
{
  "statusCode": 404,
  "errorCode": "NOT_FOUND",
  "message": "Cannot GET /api/v1/not-found",
  "timestamp": "<ISO timestamp>",
  "path": "/not-found",
  "requestId": "<generated UUID>"
}
```

Timestamp and requestId values vary for each request.

## 8. Automated Test Results

### 8.1 Service-Level Results

| Service | Unit Passed | E2E Passed | Failed | Total |
| --- | --- | --- | --- | --- |
| Auth Service | 5 | 4 | 0 | 9 |
| Session Service | 5 | 4 | 0 | 9 |
| Response Service | 5 | 4 | 0 | 9 |
| Total | 15 | 12 | 0 | 27 |

### 8.2 Test Case Matrix

| Test ID | Auth | Session | Response |
| --- | --- | --- | --- |
| UT-001 | PASS | PASS | PASS |
| UT-002 | PASS | PASS | PASS |
| UT-003 | PASS | PASS | PASS |
| UT-004 | PASS | PASS | PASS |
| UT-005 | PASS | PASS | PASS |
| E2E-001 | PASS | PASS | PASS |
| E2E-002 | PASS | PASS | PASS |
| E2E-003 | PASS | PASS | PASS |
| E2E-004 | PASS | PASS | PASS |

### 8.3 Overall Results

- Total Tests: 27
- Passed Tests: 27
- Failed Tests: 0
- Unit Test Suites: 6
- E2E Test Suites: 3
- Total Test Suites: 9
- Recorded Pass Rate: 100%

The results are based on the latest recorded unit and
E2E test runs.

A 100% test pass rate does not imply complete code
coverage or production readiness.

## 9. Test Execution Duration

| Service | Unit Tests | E2E Tests |
| --- | --- | --- |
| Auth Service | 1.381 s | 1.705 s |
| Session Service | 1.805 s | 1.562 s |
| Response Service | 2.043 s | 2.123 s |

These durations represent Jest test execution times
from separate recorded runs.

They must not be interpreted as API latency,
throughput, or production performance measurements.

## 10. Build and Code Quality Verification

Earlier foundation verification produced the following
results:

| Service | Build | Lint Errors | Lint Warnings |
| --- | --- | --- | --- |
| Auth Service | PASS | 0 | 0 |
| Session Service | PASS | 0 | 0 |
| Response Service | PASS | 0 | 0 |

The final build and lint verification after adding
the latest validation tests is pending confirmation.

## 11. Dependency Security Audit

Production dependency auditing was performed using:

```bash
npm audit --omit=dev
```

Previously recorded results:

| Service | Reported Production Vulnerabilities |
| --- | --- |
| Auth Service | 0 |
| Session Service | 0 |
| Response Service | 0 |

The latest audit after the final foundation changes
is pending confirmation.

Development dependencies are excluded from this audit.
These results do not guarantee complete application
security.

## 12. Environment File Security

Git ignore rules were verified for all three services.

| Verification | Result |
| --- | --- |
| Auth Service .env ignored | PASS |
| Session Service .env ignored | PASS |
| Response Service .env ignored | PASS |
| .env.example files not ignored | PASS |
| Nested .env files tracked in Git | None found |
| Root .gitignore configured | PASS |

Actual environment files must remain outside version
control.

Example environment files must not contain secrets.

## 13. Issues Identified and Resolved

### BUG-001: TypeScript Root Directory Error

- Error: TS5011
- Impact: Unit test compilation failed.
- Cause: TypeScript required an explicit rootDir
  configuration for the existing project structure.

Resolution:

- Configured rootDir in tsconfig.json.
- Configured the build root directory in
  tsconfig.build.json.

Verification:

- Unit tests successfully compiled.
- Earlier production builds completed successfully.

Status: Resolved.

### BUG-002: Jest and ES Module Compatibility

- Error: Must use import to load ES Module.
- Impact: Jest could not load NestJS testing modules.

Investigation:

- Node.js version was checked.
- Node.js was upgraded to v24.15.0.
- Native module loading was verified.
- Jest configuration was inspected.
- The Node.js upgrade alone did not resolve the issue.

Resolution:

Jest was executed using:

```bash
node --experimental-vm-modules ./node_modules/jest/bin/jest.js
```

The required test scripts were updated in package.json.

Verification:

- Unit and E2E tests passed in all three services.

Status: Resolved with a compatibility configuration.

Limitation:

The experimental VM modules warning remains.

### BUG-003: Incorrect API Error Test URL

- Initial Test URL: /not-found
- Expected Result: Structured JSON error.
- Actual Result: Express HTML 404 response.

Investigation:

- HTTP status and response headers were inspected.
- Raw response content was inspected.
- A registered test controller was used to verify
  the custom exception filter.
- Runtime HTTP requests were executed for both
  prefixed and non-prefixed routes.

Observed Results:

| Endpoint | Status | Response |
| --- | --- | --- |
| /not-found | 404 | HTML |
| /api/v1/not-found | 404 | JSON |

Resolution:

The E2E test was corrected to use the configured
versioned API namespace.

No production exception filter changes were required.

Verification:

All three structured API error tests passed.

Status: Resolved for the versioned API.

Limitation:

Routes outside the API prefix can still return
default Express HTML errors.

### BUG-004: Missing Git Ignore Rules

- Issue: Root .gitignore was empty.
- Impact: Local environment files were not ignored.

Investigation:

- Verified that environment files existed.
- Checked Git tracking status.
- Inspected the root .gitignore.
- Inspected effective Git ignore rules.

Resolution:

Added ignore rules for:

- Environment files.
- Dependencies.
- Build output.
- Logs.
- Private key files.
- Local database data.
- Temporary files.

Verification:

- All three service .env files are ignored.
- No nested .env files were found in the Git index.
- Example environment files remain available
  for version control.

Status: Resolved.

## 14. Planned Business Logic Testing

| Test Area | Status |
| --- | --- |
| User registration | Pending |
| User login | Pending |
| JWT validation | Pending |
| Role-based authorization | Pending |
| Session creation | Pending |
| Session ownership | Pending |
| Poll creation | Pending |
| Poll opening and closing | Pending |
| Participant joining | Pending |
| Response submission | Pending |
| Duplicate response rejection | Pending |
| Concurrent response submission | Pending |
| Kafka event processing | Pending |
| Consumer idempotency | Pending |
| Retry and dead-letter handling | Pending |
| WebSocket authorization | Pending |
| WebSocket reconnection | Pending |
| Analytics accuracy | Pending |
| Leaderboard accuracy | Pending |
| CSV export | Pending |

## 15. Planned Concurrency and Reliability Testing

### CT-001: Concurrent Duplicate Submission

Scenario:

Multiple requests from the same participant submit
a response to the same poll concurrently.

Expected Result:

Only one logical response is accepted and persisted.

Actual Result: Not tested.

### CT-002: Concurrent Participant Submissions

Scenario:

Multiple participants submit responses to the same
active poll concurrently.

Expected Result:

Valid responses are processed without lost data.

Actual Result: Not tested.

### RT-001: Duplicate Kafka Event

Scenario:

The same response event is delivered more than once.

Expected Result:

The consumer does not create duplicate responses
or duplicate score updates.

Actual Result: Not tested.

### RT-002: Consumer Restart

Scenario:

The response consumer is stopped and restarted
while response events are being produced.

Expected Result:

Durable events are processed after recovery without
duplicate business effects.

Actual Result: Not tested.

### RT-003: Kafka Broker Unavailability

Scenario:

Kafka becomes temporarily unavailable during
response submission.

Expected Result:

Behavior follows the approved ingestion architecture.
The application must not report successful acceptance
for a response that has not been durably accepted.

Actual Result: Not tested.

## 16. Performance Testing Plan

### 16.1 Testing Tool

k6 is the planned load testing tool.

### 16.2 Planned Load Scenarios

| Scenario | Virtual Users |
| --- | --- |
| Baseline | 10 |
| Moderate Load | 50 |
| Increased Load | 100 |
| Required Load Scenario | 200 or more |

The intermediate load levels are proposed and may
be adjusted after implementation.

### 16.3 Metrics to Capture

- Total HTTP requests.
- Successful requests.
- Failed requests.
- Request throughput.
- Average response latency.
- Median response latency.
- p95 response latency.
- Error rate.
- Kafka consumer lag.
- End-to-end response processing delay.
- Duplicate response count.
- Database query performance.
- CPU and memory utilization.

### 16.4 Performance Results

| Metric | Actual Result |
| --- | --- |
| Concurrent virtual users | Not measured |
| Request throughput | Not measured |
| Average API latency | Not measured |
| p95 API latency | Not measured |
| Error rate under load | Not measured |
| Kafka consumer lag | Not measured |
| Database query latency | Not measured |
| CPU utilization | Not measured |
| Memory utilization | Not measured |

Performance results will be recorded after actual
load testing.

## 17. Current Limitations

- PostgreSQL integration is pending.
- Kafka integration is pending.
- Authentication and authorization are pending.
- Business APIs are not yet implemented.
- Readiness checks do not verify external dependencies.
- Validation tests use standalone ValidationPipe instances.
- HTTP-level DTO validation tests are pending.
- API error formatting outside the API prefix is limited.
- Code coverage percentage has not been measured.
- Concurrency and reliability tests are pending.
- Load testing has not been performed.
- Final build, lint, and audit verification is pending.

## 18. Conclusion

The backend foundation has passed all 27 recorded
automated tests across three independently runnable
NestJS services.

The testing process identified configuration,
module compatibility, API routing, and Git security
issues. These issues were investigated and resolved
within the current foundation scope.

The next testing phase will focus on database
integration, authentication, business functionality,
event processing, concurrency, reliability, and
performance.

This report will be updated throughout development
using actual test execution results.