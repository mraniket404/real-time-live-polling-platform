# Testing and Performance Report

## 1. Project Information

- Project: Real-Time Live Polling & Feedback Platform
- Developer: Aniket Gosavi
- Phase: Kafka integration (earlier sections are historical)
- Report Date: 12 December 2026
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
using actual test execution results

---

# Day 3 – PostgreSQL Database Foundation Testing

**Project:** Real-Time Live Polling & Feedback Platform
**Developer:** Aniket Gosavi
**Phase:** Part 1 – Database Foundation
**Status:** Final verification pending

## 1. Testing Objectives

The database foundation testing strategy is designed to verify:

- Database connectivity and availability.
- Database schema integrity.
- Primary and foreign key constraints.
- Unique and check constraints.
- Database role permissions.
- Transactional consistency.
- Duplicate response prevention.
- Migration reproducibility.
- Seed data integrity.
- NestJS and TypeORM integration.
- Query execution performance.

## 2. Testing Environment

| Component | Configuration |
|---|---|
| Operating System | Windows |
| Node.js | 24.15.0 |
| Database | PostgreSQL 17 |
| ORM | TypeORM |
| Backend Framework | NestJS |
| Unit Testing | Jest |
| Integration Testing | Supertest |
| Database Testing | PostgreSQL SQL |
| Automation | PowerShell |
| Infrastructure | Docker |

### Database Isolation

| Configuration | Development | Testing |
|---|---|---|
| Database | live_polling_db | live_polling_test_db |
| Port | 5432 | 5433 |
| Container | live-polling-postgres | live-polling-postgres-test |

Automated database tests are designed to execute against an isolated test database.

## 3. Verified Development Observations

The following observations were recorded during the development setup.

| Test ID | Test scenario | Expected result | Observed result | Status |
|---|---|---|---|---|
| DEV-01 | Start PostgreSQL container | Database available | Container healthy | PASS |
| DEV-02 | Connect Auth Service | Successful connection | Connection established | PASS |
| DEV-03 | Connect Session Service | Successful connection | Connection established | PASS |
| DEV-04 | Connect Response Service | Successful connection | Connection established | PASS |
| DEV-05 | Auth database role login | Login successful | Login successful | PASS |
| DEV-06 | Session database role login | Login successful | Login successful | PASS |
| DEV-07 | Response database role login | Login successful | Login successful | PASS |
| DEV-08 | Execute initial Auth migration | Users table created | Migration executed | PASS |
| DEV-09 | Execute initial Session migration | Session tables created | Migration executed | PASS |
| DEV-10 | Execute initial Response migration | Response tables created | Migration executed | PASS |

These observations represent initial development verification, not final acceptance of the complete database foundation.

## 4. Database Availability Testing

### 4.1 Healthy Database

All three services successfully returned healthy database readiness responses.

| Service | Expected status | Observed status | Result |
|---|---|---|---|
| Auth Service | HTTP 200 | Healthy | PASS |
| Session Service | HTTP 200 | Healthy | PASS |
| Response Service | HTTP 200 | Healthy | PASS |

### 4.2 Database Failure

PostgreSQL was stopped to observe application behavior.

| Test | Expected result | Observed result | Status |
|---|---|---|---|
| Auth liveness | Available | Available | PASS |
| Session liveness | Available | Available | PASS |
| Response liveness | Available | Available | PASS |
| Auth readiness | HTTP 503 | HTTP 503 | PASS |
| Session readiness | HTTP 503 | HTTP 503 | PASS |
| Response readiness | HTTP 503 | HTTP 503 | PASS |

### 4.3 Database Recovery

PostgreSQL was restarted after the failure test.

All three readiness endpoints subsequently reported healthy database connectivity.

The exact recovery duration was not measured. Automatic reconnection behavior without application restarts requires further verification.

### 4.4 Observed Database Health Indicator Timings

| Service | Initial observation | After database restart |
|---|---:|---:|
| Auth Service | 41 ms | 29 ms |
| Session Service | 28 ms | 31 ms |
| Response Service | 42 ms | 21 ms |

These values are individual health indicator observations. They do not represent average API latency, p95 latency, throughput, or production performance.

## 5. Migration Testing

The expected migration inventory consists of seven migrations.

| Service | Expected migrations | Final verification |
|---|---:|---|
| Auth Service | 2 | Pending |
| Session Service | 3 | Pending |
| Response Service | 2 | Pending |
| Total | 7 | Pending |

### Migration Test Cases

| Test ID | Scenario | Expected result | Actual result | Status |
|---|---|---|---|---|
| MIG-01 | Initialize fresh database | Roles and schemas created | Not recorded | Pending |
| MIG-02 | Apply Auth migrations | Auth schema available | Not recorded | Pending |
| MIG-03 | Apply Session migrations | Session schema available | Not recorded | Pending |
| MIG-04 | Apply Response migrations | Response schema available | Not recorded | Pending |
| MIG-05 | Check migration history | Seven applied migrations | Not recorded | Pending |
| MIG-06 | Rollback migrations | Reverse dependency rollback succeeds | Not recorded | Pending |
| MIG-07 | Reapply migrations | Schema recreated successfully | Not recorded | Pending |

Migration rollback testing must use a disposable isolated database.

## 6. Primary Key Testing

Test file: `database/tests/01-primary-key-tests.sql`

| Test ID | Scenario | Expected result | Status |
|---|---|---|---|
| PK-01 | Verify primary key inventory | Seven primary keys | Pending |
| PK-02 | Insert duplicate primary key | PostgreSQL rejects insertion | Pending |
| PK-03 | Insert null primary key | PostgreSQL rejects insertion | Pending |
| PK-04 | Duplicate composite primary key | PostgreSQL rejects insertion | Pending |
| PK-05 | Insert valid unique record | Insertion succeeds | Pending |

Expected PostgreSQL error codes include:

- 23505: Unique violation.
- 23502: Not-null violation.

## 7. Foreign Key Testing

Test file: `database/tests/02-foreign-key-tests.sql`

The test suite is designed to verify all nine foreign key relationships.

| Scenario | Expected result | Status |
|---|---|---|
| Session references nonexistent host | Rejected | Pending |
| Poll references nonexistent session | Rejected | Pending |
| Option references nonexistent poll | Rejected | Pending |
| Membership references nonexistent session | Rejected | Pending |
| Membership references nonexistent user | Rejected | Pending |
| Response references nonexistent poll | Rejected | Pending |
| Response references nonexistent participant | Rejected | Pending |
| Response option references nonexistent response | Rejected | Pending |
| Response option references nonexistent option | Rejected | Pending |
| Delete referenced parent record | Restricted | Pending |
| Delete response with dependent options | Dependent options removed | Pending |

Expected PostgreSQL foreign key violation code: 23503.

The prepared suite contains 15 checks, including relationship inventory and deletion behavior.

## 8. Unique Constraint Testing

Test file: `database/tests/03-unique-constraint-tests.sql`

| Scenario | Expected result | Status |
|---|---|---|
| Duplicate user email | Rejected | Pending |
| Duplicate session join code | Rejected | Pending |
| Duplicate session membership | Rejected | Pending |
| Duplicate response event identifier | Rejected | Pending |
| Duplicate poll-participant response | Rejected | Pending |
| Valid distinct record | Accepted | Pending |

The prepared suite contains seven checks, including constraint inventory verification.

Database uniqueness is required because application-level duplicate checks alone cannot guarantee correctness under concurrent requests.

## 9. Check Constraint Testing

Test file: `database/tests/04-check-constraint-tests.sql`

| Scenario | Expected result | Status |
|---|---|---|
| Negative poll points | Rejected | Pending |
| Invalid poll position | Rejected | Pending |
| Non-quiz poll with positive points | Rejected | Pending |
| Invalid rating range | Rejected | Pending |
| Missing required rating boundaries | Rejected | Pending |
| Rating boundaries on non-rating poll | Rejected | Pending |
| Invalid option position | Rejected | Pending |
| Negative response score | Rejected | Pending |
| Simultaneous text and rating answers | Rejected | Pending |
| Valid constraint-compliant records | Accepted | Pending |

Expected PostgreSQL check violation code: 23514.

The prepared suite contains 13 checks.

## 10. Database Permission Testing

Test file: `database/tests/05-permission-tests.sql`

| Permission scenario | Expected result | Status |
|---|---|---|
| Service roles have no superuser privilege | Restricted | Pending |
| Auth role accesses owned schema | Allowed | Pending |
| Session role accesses owned schema | Allowed | Pending |
| Response role accesses owned schema | Allowed | Pending |
| Unauthorized schema creation | Denied | Pending |
| Session role reads password hashes | Denied | Pending |
| Response role reads password hashes | Denied | Pending |
| Required foreign key reference privileges | Allowed | Pending |
| Limited poll metadata access | Allowed | Pending |
| Unauthorized cross-schema writes | Denied | Pending |

Expected PostgreSQL insufficient privilege code: 42501.

The prepared permission suite contains 11 checks.

Initial development role login and schema ownership observations were successful. The complete permission suite requires separate execution.

## 11. Transaction Testing

Test file: `database/tests/06-transaction-tests.sql`

| Test ID | Scenario | Expected result | Status |
|---|---|---|---|
| TX-01 | Valid response and option insertion | Both operations succeed within transaction | Pending |
| TX-02 | Invalid dependent option insertion | Transaction rolled back | Pending |
| TX-03 | Duplicate event insertion | No partial response persisted | Pending |
| TX-04 | Simulated cross-schema operation failure | Related changes rolled back | Pending |
| TX-05 | Savepoint rollback | Earlier valid changes preserved within transaction | Pending |
| TX-06 | Verify baseline dataset | Original seed data remains unchanged | Pending |

The tests focus on transactional consistency and rollback behavior.

They do not independently establish crash durability or Kafka offset consistency.

## 12. Seed Data Testing

### 12.1 Expected Dataset

| Entity | Expected records | Actual records | Status |
|---|---:|---|---|
| Users | 13 | Not recorded | Pending |
| Sessions | 3 | Not recorded | Pending |
| Polls | 6 | Not recorded | Pending |
| Options | 16 | Not recorded | Pending |
| Session participants | 20 | Not recorded | Pending |
| Responses | 30 | Not recorded | Pending |
| Response options | 24 | Not recorded | Pending |
| Total | 112 | Not recorded | Pending |

### 12.2 Seed Integrity

Test file: `database/tests/verify-seed.sql`

The integrity checks cover:

- Expected record counts.
- Valid host roles.
- Valid participant roles.
- Response membership consistency.
- Selected option ownership.
- Poll lifecycle consistency.
- Rating boundaries.
- Submission timestamps.
- Quiz score correctness.
- Answer format consistency.

### 12.3 Seed Idempotency

Script: `scripts/test-seed-idempotency.ps1`

The script is designed to execute the seed process repeatedly and compare record counts and dataset fingerprints.

Expected result: repeated execution does not introduce duplicate records or unexpected modifications.

Actual result: pending execution.

## 13. Database Concurrency Testing

Test script: `database/tests/08-concurrency-tests.ps1`

The concurrency test design uses independent PostgreSQL connections and approximately synchronized insertion attempts.

| Test ID | Scenario | Attempts | Expected insertions | Expected duplicates | Status |
|---|---|---:|---:|---:|---|
| CC-01 | Same participant, same poll, different event IDs | 10 | 1 | 9 | Pending |
| CC-02 | Same participant, same poll, same event ID | 10 | 1 | 9 | Pending |
| CC-03 | Different participants, same poll | 4 | 4 | 0 | Pending |
| CC-04 | Remove temporary test records | N/A | N/A | N/A | Pending |
| CC-05 | Verify original seed integrity | N/A | N/A | N/A | Pending |

The concurrency tests are designed to verify database-level duplicate prevention.

### Limitations

- These tests execute direct SQL operations.
- They do not exercise the future response submission API.
- They do not exercise Kafka producer or consumer behavior.
- The second scenario exercises both response uniqueness constraints.
- They do not represent 200 concurrent application users.
- No production throughput or latency claims can be made from these tests.

## 14. Index and Query Performance Testing

Test file: `database/tests/07-index-analysis.sql`

The expected business index inventory consists of 18 indexes.

| Index category | Expected count | Actual count |
|---|---:|---|
| Primary Key indexes | 7 | Pending |
| Unique constraint indexes | 5 | Pending |
| Explicit indexes | 6 | Pending |
| Total | 18 | Pending |

### 14.1 Query Analysis

The prepared analysis covers:

| Query ID | Query purpose |
|---|---|
| Q-01 | User email lookup |
| Q-02 | Host session dashboard |
| Q-03 | Session join code lookup |
| Q-04 | Session status filtering |
| Q-05 | Ordered poll retrieval |
| Q-06 | Ordered option retrieval |
| Q-07 | Duplicate participant response lookup |
| Q-08 | Duplicate event lookup |
| Q-09 | Participant response history |
| Q-10 | Poll option distribution |
| Q-11 | Quiz leaderboard |
| Q-12 | Participation rate |
| Q-13 | Average response delay |
| Q-14 | Average rating |

PostgreSQL execution plans are inspected using:

```sql
EXPLAIN (ANALYZE, BUFFERS)
```

Measurements to record:

- Planning time.
- Execution time.
- Scan type.
- Estimated and actual rows.
- Buffer usage.
- Sorting and aggregation operations.

Actual execution plan observations remain pending.

### 14.2 Synthetic Index Benchmark

The benchmark design uses a temporary table containing 100,000 synthetic records.

The same email lookup query is executed before and after creating an email index.

| Metric | Without index | With index |
|---|---|---|
| Execution time – Run 1 | Pending | Pending |
| Execution time – Run 2 | Pending | Pending |
| Execution time – Run 3 | Pending | Pending |
| Average execution time | Pending | Pending |
| Scan type | Pending | Pending |
| Buffer usage | Pending | Pending |

Performance improvement will be calculated using actual measurements.

```text
Improvement (%) =
(Baseline Time - Optimized Time)
/
Baseline Time × 100
```

This benchmark demonstrates index behavior on synthetic data. It does not establish production application performance.

## 15. NestJS Unit Testing

The existing backend foundation unit tests are retained.

| Service | Expected tests | Day 3 actual result | Status |
|---|---:|---|---|
| Auth Service | 5 | Not recorded | Pending |
| Session Service | 5 | Not recorded | Pending |
| Response Service | 5 | Not recorded | Pending |
| Total | 15 | Not recorded | Pending |

The earlier backend foundation milestone recorded 15 passing unit tests. They must be rerun after database integration.

## 16. NestJS Database Integration Testing

Each service has eight prepared E2E tests.

Test file: `test/app.e2e-spec.ts`

| Test ID | Test scenario | Expected result |
|---|---|---|
| E2E-01 | Root API | HTTP 200 |
| E2E-02 | Liveness endpoint | Service available |
| E2E-03 | Database readiness | Database connection healthy |
| E2E-04 | Unknown API route | Structured HTTP 404 |
| E2E-05 | TypeORM initialization | DataSource initialized |
| E2E-06 | Database identity | Expected database and role |
| E2E-07 | Entity registration | Expected service entities |
| E2E-08 | Database table access | Owned tables query successfully |

### Service-Level Results

| Service | Expected tests | Actual passed | Status |
|---|---:|---|---|
| Auth Service | 8 | Not recorded | Pending |
| Session Service | 8 | Not recorded | Pending |
| Response Service | 8 | Not recorded | Pending |
| Total | 24 | Not recorded | Pending |

Execution command:

```powershell
powershell.exe -NoProfile -ExecutionPolicy Bypass -File .\scripts\test-e2e.ps1
```

The test configuration guards require the isolated test database on port 5433.

## 17. Build and Code Quality Verification

| Service | Build | Unit tests | Lint | Production audit |
|---|---|---|---|---|
| Auth Service | Pending | Pending | Pending | Pending |
| Session Service | Pending | Pending | Pending | Pending |
| Response Service | Pending | Pending | Pending | Pending |

Initial TypeORM installation builds completed successfully across the three services.

Production dependency audits at that stage reported zero vulnerabilities. Development dependency audits reported vulnerabilities requiring further review.

The final dependency state must be audited again before reporting current results.

## 18. Issues Encountered During Development

| Issue | Cause | Resolution or next action |
|---|---|---|
| Docker Engine unavailable | Docker Desktop not running | Start Docker Desktop and verify engine availability |
| PostgreSQL role creation error | Reserved session_user identifier | Use session_service_user |
| Service port conflict | Existing process occupying port 3002 | Identify existing process and verify intended service instance |
| Incorrect service build loop | Working directory was not restored correctly | Use absolute service paths and directory restoration |
| Database readiness failure | PostgreSQL intentionally stopped | Restart PostgreSQL and verify readiness |
| E2E execution script missing | scripts/test-e2e.ps1 was not present | Prepare and save the required script |

The E2E script correction has been provided, but successful execution has not yet been recorded.

## 19. Final Verification Automation

Script: `scripts/verify-database.ps1`

The centralized verification script is designed to execute 30 verification checks covering:

- Required project files.
- Docker and PostgreSQL availability.
- Migration history counts.
- Business table inventory.
- Seed integrity.
- Database constraints.
- Database permissions.
- Transaction behavior.
- Index analysis.
- Concurrent insertions.
- Backend builds.
- Unit tests.
- Lint checks.
- Production dependency audits.
- E2E tests.
- Selected Git secret protection checks.
- Git diff whitespace checks.

Execution command:

```powershell
powershell.exe -NoProfile -ExecutionPolicy Bypass -File .\scripts\verify-database.ps1
```

### Final Verification Result

| Metric | Result |
|---|---|
| Expected verification checks | 30 |
| Actual passed checks | Not recorded |
| Actual failed checks | Not recorded |
| Execution duration | Not recorded |
| Overall result | Pending |

Migration rollback, migration reapplication, and seed idempotency require separate verification.

The script does not constitute a complete repository security audit.

## 20. Application Load Testing

Application load testing will be performed after the response submission API, Kafka processing, and real-time result delivery are implemented.

The planned load testing target is at least 200 concurrent participants.

| Metric | Actual result |
|---|---|
| Concurrent participants | Not measured |
| Requests per second | Not measured |
| Successful submissions | Not measured |
| Error rate | Not measured |
| Average API latency | Not measured |
| p95 API latency | Not measured |
| Kafka consumer lag | Not measured |
| Response processing delay | Not measured |
| Real-time result delivery latency | Not measured |

No load testing results are claimed during the database foundation phase.

## 21. Evidence Collection

The following evidence must be retained after actual test execution:

- Migration execution output.
- Migration rollback and reapplication output.
- Seed integrity results.
- Seed idempotency results.
- SQL constraint test output.
- Database permission test output.
- Concurrency test output.
- Query execution plans.
- Synthetic index benchmark measurements.
- Jest unit test summaries.
- NestJS E2E test summaries.
- Build and lint results.
- Dependency audit results.
- Final verification summary.

Evidence must not contain database passwords, access tokens, or other sensitive credentials.

## 22. Testing Summary

| Test category | Prepared cases or groups | Final status |
|---|---:|---|
| Primary Key tests | 5 | Pending |
| Foreign Key tests | 15 | Pending |
| Unique constraint tests | 7 | Pending |
| Check constraint tests | 13 | Pending |
| Permission tests | 11 | Pending |
| Transaction tests | 6 | Pending |
| Index inventory assertion | 1 | Pending |
| Concurrency tests | 5 | Pending |
| NestJS unit tests | 15 | Pending |
| NestJS E2E tests | 24 | Pending |
| Total | 102 | Pending |

The total combines prepared test cases and verification groups. It is not a count of successfully executed tests.

Additional migration, seed, query analysis, benchmark, and automation checks are reported separately to avoid misleading double counting.

## 23. Conclusion

Initial PostgreSQL connectivity, service database role login, initial schema migrations, and database health monitoring have been verified during development.

A comprehensive database foundation testing strategy has been prepared to evaluate integrity, security, concurrency, transaction behavior, and service integration.

Final acceptance remains pending until the complete verification suite has been executed and actual results have been recorded.

Performance conclusions will only be made using measured and reproducible evidence.

# Day 3 – Database Foundation Verification Results

**Date:** December 10, 2026

**Phase:** Part 1 – PostgreSQL Database Foundation

**Developer:** Aniket Gosavi

**Branch:** `feat/database-foundation`

## 1. Verification Summary

The database foundation was verified using PostgreSQL integration tests, constraint validation, permission checks, concurrency tests, NestJS unit tests, and end-to-end integration tests.

Testing was performed against an isolated PostgreSQL test database to protect development data.

| Test Category | Executed | Passed | Failed |
|---|---:|---:|---:|
| Primary key tests | 5 | 5 | 0 |
| Foreign key tests | 15 | 15 | 0 |
| Unique constraint tests | 7 | 7 | 0 |
| Check constraint tests | 13 | 13 | 0 |
| Permission tests | 11 | 11 | 0 |
| Transaction tests | 6 | 6 | 0 |
| Index analysis group | 1 | 1 | 0 |
| Concurrency test groups | 5 | 5 | 0 |
| Unit tests | 15 | 15 | 0 |
| E2E integration tests | 24 | 24 | 0 |
| **Total** | **102** | **102** | **0** |

The total combines individual tests and database verification groups. It does not represent 102 independent application-level automated tests.

An additional 10 seed integrity checks passed.

## 2. Backend Service Verification

| Verification | Auth Service | Session Service | Response Service |
|---|---|---|---|
| TypeScript build | PASS | PASS | PASS |
| Unit tests | 5/5 | 5/5 | 5/5 |
| E2E tests | 8/8 | 8/8 | 8/8 |
| Lint errors | 0 | 0 | 0 |
| Lint warnings | 0 | 0 | 0 |
| Production dependency vulnerabilities reported | 0 | 0 | 0 |

Production dependency audits were executed using:

```bash
npm audit --omit=dev
```

These results do not guarantee the absence of undiscovered vulnerabilities or development dependency vulnerabilities.

## 3. Unit Test Execution Results

| Service | Test Suites | Tests Passed | Execution Time |
|---|---:|---:|---:|
| Auth Service | 2 | 5 | 3.880 s |
| Session Service | 2 | 5 | 3.158 s |
| Response Service | 2 | 5 | 3.529 s |
| Total | 6 | 15 | 10.567 s |

Unit tests cover the application controller and common DTO validation behaviour, including invalid email addresses, short passwords, and unexpected request properties.

## 4. End-to-End Integration Testing

Each backend service successfully passed the following eight integration tests:

1. Root API returns HTTP 200.
2. Liveness endpoint returns the expected service status.
3. Readiness endpoint confirms database connectivity.
4. Unknown API route returns a structured HTTP 404 response.
5. TypeORM DataSource initializes successfully.
6. Application connects using the expected database and database role.
7. All expected service entities are registered.
8. Application can query its owned business tables.

| Service | Tests Passed | Execution Time |
|---|---:|---:|
| Auth Service | 8/8 | 5.262 s |
| Session Service | 8/8 | 5.996 s |
| Response Service | 8/8 | 3.971 s |
| Total | 24/24 | 15.229 s |

These tests validate the backend and database foundation. Authentication workflows, poll submission APIs, Kafka processing, and real-time communication require additional testing after implementation.

## 5. Database Concurrency Results

Concurrent database insert attempts were executed using separate PostgreSQL connections.

| Scenario | Attempts | Inserted | Duplicates Prevented | Errors |
|---|---:|---:|---:|---:|
| Same participant and poll | 10 | 1 | 9 | 0 |
| Same event and participant | 10 | 1 | 9 | 0 |
| Different participants | 4 | 4 | 0 | 0 |
| Total | 24 | 6 | 18 | 0 |

Additional verification confirmed that temporary concurrency records were removed and the original seed data remained valid.

These results demonstrate database-level duplicate prevention through unique constraints and conflict handling.

They do not yet demonstrate Kafka consumer idempotency or concurrent HTTP request handling.

## 6. Database Index Analysis

A total of 18 business-table indexes were verified.

Fourteen representative SQL queries were analysed using:

```sql
EXPLAIN (ANALYZE, BUFFERS)
```

| Query | Execution Time |
|---|---:|
| User email lookup | 0.045 ms |
| Host dashboard | 0.620 ms |
| Session join code lookup | 0.025 ms |
| Session status filtering | 0.022 ms |
| Poll ordering | 0.056 ms |
| Option ordering | 0.036 ms |
| Duplicate participant response lookup | 0.028 ms |
| Event ID lookup | 0.021 ms |
| Participant response history | 0.035 ms |
| Option distribution | 0.136 ms |
| Quiz leaderboard | 0.571 ms |
| Participation rate | 2.578 ms |
| Response delay analysis | 0.331 ms |
| Rating aggregation | 0.049 ms |

These measurements were obtained using a small seeded dataset.

The participation-rate query had the highest observed execution time among these queries. Its join strategy should be reassessed using a larger representative dataset.

The reported values are individual SQL execution measurements, not average API latency or production performance guarantees.

## 7. Seed Data Integrity

| Table | Verified Record Count |
|---|---:|
| Users | 13 |
| Sessions | 3 |
| Polls | 6 |
| Options | 16 |
| Session participants | 20 |
| Responses | 30 |
| Response options | 24 |
| Total | 112 |

All ten seed integrity checks passed:

- Record counts
- Host roles
- Participant roles
- Session membership
- Selected option relationships
- Draft poll validation
- Rating validation
- Response timestamps
- Quiz scoring
- Answer format

The final integrity check confirmed that the original seed dataset remained valid after concurrency and backend integration testing.

## 8. Database Availability Testing

Database availability was manually verified by stopping and restarting PostgreSQL.

Observed behaviour:

- Liveness endpoints remained available during the database outage.
- Readiness endpoints returned HTTP 503 while PostgreSQL was unavailable.
- Readiness endpoints reported healthy database connectivity after PostgreSQL restarted.

This demonstrates the distinction between application liveness and dependency readiness.

Automated recovery testing and recovery-time measurements remain future work.

## 9. Execution Environment

| Component | Configuration |
|---|---|
| Operating system | Windows |
| Runtime | Node.js 24.15.0 |
| Package manager | npm 11.12.1 |
| Database | PostgreSQL 17 |
| Container runtime | Docker Desktop |
| Database integration | TypeORM |
| Test framework | Jest and Supertest |
| Total system RAM observed | 7.78 GB |
| Available RAM observed | 0.57 GB |

Sequential testing was selected to reduce resource contention on the development machine.

The consolidated remaining verification run completed in 68.11 seconds. This duration includes service checks, E2E tests, seed verification, and Git checks. It is not an application load-test result.

## 10. Issues Identified During Verification

### Issue 1: Interrupted Consolidated Verification

The initial verification output stopped during the Session Service build.

The exact cause was not established.

The Session Service build was subsequently executed independently and completed successfully. The remaining service checks were then executed using a consolidated sequential testing procedure.

### Issue 2: Documentation Whitespace

Git whitespace validation identified trailing spaces in `docs/architecture.md` at lines 855 and 863.

This was a documentation formatting issue rather than an application or database failure.

A whitespace correction procedure was prepared. Final verification of the correction is pending confirmation.

### Issue 3: Experimental VM Modules Warning

Jest displayed an experimental VM Modules warning during test execution.

The warning did not prevent successful completion of the unit or E2E test suites.

Runtime and testing-tool compatibility should continue to be monitored.

## 11. Additional Verification Status

| Verification | Status |
|---|---|
| Migration application, rollback and reapplication | Script prepared; execution results pending |
| Repeated seed execution and data fingerprint comparison | Script prepared; execution results pending |
| Synthetic 100,000-record index benchmark | SQL prepared; execution results pending |
| Final Git whitespace verification | Pending confirmation |
| Final Git secret protection verification | Pending confirmation |
| Development dependency vulnerability review | Pending |

Actual results will be recorded after the corresponding checks are executed and verified.

## 12. Performance Testing Limitations

The current verification covers the database and backend foundation.

The following application-level performance measurements are not yet available:

- HTTP request throughput
- HTTP response latency percentiles
- Concurrent participant submission performance
- Kafka producer and consumer throughput
- Kafka consumer lag
- Real-time result delivery latency
- Application error rate under load
- Performance with 200 or more concurrent participants

These measurements will be collected after the required application workflows are implemented.

No estimated or fabricated load-testing results are presented as measured evidence.

## 13. Conclusion

The PostgreSQL database foundation and all three NestJS backend services successfully passed the executed database, unit, and integration tests.

The verified results include 102 tests and verification groups, together with 10 additional seed integrity checks.

The current implementation provides a tested foundation for authentication, session management, poll management, response processing, and analytics.

Remaining migration, seed idempotency, benchmark, and repository checks must be verified before declaring all Day 3 acceptance criteria complete.

# Day 4 — Authentication and Authorization Testing

## 1. Testing Objective

The objective of this testing phase is to verify the correctness, security, reliability, and database consistency of the Authentication Service.

The testing scope includes user registration, login, password security, JWT authentication, role-based authorization, concurrent registration, rate limiting, and OpenAPI documentation.

## 2. Testing Environment

| Component | Technology |
|---|---|
| Runtime | Node.js |
| Backend Framework | NestJS |
| Database | PostgreSQL 17 |
| ORM | TypeORM |
| Unit Testing | Jest |
| E2E Testing | Jest and Supertest |
| Static Analysis | Oxlint |
| Authentication | JWT with RS256 |
| Password Hashing | bcrypt |
| Container Runtime | Docker Desktop |

### Database Isolation

Automated E2E tests use a separate PostgreSQL test database.

- Database: `live_polling_test_db`
- Container: `live-polling-postgres-test`
- Host: `127.0.0.1`
- Port: `5433`
- Schema: `auth`
- Database Role: `auth_user`

Database identity checks are performed before test data operations. Temporary users are created using unique email prefixes and removed after the relevant test suites.

## 3. Unit Testing Results

| Metric | Verified Result |
|---|---:|
| Test Suites | 11 |
| Executed Tests | 83 |
| Passed | 83 |
| Failed | 0 |
| Execution Time | 14.796 seconds |
| Pass Rate | 100% |

The executed unit tests cover registration, login, password hashing, JWT security, JWT strategy, profile retrieval, validation, user persistence, and security configuration.

An additional 15 planned RBAC unit tests require execution and verification.

## 4. End-to-End Testing Results

| Test Suite | Executed | Passed | Failed |
|---|---:|---:|---:|
| Application and Database Integration | 8 | 8 | 0 |
| Registration | 16 | 16 | 0 |
| Login | 18 | 18 | 0 |
| JWT and Profile | 20 | 20 | 0 |
| RBAC Authorization | 24 | 24 | 0 |
| Concurrent Registration | 8 | 8 | 0 |
| Rate Limiting | 10 | 10 | 0 |
| Swagger/OpenAPI Contract | 16 | 16 | 0 |
| **Total** | **120** | **120** | **0** |

- Test Suites: 8/8 passed
- Execution Time: 113.437 seconds
- Pass Rate: 100%

## 5. Functional and Security Test Scenarios

| Scenario | Expected Result | Observed Result |
|---|---|---|
| Valid registration | HTTP 201 | Pass |
| Duplicate email registration | HTTP 409 | Pass |
| Invalid registration data | HTTP 400 | Pass |
| Unauthorized role injection | HTTP 400 | Pass |
| Valid login | HTTP 200 with JWT | Pass |
| Incorrect credentials | HTTP 401 | Pass |
| Missing authentication token | HTTP 401 | Pass |
| Expired JWT | HTTP 401 | Pass |
| Modified JWT payload | HTTP 401 | Pass |
| Invalid JWT signature | HTTP 401 | Pass |
| Invalid issuer or audience | HTTP 401 | Pass |
| Deleted user profile access | HTTP 401 | Pass |
| Outdated role on profile endpoint | HTTP 401 | Pass |
| Unauthorized role access | HTTP 403 | Pass |
| Rate limit exceeded | HTTP 429 | Pass |
| Rate limit cooldown completed | Requests accepted again | Pass |
| Sensitive password exposure | No password fields returned | Pass |
| OpenAPI schema verification | Expected contract available | Pass |

## 6. Concurrent Registration Testing

Concurrent HTTP requests were generated using Promise.all().

| Scenario | Expected Result | Observed Result |
|---|---|---|
| Two requests using the same email | One success and one conflict | Pass |
| Ten requests using the same email | One success and nine conflicts | Pass |
| Ten requests using different emails | Ten successful registrations | Pass |
| Six normalized email variants | One success and five conflicts | Pass |
| Five requests for an existing account | Five conflicts | Pass |
| Concurrent role injection | All invalid requests rejected | Pass |
| Database integrity | No duplicate accounts | Pass |
| Registration after concurrency | Successful registration | Pass |

The PostgreSQL unique email constraint provides the final database-level protection against duplicate registrations.

These tests demonstrate correctness under the tested concurrent request patterns. They do not guarantee a specific database execution interleaving or establish production throughput.

## 7. Rate Limiting Verification

The application defines independent rate limits for registration, login, and general API requests.

The automated rate limiting tests use a shorter ten-second window to reduce testing duration.

The tests verify:

- Rejection of requests exceeding the configured limit.
- Structured HTTP 429 error responses.
- Independent login and registration limits.
- Availability of health endpoints during rate limiting.
- Request acceptance after the cooldown period.

The current implementation uses in-memory rate limiting for a single application instance. Distributed rate limiting is outside the verified scope.

## 8. Static Code Analysis

The project uses Oxlint for static code analysis.

Command:

`npm run lint -- --deny-warnings`

| Metric | Actual Result |
|---|---:|
| Files Analyzed | 57 |
| Rules Applied | 96 |
| Warnings | 0 |
| Errors | 0 |
| Execution Time | 14 milliseconds |
| Threads | 8 |

Result: PASS.

## 9. Database Cleanup

A database cleanup query was executed following the RBAC E2E testing phase.

The query returned zero remaining temporary users matching the E2E email prefix.

Cleanup verification after the latest complete regression run remains pending.

## 10. Issues Identified and Resolved

### Issue 1 — Invalid Password Byte-Length Validator

The initially suggested validation decorator was unavailable in the installed class-validator package.

Resolution: Implemented a custom UTF-8 byte-length validator and added dedicated unit tests.

### Issue 2 — Unicode Request Encoding

A PowerShell registration test did not initially preserve the intended Unicode request data.

Resolution: Updated the request script to send UTF-8 encoded JSON.

### Issue 3 — Registration Test Email Length

The initial registration E2E fixtures exceeded the supported email local-part length.

Resolution: Shortened generated identifiers and verified the corrected registration test suite.

### Issue 4 — Rate Limiting Configuration

The initial dynamic rate limiting implementation produced unexpected HTTP 500 responses.

Resolution: Replaced the implementation with
---

# Day 5 — Session Management Testing Report

**Date:** 11 December 2026

**Service:** Session Service

**Branch:** `feat/session-management`

## 1. Testing Objective

The objective of this testing phase is to verify session management functionality, lifecycle consistency, host ownership, concurrent participant joining, participant state recovery, security controls, and API documentation.

## 2. Testing Environment

| Component | Environment |
|---|---|
| Operating System | Windows |
| Backend | NestJS and TypeScript |
| Runtime | Node.js |
| Database | PostgreSQL 17 |
| Database Environment | Docker |
| Unit Testing | Jest |
| API Testing | Node.js integration test scripts |
| Static Analysis | Oxlint |
| Dependency Security | npm audit |
| Auth Service | localhost:3001 |
| Session Service | localhost:3002 |

The API regression scripts communicate with running services and use the local development database.

## 3. Regression Test Summary

| Test Suite | Expected Tests | Latest Result |
|---|---:|---|
| Unit Testing | 9 | 9 passed |
| Session CRUD | 20 | 20 passed |
| Session Lifecycle | 18 | 18 passed |
| Participant Joining | 18 | 18 passed |
| Session State | 20 | Completion reported; detailed output pending |
| Late Joiner | 12 | Completion reported; detailed output pending |
| Security Testing | 18 | 18 passed reported; final configuration verification pending |
| Swagger Testing | 20 | 20 passed |
| Total | 135 | Final evidence verification pending |

The expected regression suite contains 135 test cases.

Console output explicitly identifies 85 successful test cases across unit testing, CRUD, lifecycle, participant joining, and Swagger testing.

The remaining test results require complete output or configuration confirmation before recording a fully verified 135/135 result.

## 4. Unit Testing

Command:

```powershell
npm test -- --runInBand
```

Observed results:

| Metric | Result |
|---|---|
| Test Suites | 3 passed |
| Tests | 9 passed |
| Failed Tests | 0 |
| Execution Time | 3.838 seconds |

Covered test files:

- `src/common/validation.spec.ts`
- `src/app.controller.spec.ts`
- `src/sessions/utils/join-code.util.spec.ts`

The tests cover request validation, application controller behavior, and join code generation.

## 5. Session CRUD Testing

Script:

`node scripts/test-session-crud.cjs`

| Test Scenario | Expected Result | Actual Result |
|---|---|---|
| Create session | HTTP 201 | PASS |
| List sessions | HTTP 200 | PASS |
| Retrieve session | HTTP 200 | PASS |
| Search by title | Matching sessions | PASS |
| Filter by status | Filtered sessions | PASS |
| Pagination | Paginated response | PASS |
| Update session | HTTP 200 | PASS |
| Clear description | Description cleared | PASS |
| Unauthorized host access | HTTP 404 | PASS |
| Unauthorized host update | HTTP 404 | PASS |
| Unauthorized host deletion | HTTP 404 | PASS |
| Host list isolation | Owned sessions only | PASS |
| Invalid UUID | HTTP 400 | PASS |
| Invalid pagination | HTTP 400 | PASS |
| Invalid status filter | HTTP 400 | PASS |
| Empty update | HTTP 400 | PASS |
| Status injection | HTTP 400 | PASS |
| Missing JWT | HTTP 401 | PASS |
| Delete draft session | HTTP 204 | PASS |
| Retrieve deleted session | HTTP 404 | PASS |

Final result: 20/20 tests passed.

The test record cleanup operation also passed.

## 6. Session Lifecycle Testing

Script:

`node scripts/test-session-lifecycle.cjs`

| Test Scenario | Expected Result | Actual Result |
|---|---|---|
| Initial session status | DRAFT | PASS |
| End draft session | HTTP 409 | PASS |
| Unauthorized host start | HTTP 404 | PASS |
| Missing JWT | HTTP 401 | PASS |
| Invalid UUID | HTTP 400 | PASS |
| Concurrent start requests | One successful transition | PASS |
| Session after start | LIVE | PASS |
| Duplicate start | HTTP 409 | PASS |
| Update live session | HTTP 409 | PASS |
| Delete live session | HTTP 409 | PASS |
| Unauthorized host end | HTTP 404 | PASS |
| Concurrent end requests | One successful transition | PASS |
| Session after end | ENDED | PASS |
| End timestamp | Valid timestamp | PASS |
| Restart ended session | HTTP 409 | PASS |
| Duplicate end | HTTP 409 | PASS |
| Update ended session | HTTP 409 | PASS |
| Delete ended session | HTTP 409 | PASS |

Final result: 18/18 tests passed.

Concurrent lifecycle requests demonstrated that conflicting state transitions are rejected.

The test session was retained in the development database and requires cleanup.

## 7. Participant Joining Testing

Script:

`node scripts/test-session-joining.cjs`

| Test Scenario | Expected Result | Final Result |
|---|---|---|
| Missing JWT | HTTP 401 | PASS |
| Host attempts participant joining | HTTP 403 | PASS |
| Invalid join code format | HTTP 400 | PASS |
| Unknown join code | HTTP 404 | PASS |
| Join draft session | HTTP 409 | PASS |
| Start test session | HTTP 200 | PASS |
| Join live session | HTTP 200 | PASS |
| Duplicate joining | Existing membership | PASS |
| Lowercase join code | Accepted after normalization | PASS |
| Whitespace normalization | Accepted after normalization | PASS |
| Five concurrent join requests | No duplicate memberships | PASS |
| Participant ID injection | HTTP 400 | PASS |
| Participant-safe response | Protected fields excluded | PASS |
| No active polls | Empty array | PASS |
| Participant creates session | HTTP 403 | PASS |
| Participant ends session | HTTP 403 | PASS |
| Host ends session | HTTP 200 | PASS |
| Join ended session | HTTP 409 | PASS |

Initial regression result: 17/18 tests passed.

Final regression result: 18/18 tests passed after temporary rate limit overrides were applied to the running Session Service.

The final test session identifier was:

`06da4de9-40b4-40c0-a086-2c955afc09e3`

Database membership verification and fixture cleanup should be recorded separately.

## 8. Session State Recovery Testing

Script:

`node scripts/test-session-state.cjs`

The regression suite contains 20 test cases covering:

- Authentication and role restrictions.
- Invalid and unknown session identifiers.
- Draft session access restrictions.
- Participant membership validation.
- Live session snapshot retrieval.
- Participant-safe response fields.
- Concurrent snapshot requests.
- Ended session state recovery.
- Unauthorized access by non-members.

The developer reported completion of this test suite.

The complete console summary has not yet been captured in this report.

## 9. Late-Joiner Testing

Script:

`node scripts/test-late-joiner.cjs`

The regression suite contains 12 test cases covering:

- Joining an existing live session.
- Retrieval of currently open polls.
- Poll ordering and metadata.
- Available poll options.
- Exclusion of correct answer indicators.
- Participant-safe session information.
- State recovery consistency.
- Duplicate joining behavior.
- Membership persistence.

An initial test setup failed because all seeded participants were already members of the seeded live session.

The test setup was updated to register a new participant before performing the joining workflow.

The developer reported completion of this test suite.

The complete console summary and test fixture cleanup remain to be recorded.

## 10. Security Testing

Script:

`node scripts/test-session-security.cjs`

The regression suite contains 18 test cases covering:

- Service health endpoints.
- Helmet security headers.
- CORS origin restrictions.
- CORS preflight requests.
- JWT authentication.
- Role-based authorization.
- User-based request throttling.
- Structured HTTP 429 responses.
- Independent participant rate limit tracking.

An initial execution passed 12 tests and failed six security header and CORS checks.

The application configuration and bootstrap integration were reviewed and updated.

A subsequent 18/18 test summary was reported.

The exact test invocation and restoration of the original runtime rate limits must be confirmed before treating this result as fully verified security evidence.

## 11. Swagger Testing

Script:

`node scripts/test-session-swagger.cjs`

| Test Scenario | Actual Result |
|---|---|
| OpenAPI JSON availability | PASS |
| Swagger UI HTTP availability | PASS |
| API title | PASS |
| API version | PASS |
| JWT bearer security definition | PASS |
| All nine session endpoints | PASS |
| JWT authentication documentation | PASS |
| HTTP 401 documentation | PASS |
| HTTP 403 documentation | PASS |
| HTTP 429 documentation | PASS |
| Protected request fields excluded | PASS |
| Correct answer indicators excluded | PASS |

Final result: 20/20 tests passed.

The HTTP availability test does not independently verify every browser-side Swagger UI interaction.

## 12. Concurrency Testing

| Scenario | Expected Behavior | Result |
|---|---|---|
| Concurrent session start | Only one successful transition | PASS |
| Concurrent session end | Only one successful transition | PASS |
| Five concurrent joining requests | Idempotent membership creation | PASS |
| Duplicate joining | Existing membership returned | PASS |

The implementation uses PostgreSQL transactions, pessimistic locks, composite uniqueness constraints, and conflict-safe insertion.

These are functional concurrency tests and do not represent the final high-concurrency performance benchmark.

## 13. Build and Code Quality

| Quality Check | Observed Result |
|---|---|
| `npm run build` | Successful |
| `dist/main.js` exists | True |
| Unit tests | 9/9 passed |
| Oxlint warnings | 0 |
| Oxlint errors | 0 |
| Files analyzed | 54 |
| Lint execution time | 80 milliseconds |
| Production dependency vulnerabilities | 0 reported |

The production dependency audit was performed using:

```powershell
npm audit --omit=dev
```

This result applies to the production dependency audit at the time of execution. It does not guarantee the absence of all security vulnerabilities.

## 14. Issues Encountered and Resolutions

### Issue 1 — TypeORM Conflict API Compatibility

The initially proposed query builder conflict-handling method was unavailable in the installed TypeORM version.

Resolution:

Use parameterized PostgreSQL `INSERT ... ON CONFLICT DO NOTHING RETURNING id` within the transaction.

### Issue 2 — Existing Seed Join Code Compatibility

The initial join code validator rejected some existing seed codes.

Resolution:

Allow six-character uppercase alphanumeric input while retaining the restricted generation alphabet for newly generated codes.

### Issue 3 — Security Headers and CORS

An initial security test execution failed several Helmet and CORS checks.

Resolution:

Review the shared application configuration and ensure it is invoked during application bootstrap.

The final runtime security configuration requires verification.

### Issue 4 — Authentication Rate Limit During Regression

Multiple regression scripts exceeded the Auth Service login rate limit.

Observed error:

`HTTP 429 — Too Many Requests`

Resolution:

Separate functional regression execution from security limit verification. Use temporary process-level overrides or wait for the rate limit window to expire.

### Issue 5 — Participant Joining Rate Limit

The participant joining suite initially passed 17 tests and failed the final ended-session test.

Expected response: HTTP 409.

Actual response: HTTP 429.

The rate limiter rejected the request before lifecycle validation could execute.

Resolution:

Temporarily increase the join rate limit for functional regression testing and restart the Session Service.

Final result: 18/18 tests passed.

### Issue 6 — Environment Variable Overrides

Setting environment variables in the testing terminal did not modify the configuration of an already running Node.js service.

Resolution:

Set temporary environment variables in the service terminal before starting the service.

Temporary configuration logging was introduced to help inspect the effective runtime settings.

The debugging statements and temporary overrides must be removed after testing.

## 15. Database Integrity Verification

The following database checks are required:

- No duplicate participant memberships.
- Valid session lifecycle timestamps.
- No open polls belonging to ended sessions.
- Expected membership count for concurrent joining tests.
- Removal of temporary regression fixtures without affecting seed data.

The final SQL outputs and cleanup confirmation have not yet been captured in this report.

## 16. Performance Testing Status

No formal throughput or latency benchmark was conducted during this development phase.

The following metrics remain pending:

| Metric | Status |
|---|---|
| Requests per second | Not measured |
| Average API latency | Not measured |
| P95 API latency | Not measured |
| P99 API latency | Not measured |
| Load test error rate | Not measured |
| 200+ concurrent participants | Pending |
| Kafka producer throughput | Pending implementation |
| Kafka consumer throughput | Pending implementation |
| WebSocket delivery latency | Pending implementation |

Jest execution time and lint execution time are development tooling measurements, not production API performance measurements.

Formal load testing will be performed after response processing and real-time communication are integrated.

## 17. Known Limitations

- Regression scripts currently use the development database.
- Some temporary test fixtures remain in the database.
- Complete isolated integration testing remains pending.
- Distributed rate limiting has not been tested.
- High-concurrency performance has not been measured.
- Final restoration of temporary runtime overrides requires confirmation.
- Some regression summaries require additional evidence.

## 18. Conclusion

The observed regression results demonstrate successful session CRUD operations, controlled lifecycle transitions, participant joining, functional concurrency protection, and API documentation.

The production build, unit tests, static analysis, and production dependency audit completed successfully.

The expected regression coverage consists of 135 test cases. Final evidence collection, database cleanup, and runtime configuration verification remain necessary before recording a fully verified regression result.

The next development phase will implement Poll and Quiz Management.


---

## Day 6 — Poll and Quiz Management Testing

### 1. Testing Overview

Date: 11 December 2026

Service: Session Service

Module: Poll and Quiz Management

The objective of this testing phase is to validate
poll configuration, quiz rules, authorization,
lifecycle transitions, database consistency,
concurrent operations, and paginated retrieval.

### 2. Testing Environment

| Component | Configuration |
|---|---|
| Operating System | Windows |
| Node.js | v24.15.0 |
| Backend | NestJS and TypeScript |
| Database | PostgreSQL 17 |
| Database Name | live_polling_db |
| Database Runtime | Docker |
| Auth Service | localhost:3001 |
| Session Service | localhost:3002 |
| Response Service | localhost:3003 |
| Unit Testing | Jest |
| API Testing | Node.js and Fetch API |
| API Documentation | Swagger / OpenAPI |

Functional API tests use controlled fixtures
in the local development database.

These tests are not production load tests.

### 3. Testing Objectives

- Validate all four supported poll types.
- Validate quiz configuration and correct answers.
- Reject invalid poll configurations.
- Enforce authentication and role authorization.
- Prevent unauthorized access to host resources.
- Validate poll lifecycle transitions.
- Verify database persistence.
- Verify concurrent operation consistency.
- Protect correct answers from participants.
- Validate search, filtering, and pagination.
- Verify OpenAPI documentation.

### 4. Unit Testing

Unit tests cover poll configuration validation
and existing Session Service functionality.

Poll validation scenarios include:

- Single-choice configuration.
- Multiple-choice configuration.
- Rating boundaries.
- Short-text configuration.
- Duplicate option rejection.
- Quiz points validation.
- Correct-answer validation.
- Invalid poll-type combinations.

Final unit test execution results must be recorded
from the actual Jest output.

### 5. Poll Creation API Testing

Test script:

scripts/test-poll-creation.cjs

Total test cases: 30

| Test Category | Expected Result |
|---|---|
| Single-choice creation | HTTP 201 |
| Multiple-choice creation | HTTP 201 |
| Rating poll creation | HTTP 201 |
| Short-text creation | HTTP 201 |
| Valid quiz creation | HTTP 201 |
| Missing authentication | HTTP 401 |
| Participant access | HTTP 403 |
| Another host access | HTTP 404 |
| Invalid session UUID | HTTP 400 |
| Invalid poll configuration | HTTP 400 |
| Protected field injection | HTTP 400 |
| Explicit null values | HTTP 400 |
| Creation in live session | HTTP 201 |
| Creation in ended session | HTTP 409 |
| Concurrent creation | Unique poll positions |

### 6. Identified Defect — Explicit Null Validation

Defect ID: POLL-BUG-001

Test case: PC-24

Expected result:

Explicit null values in optional configuration
fields should be rejected with HTTP 400.

Actual result:

The API accepted the request and returned HTTP 201.

An additional poll was persisted in the database.

Initial execution results:

| Metric | Result |
|---|---|
| Total tests | 30 |
| Passed | 27 |
| Failed | 3 |

Affected test cases:

- PC-24: Explicit null field.
- PC-28: Database persistence.
- PC-30: Rejected requests leave no extra polls.

The persistence-related failures occurred because
the invalid request created an additional poll.

Expected database poll count: 12

Actual database poll count: 13

### 7. Defect Resolution

The identified validation issue was associated
with optional field validation.

The IsOptional decorator skips validation for
undefined and null values.

The intended API contract permits omitted optional
fields but rejects explicit null values for
non-nullable configuration fields.

The corrective approach uses conditional validation
that skips validation only when a field is undefined.

Example:

```typescript
@ValidateIf((_object, value) => value !== undefined)
@IsBoolean()
isQuiz?: boolean;
```

The correction was reported as completed.

A final successful execution of all 30 creation
tests must be confirmed using the test output.

### 8. Poll Retrieval API Testing

Test script:

scripts/test-poll-retrieval.cjs

Verified initial execution:

| Metric | Result |
|---|---|
| Total tests | 22 |
| Passed | 22 |
| Failed | 0 |

Testing coverage:

- Empty poll list.
- Poll ordering.
- Option ordering.
- Single-poll retrieval.
- Correct-answer visibility for hosts.
- Quiz points preservation.
- Rating poll retrieval.
- Short-text poll retrieval.
- Authentication.
- Role authorization.
- Ownership validation.
- Invalid resource identifiers.
- Concurrent retrieval consistency.
- Historical poll retrieval.

The listing response contract was subsequently
updated to support pagination.

The retrieval test script was updated accordingly.

The latest execution against the paginated contract
requires final output confirmation.

### 9. Poll Update and Delete Testing

Testing objectives:

- Update valid draft polls.
- Reject invalid configuration updates.
- Prevent protected field modifications.
- Preserve poll identity.
- Maintain option consistency.
- Reject unauthorized modifications.
- Prevent modification of open polls.
- Prevent modification of closed polls.
- Delete eligible draft polls.
- Preserve database referential integrity.

Final execution results are pending confirmation.

### 10. Poll Lifecycle Testing

Testing objectives:

- Open a draft poll in a live session.
- Reject opening polls in draft sessions.
- Reject opening polls in ended sessions.
- Reject invalid lifecycle transitions.
- Close an open poll.
- Prevent reopening closed polls.
- Prevent modification of active polls.
- Close open polls when the session ends.
- Validate concurrent lifecycle operations.

A 32-case functional test execution was observed:

| Metric | Result |
|---|---|
| Total tests | 32 |
| Passed | 32 |
| Failed | 0 |

The exact test script associated with this output
must be confirmed before assigning the result
to a specific test suite.

### 11. Concurrency Testing

Concurrent poll creation was tested using five
simultaneous requests.

Observed result:

All five requests completed successfully.

Observed poll positions:

9, 10, 11, 12, 13

No duplicate positions were observed in this
concurrent creation test.

The position sequence includes an additional poll
created by the previously identified null
validation defect.

The concurrency test demonstrates functional
coordination of poll creation requests.

It does not establish maximum system throughput.

### 12. Participant Data Protection Testing

Expected security behavior:

- Participants cannot access host-only poll APIs.
- Participants receive eligible active polls
  through session joining and state endpoints.
- Correct-answer information is excluded from
  participant option responses.
- Host-only quiz information remains protected.

The existing retrieval tests verified that
participants cannot access host-only poll details.

Participant-safe response payload verification
must also be included in the final regression.

### 13. Search, Filtering and Pagination Testing

Test script:

scripts/test-poll-pagination.cjs

Planned test cases: 32

| Category | Test Cases |
|---|---:|
| Pagination | 7 |
| Search | 5 |
| Poll filters | 6 |
| Combined filters | 2 |
| Query validation | 8 |
| Authentication and ownership | 4 |
| Total | 32 |

Test fixtures include:

- Nine single-choice polls.
- Two multiple-choice polls.
- Two rating polls.
- Two short-text polls.
- Three quizzes included in the single-choice polls.

Total fixture polls: 15

Testing verifies:

- Default and custom page sizes.
- Page navigation metadata.
- Empty results.
- Stable ordering.
- Case-insensitive search.
- Literal substring matching.
- Combined filters.
- Invalid query parameter rejection.
- Ownership enforcement.

Final execution results are pending confirmation.

### 14. Swagger and OpenAPI Testing

Test script:

scripts/test-poll-swagger.cjs

Planned test cases: 20

Testing coverage:

- OpenAPI document availability.
- API title.
- Seven poll management operations.
- Request DTO schemas.
- Response DTO schemas.
- Pagination metadata.
- Query parameter documentation.
- HTTP success status codes.
- Bearer authentication.
- Error response documentation.

OpenAPI export location:

docs/openapi/session-service.openapi.json

Final Swagger test results and export verification
are pending confirmation.

### 15. Infrastructure Verification

Observed infrastructure results:

| Component | Observed Status |
|---|---|
| PostgreSQL | Healthy |
| Auth Service | Ready |
| Session Service | Initially unreachable |
| Response Service | Initially unreachable |

The Session Service and Response Service were
subsequently reported as started successfully.

The initial connection errors were associated
with unavailable local service endpoints.

No database failure was established.

### 16. Test Script Availability Issue

Defect ID: POLL-TEST-001

Observed error:

MODULE_NOT_FOUND

Affected script:

scripts/test-poll-swagger.cjs

The test command could not locate the required
JavaScript test file.

The corrective action was to create the missing
file, save the Swagger test implementation, and
rerun the command.

This was a test setup issue rather than an
established application runtime defect.

Successful execution remains to be confirmed.

### 17. Database Integrity Verification

The following checks are included in the
final database quality gate:

- Duplicate poll positions within a session.
- Open polls belonging to ended sessions.
- Invalid poll lifecycle timestamps.
- Orphan poll options.
- Invalid quiz configuration.
- Referential integrity violations.

Expected result:

No invalid records.

Actual final query results must be recorded
after execution.

### 18. Existing Session Regression Testing

Existing Session Service functionality must remain
compatible with the Poll Management changes.

| Test Suite | Planned Cases |
|---|---:|
| Session CRUD | 20 |
| Session Lifecycle | 18 |
| Participant Joining | 18 |
| Session State Recovery | 20 |
| Late Joiner | 12 |
| Total | 88 |

The final Day 6 regression execution results
are pending confirmation.

### 19. Performance Considerations

Implemented design considerations:

- Database-level pagination.
- Batch option retrieval.
- Parameterized search queries.
- Existing relationship indexes.
- Explicit response DTO mapping.
- Transaction-based consistency.
- Bounded page size.

Batch option retrieval avoids executing a separate
option query for every poll.

Session-level pessimistic locking coordinates
conflicting writes.

Potential performance limitations include:

- Session-level write serialization.
- Large pagination offsets.
- Substring search on large datasets.
- Additional transaction overhead.

No performance improvement percentages are claimed
without measured baseline and comparison results.

### 20. Load Testing Status

The required large-scale load test has not yet
been completed.

Planned load testing will evaluate:

- At least 200 concurrent participants.
- Request throughput.
- HTTP error rate.
- Response latency.
- P95 latency.
- Kafka publishing throughput.
- Consumer processing throughput.
- Duplicate submission handling.
- Database contention.
- Real-time update delivery.

Load testing will be performed after Kafka,
response processing, and real-time integration.

### 21. Final Quality Gate

| Verification | Status |
|---|---|
| Final TypeScript build | Pending evidence |
| Final unit test execution | Pending evidence |
| Final lint execution | Pending evidence |
| Production dependency audit | Pending evidence |
| Poll creation regression | Pending evidence |
| Updated poll retrieval regression | Pending evidence |
| Poll update and delete regression | Pending evidence |
| Poll lifecycle regression | Pending evidence |
| Poll pagination regression | Pending evidence |
| Session regression | Pending evidence |
| Swagger verification | Pending evidence |
| OpenAPI export | Pending evidence |
| Database integrity | Pending evidence |
| Git whitespace verification | Pending evidence |
| Secret exposure verification | Pending evidence |

Pending evidence does not necessarily indicate
an implementation failure.

It indicates that the final execution output
has not yet been recorded in this report.

### 22. Test Data Management

Functional test scripts create controlled test
sessions, polls, and options.

Some scripts retain test fixtures to support
database inspection and debugging.

Retained fixtures should be identified using
their generated test session IDs.

Test data must not be confused with production
data or performance benchmark results.

Future improvements should include automated
fixture cleanup and isolated test databases.

### 23. Known Limitations

- Full production-scale load testing is pending.
- Kafka integration is pending.
- Real-time broadcasting is pending.
- Distributed rate limiting is not implemented.
- Final regression evidence is incomplete.
- Some functional tests retain database fixtures.
- Consumer idempotency testing is pending.
- End-to-end participant response testing is pending.

### 24. Conclusion

The Day 6 testing phase established functional
coverage for poll configuration, retrieval,
authorization, lifecycle operations, concurrency,
and pagination.

An explicit null validation defect was identified
through automated testing.

The corrective approach was documented and the
final regression must confirm its resolution.

Final readiness will be determined using actual
test execution results rather than expected
test counts.

The next phase will introduce Kafka-based
response submission and asynchronous processing.

## Day 7 — Kafka verification (12 December 2026)

| Check | Observed result |
|---|---|
| Kafka smoke tests | 5/5 passed |
| Session unit tests | 131/131, 8 suites, 7.678 seconds |
| Earlier Response unit tests | 20/20 passed |
| Session lint | 0 warnings, 0 errors |
| Initial lifecycle integration | 4 passed, 1 failed; stopped at session start HTTP 500 |
| Corrected integration | 22/22 passed |
| PostgreSQL log inspection after correction | No matching errors in two-minute window |

Latest integration identifiers: session e94b399e-9bc2-44fa-871b-41856d0c8f37; poll 979bd9c4-39c9-4bea-89a5-831f8234df9e; event 641b1196-cb29-4a7d-8cf9-9e9ff8fc67fd. The suite exercises authentication, session/poll transitions, membership, asynchronous submission, status ownership and concurrent duplicate rejection. Earlier database checks showed two persisted responses with score 10 and no duplicate response rows. Replay row-count checks passed earlier; offset evidence was not retained.

Pending retained evidence: latest lifecycle ordering, automatic poll closure, consumer stop/restart, fresh submissions during downtime, DLQ offset correlation, transient retry and exhaustion, final Response regression and production audit. No 200-participant throughput, p95 latency or error-rate measurement is available. Historical results above are separate runs and must not be added as unique tests.


---

## Day 8 — Real-Time WebSocket Testing and Regression

**Project:** Real-Time Live Polling & Feedback Platform
**Developer:** Aniket Gosavi
**Date:** 12 December 2026
**Phase:** Real-Time WebSocket Integration
**Status:** Regression testing completed

## 1. Testing Overview

The objective of Day 8 testing was to validate the
realtime communication layer integrated with Kafka,
PostgreSQL, and the existing NestJS backend services.

Testing focused on authentication, authorization,
room management, event delivery, JWT expiration,
private notifications, and session state recovery.

Existing backend functionality was also verified
through regression testing.

## 2. Testing Objectives

- Verify WebSocket connection authentication.
- Validate RS256 JWT signatures.
- Reject invalid and expired access tokens.
- Enforce allowed connection origins.
- Verify session ownership and participant membership.
- Validate WebSocket request payloads.
- Verify Kafka-driven realtime notifications.
- Ensure private submission notification isolation.
- Verify explicit session room leaving.
- Verify automatic disconnection after JWT expiration.
- Verify reconnection and session state recovery.
- Detect regressions in existing backend functionality.

## 3. Testing Environment

| Component | Technology |
|---|---|
| Operating System | Windows |
| Runtime | Node.js |
| Backend Framework | NestJS |
| Programming Language | TypeScript |
| Database | PostgreSQL |
| Message Broker | Apache Kafka |
| Realtime Communication | Socket.IO |
| Unit Testing | Jest |
| Integration Testing | Node.js test scripts |
| Code Quality | Oxlint |
| Dependency Audit | npm audit |

### Service Configuration

| Service | Port |
|---|---:|
| Auth Service | 3001 |
| Session Service | 3002 |
| Response Service | 3003 |
| PostgreSQL | 5432 |
| Kafka | 9092 |
| Planned React Frontend | 5173 |

The tests were executed using local development
services and controlled test fixtures.

## 4. Testing Strategy

The testing strategy combines:

1. Unit testing.
2. Authentication testing.
3. Authorization testing.
4. WebSocket integration testing.
5. Kafka event integration testing.
6. JWT expiration testing.
7. Reconnection testing.
8. Backend regression testing.
9. Dependency security auditing.

```mermaid
flowchart TD
    A[Testing Strategy] --> B[Unit Testing]
    A --> C[Authentication Testing]
    A --> D[Integration Testing]
    A --> E[Reconnection Testing]
    A --> F[Regression Testing]

    D --> G[Kafka Events]
    D --> H[WebSocket Notifications]
    D --> I[Room Authorization]

    F --> J[Build]
    F --> K[Lint]
    F --> L[Dependency Audit]
```

## 5. WebSocket Authentication Testing

Test script:

    scripts/test-websocket-auth.cjs

| ID | Test Scenario | Expected Result | Actual Result | Status |
|---|---|---|---|---|
| WS-01 | Valid Host JWT | Connection accepted | Accepted | PASS |
| WS-02 | Valid Participant JWT | Connection accepted | Accepted | PASS |
| WS-03 | Missing JWT | Connection rejected | Rejected | PASS |
| WS-04 | Invalid JWT | Connection rejected | Rejected | PASS |
| WS-05 | Tampered JWT signature | Connection rejected | Rejected | PASS |
| WS-06 | Unauthorized origin | Connection rejected | Rejected | PASS |
| WS-07 | Missing origin | Connection rejected | Rejected | PASS |

### Test Summary

| Metric | Result |
|---|---:|
| Total tests | 7 |
| Passed | 7 |
| Failed | 0 |
| Success rate | 100% |

The authentication tests verified that valid access
tokens allow connections and invalid authentication
requests are rejected.

## 6. WebSocket Integration Testing

Test script:

    scripts/test-websocket-integration.cjs

| ID | Test Scenario | Expected Result | Actual Result | Status |
|---|---|---|---|---|
| WS-08 | Host joins own session | Access allowed | Allowed | PASS |
| WS-09 | Another host joins session | Access denied | Denied | PASS |
| WS-10 | Joined participant | Access allowed | Allowed | PASS |
| WS-11 | Unjoined participant | Access denied | Denied | PASS |
| WS-12 | Invalid UUID | Request rejected | Rejected | PASS |
| WS-13 | Extra payload fields | Request rejected | Rejected | PASS |
| WS-14 | Poll opened | Notification received | Received | PASS |
| WS-15 | Private submission notification | Notification received | Received | PASS |
| WS-16 | Results updated | Notification received | Received | PASS |
| WS-17 | Leaderboard updated | Notification received | Received | PASS |
| WS-18 | Private notification isolation | No unauthorized delivery | No delivery observed | PASS |
| WS-19 | Poll closed | Notification received | Received | PASS |
| WS-20 | Participant leaves room | Leave acknowledged | Acknowledged | PASS |
| WS-21 | Session ended | Notification received | Received | PASS |
| WS-22 | Notification after room leave | No delivery | No delivery observed | PASS |

### Test Summary

| Metric | Result |
|---|---:|
| Total tests | 15 |
| Passed | 15 |
| Failed | 0 |
| Success rate | 100% |

### Latest Test Identifiers

Session ID:

    3b5fea8b-9984-4915-add5-12a0c5efb53b

Poll ID:

    684862a7-7081-40dc-ba39-1ff43f8c6d62

### Validation

The integration tests verified communication between:

- Auth Service.
- Session Service.
- Response Service.
- PostgreSQL.
- Apache Kafka.
- Socket.IO clients.

The tests also verified private notification isolation
and session room access restrictions within the tested
scenarios.

Result and leaderboard notifications currently indicate
that data has changed. Complete aggregate calculations
are not covered by these tests.

The extra payload rejection test should additionally
be repeated using an otherwise authorized participant
to isolate payload validation from authorization.

## 7. JWT Expiration Testing

Test script:

    scripts/test-websocket-expiry.cjs

| ID | Test Scenario | Expected Result | Actual Result | Status |
|---|---|---|---|---|
| WS-23 | Already expired JWT | Connection rejected | Rejected | PASS |
| WS-24 | Valid short-lived JWT | Connection accepted | Accepted | PASS |
| WS-25 | JWT expires during connection | Notify and disconnect | Observed | PASS |
| WS-26 | Reconnect using expired JWT | Connection rejected | Rejected | PASS |

### Test Summary

| Metric | Result |
|---|---:|
| Total tests | 4 |
| Passed | 4 |
| Failed | 0 |
| Success rate | 100% |

### JWT Expiration Workflow

```mermaid
flowchart TD
    A[Authenticated Connection] --> B[JWT Expiration Timer]
    B --> C[Token Expires]
    C --> D[Emit auth:expired]
    D --> E[Disconnect Socket]
    E --> F[Reject Expired Token Reconnection]
```

Short-lived synthetic JWTs were generated using the
local development signing key.

The normal application JWT expiration configuration
was not changed for these tests.

The signing key must not be committed to GitHub.

These tests validate expiration handling but do not
establish token revocation or database user existence
verification.

## 8. Reconnection and State Recovery Testing

Test script:

    scripts/test-websocket-reconnection.cjs

| ID | Test Scenario | Expected Result | Actual Result | Status |
|---|---|---|---|---|
| WS-27 | Participant disconnects | Socket disconnected | Disconnected | PASS |
| WS-28 | Poll opened while participant offline | Host receives event | Received | PASS |
| WS-29 | Participant reconnects | New connection established | Connected | PASS |
| WS-30 | Participant rejoins session room | Room access allowed | Allowed | PASS |
| WS-31 | Latest session state recovered | Open poll recovered | Recovered | PASS |
| WS-32 | Notifications resume | Poll closure received | Received | PASS |

### Test Summary

| Metric | Result |
|---|---:|
| Total tests | 6 |
| Passed | 6 |
| Failed | 0 |
| Success rate | 100% |
| Exit code | 0 |

### Latest Test Identifiers

Session ID:

    30373ee2-bec1-4e8e-bf85-8828120444f7

Poll ID:

    8ee05d84-cf69-4f23-8391-80078f8db717

### Recovery Workflow

```mermaid
sequenceDiagram
    participant H as Host
    participant S as Session Service
    participant W as WebSocket Gateway
    participant P as Participant

    P->>W: Connect and join session
    P--xW: Disconnect
    H->>S: Open poll
    S->>W: Lifecycle notification through Kafka
    W-->>H: Poll opened
    P->>W: Reconnect with JWT
    P->>W: Rejoin session room
    P->>S: GET latest session state
    S-->>P: Current active polls
    H->>S: Close poll
    S->>W: Lifecycle notification through Kafka
    W-->>P: Poll closed
```

The test verifies that a participant can recover
missed session state through REST APIs after manually
reconnecting to the WebSocket gateway.

Automatic browser reconnection and frontend snapshot
reconciliation remain pending.

## 9. Backend Unit Testing

### 9.1 Session Service

| Metric | Actual Result |
|---|---:|
| Test suites | 8 |
| Passed suites | 8 |
| Total tests | 131 |
| Passed tests | 131 |
| Failed tests | 0 |
| Snapshots | 0 |
| Execution time | 5.404 seconds |

Verified test files:

- create-poll.dto.spec.ts
- submit-response.dto.spec.ts
- app.controller.spec.ts
- poll-validation.util.spec.ts
- answer-validation.util.spec.ts
- validation.spec.ts
- join-code.util.spec.ts
- kafka-partition-key.util.spec.ts

### 9.2 Response Service

| Metric | Actual Result |
|---|---:|
| Test suites | 4 |
| Passed suites | 4 |
| Total tests | 20 |
| Passed tests | 20 |
| Failed tests | 0 |
| Snapshots | 0 |
| Execution time | 2.32 seconds |

Verified test files:

- validation.spec.ts
- app.controller.spec.ts
- quiz-scoring.util.spec.ts
- kafka-partition-key.util.spec.ts

### 9.3 Combined Unit Test Summary

| Service | Passed | Failed |
|---|---:|---:|
| Session Service | 131 | 0 |
| Response Service | 20 | 0 |
| Total | 151 | 0 |

These unit tests include previously implemented
backend functionality.

Dedicated unit tests for the realtime gateway,
socket authentication service, room authorization
service, and broadcast service remain pending.

## 10. Build Verification

Build command:

    npm run build

| Service | Actual Result |
|---|---|
| Session Service | PASS |
| Response Service | PASS |

Both services compiled successfully.

No compilation failure was reported during the
final build verification.

## 11. Code Quality Verification

Lint command:

    npm run lint

| Metric | Session Service | Response Service |
|---|---:|---:|
| Files analyzed | 90 | 51 |
| Rules applied | 96 | 96 |
| Warnings | 0 | 0 |
| Errors | 0 | 0 |
| Execution time | 136 ms | 147 ms |

Both services successfully passed lint verification.

## 12. Production Dependency Security Audit

Audit command:

    npm audit --omit=dev

| Service | Reported Vulnerabilities | Status |
|---|---:|---|
| Session Service | 0 | PASS |
| Response Service | 0 | PASS |

The audit reported zero known production dependency
vulnerabilities at the time of execution.

Development dependencies are excluded from this audit.

A successful dependency audit does not guarantee
complete application security.

## 13. Final Regression Summary

| Testing Category | Total | Passed | Failed |
|---|---:|---:|---:|
| Session Service unit tests | 131 | 131 | 0 |
| Response Service unit tests | 20 | 20 | 0 |
| WebSocket authentication | 7 | 7 | 0 |
| WebSocket integration | 15 | 15 | 0 |
| JWT expiration | 4 | 4 | 0 |
| Reconnection and state recovery | 6 | 6 | 0 |
| Total | 183 | 183 | 0 |

### Overall Results

- Total regression checks: 183
- Successful checks: 183
- Failed checks on latest successful retests: 0
- Latest successful test rate: 100%
- Backend unit test suites: 12
- WebSocket test scenarios: 32
- Build verification: PASS
- Lint verification: PASS
- Production dependency audit: PASS

The results combine the latest successful execution
of each test category.

They do not represent a single uninterrupted test run.

Historical test executions must not be added to these
results as additional unique test cases.

## 14. Defects and Issues Encountered

### 14.1 Missing Kafka Broadcast Integration

Problem:

The initial WebSocket integration test passed only
7 out of 15 scenarios.

Several realtime notifications were not received.

Affected functionality:

- Poll opened notifications.
- Private submission notifications.
- Results updated notifications.
- Leaderboard updated notifications.
- Poll closed notifications.
- Session ended notifications.

Identified cause:

Some required Kafka consumer broadcast integration
changes had not been applied.

Corrective action:

- Integrated RealtimeModule with KafkaModule.
- Connected lifecycle events to realtime broadcasts.
- Connected response processing to realtime broadcasts.
- Rebuilt and restarted the Response Service.
- Repeated integration testing.

Result:

    Passed: 15
    Failed: 0
    Total: 15

Status: Corrected and verified.

### 14.2 Authentication Rate Limiting

Problem:

Repeated regression testing triggered HTTP 429
responses from the authentication endpoint.

Observed error:

```json
{
  "statusCode": 429,
  "errorCode": "TOO_MANY_REQUESTS",
  "message": "ThrottlerException: Too Many Requests"
}
```

Affected endpoint:

    POST /api/v1/auth/login

Corrective action:

Allowed the authentication rate-limit window to reset
before repeating the integration and reconnection tests.

Rate limiting was not disabled as part of the fix.

Result:

- WebSocket integration: 15/15 PASS.
- Reconnection testing: 6/6 PASS.

Status: Successfully retested.

### 14.3 Temporary JWT Expiration Failures

Problem:

Three JWT expiration tests temporarily failed during
regression testing.

Initial result:

    Passed: 1
    Failed: 3
    Total: 4

Valid short-lived JWT connections were rejected.

The exact root cause was not established.

Corrective action:

The expiration test suite was executed again.

Final result:

    Passed: 4
    Failed: 0
    Total: 4

Status: Successful retest; root cause unconfirmed.

### 14.4 Incomplete Reconnection Test Execution

Problem:

One reconnection test execution displayed only the
test heading and returned without a complete summary.

Corrective action:

The test was executed again with Node.js diagnostic
flags.

Final result:

    Passed: 6
    Failed: 0
    Total: 6
    Exit Code: 0

Status: Successful retest; root cause unconfirmed.

### 14.5 Jest Experimental Warning

Observed warning:

    ExperimentalWarning: VM Modules is an
    experimental feature and might change at any time.

The warning originated from the experimental Node.js
VM Modules configuration used by Jest.

The warning did not prevent successful test execution.

Status: Non-blocking warning.

## 15. Room Lifecycle Verification

| Scenario | Verification Status |
|---|---|
| Explicit session room leave | Verified |
| Notification isolation after leave | Verified within test window |
| Socket disconnection | Verified |
| JWT expiration disconnection | Verified |
| Session room restoration | Verified |
| Session ended notification | Verified |
| Dedicated room count stress test | Pending |
| Automatic session-end room eviction | Intentionally deferred |

Socket.IO automatically removes disconnected sockets
from their rooms.

Immediate session-end room eviction is deferred to
allow final notifications for previously accepted
responses.

Frontend session exit and component cleanup must
manage room membership and event listeners.

## 16. Test Execution Commands

### WebSocket Authentication

```powershell
node scripts/test-websocket-auth.cjs
```

### WebSocket Integration

```powershell
Start-Sleep -Seconds 65

node scripts/test-websocket-integration.cjs
```

### JWT Expiration

```powershell
node scripts/test-websocket-expiry.cjs
```

### Reconnection

```powershell
Start-Sleep -Seconds 65

node scripts/test-websocket-reconnection.cjs
```

### Session Service Regression

```powershell
cd services/session-service

npm run build
npm run lint
npm test -- --runInBand
npm audit --omit=dev
```

### Response Service Regression

Run from the repository root:

```powershell
cd services/response-service

npm run build
npm run lint
npm test -- --runInBand
npm audit --omit=dev
```

The backend services and required infrastructure
must be running before executing WebSocket integration
tests.

Local test credentials must be configured without
committing passwords to the repository.

## 17. Performance Testing Plan

The project requires performance testing with at
least 200 concurrent participants.

Performance testing will be performed using a
dedicated load testing tool such as k6 or Artillery.

### Planned Scenarios

| Scenario | Objective | Status |
|---|---|---|
| Concurrent participant joining | Measure join API behavior | Pending |
| 200 concurrent submissions | Measure response acceptance | Pending |
| Concurrent duplicate submissions | Verify duplicate protection under load | Pending |
| Kafka consumer interruption | Verify asynchronous recovery | Pending |
| Kafka broker interruption | Verify event acceptance and recovery | Pending |
| Concurrent WebSocket connections | Measure connection stability | Pending |
| Frequent result notifications | Measure delivery behavior | Pending |
| Analytics requests | Measure query performance | Pending |

### Planned Performance Metrics

| Metric | Actual Result |
|---|---|
| Concurrent participants | Not measured |
| Requests per second | Not measured |
| Response processing throughput | Not measured |
| Average API latency | Not measured |
| p95 API latency | Not measured |
| p99 API latency | Not measured |
| End-to-end processing latency | Not measured |
| WebSocket notification latency | Not measured |
| Load-test error rate | Not measured |
| Kafka consumer lag under load | Not measured |
| CPU utilization under load | Not measured |
| Memory utilization under load | Not measured |

Unit test execution duration must not be treated as
API response latency or system throughput.

HTTP 202 acceptance must be measured separately from
successful asynchronous response processing.

No production-scale performance claim is made until
actual load testing has been completed.

## 18. Planned Performance Optimization

Potential optimization areas include:

- Efficient PostgreSQL aggregation queries.
- Appropriate database indexes.
- Reduced redundant frontend API requests.
- Coalesced realtime result notifications.
- Controlled frontend data invalidation.
- Efficient Kafka consumer processing.
- Connection and event delivery monitoring.

Optimizations must be justified using measured
performance results rather than assumptions.

Redis caching and distributed Socket.IO adapters
will be considered only when justified by the
observed workload and deployment requirements.

## 19. Test Data Management

Integration tests create controlled test fixtures,
including users, sessions, polls, memberships,
and responses.

Generated identifiers allow test data to be inspected
during debugging.

Some fixtures remain in the local development database
after test execution.

Future improvements should include:

- Automated fixture cleanup.
- Isolated integration test databases.
- Reproducible load testing datasets.
- Environment-specific test credentials.
- Automated test report collection.

Test data must not be confused with production data.

## 20. Known Limitations

- Automatic frontend reconnection remains pending.
- Frontend event deduplication remains pending.
- Snapshot and event reconciliation remains pending.
- Submission status recovery in the frontend remains pending.
- Dedicated realtime service unit tests remain pending.
- Dedicated room cleanup stress testing remains pending.
- WebSocket message rate limiting requires review.
- Token revocation is not implemented.
- Multi-instance WebSocket broadcasting is not implemented.
- Aggregate results and leaderboard testing remains pending.
- Analytics and CSV export testing remains pending.
- Kafka retry exhaustion verification remains incomplete.
- Remaining Kafka recovery evidence must be collected.
- Full application Docker Compose testing remains pending.
- Load testing with 200 or more participants remains pending.
- Earlier database benchmark and migration rollback evidence
  must be completed where not already recorded.

## 21. Next Testing Phase

Day 9 testing will focus on:

- Poll results calculation.
- Option distribution.
- Rating analytics.
- Short text response retrieval.
- Quiz leaderboard calculation.
- Participation rate calculation.
- Response time analytics.
- Aggregate query correctness.
- Analytics authorization.
- API validation.
- Pagination and filtering.
- Swagger API documentation.
- Database query performance.

These tests will extend the existing realtime
communication foundation with verified aggregate
result functionality.

## 22. Conclusion

Day 8 established a tested realtime communication
foundation for the Real-Time Live Polling &
Feedback Platform.

The latest successful regression executions passed
183 checks across the Session Service, Response
Service, and WebSocket integration scripts.

Authentication, room authorization, Kafka-driven
notifications, private notification isolation,
JWT expiration, and manual reconnection were
successfully verified within the tested scenarios.

Both backend services passed build verification,
lint verification, and production dependency audits.

Remaining analytics implementation, frontend
integration, security hardening, recovery verification,
and performance testing must be completed before
final production readiness assessment.

## Frontend and Docker Integration Verification

Date: 14 December 2026

| Test | Result |
|---|---|
| Frontend production build | Passed |
| Docker service startup | Passed |
| Database migration initialization | Passed |
| Kafka topic initialization | Passed |
| Frontend application access | Passed |
| Manual host and participant workflow | Developer-reported pass |
| 250 concurrent submission acceptance | Passed |
| Second benchmark database integrity | Passed |
| Duplicate persisted responses in second benchmark | Zero |
| p95 latency below 500 ms | Failed |
| Authentication beyond 15 minutes | Known limitation |

Detailed benchmark results are documented in
[Load Testing Report](load-testing-report.md).

Concurrent duplicate submission and consumer recovery
scripts are available. Their final results require
verification against saved test evidence.
