# Load Testing and Performance Report

## 1. Objective

Evaluate concurrent response submissions, API latency,
data integrity and duplicate response prevention.

## 2. Environment

- Docker Compose
- NestJS backend services
- PostgreSQL 17
- Apache Kafka 4.1.1
- k6 2.4.0
- Local development environment

## 3. Test Methodology

250 authenticated participants joined a live session.

Each participant submitted one response to an open poll.

Requests were synchronized to generate concurrent traffic.

The submission API was accessed directly rather than
through the frontend Nginx gateway.

## 4. Performance Targets

- Concurrent participants: At least 200
- Request success rate: At least 99%
- Duplicate persisted responses: Zero
- Target p95 submission latency: Below 500 ms

## 5. Benchmark Results

| Metric | Baseline | Optimization Experiment |
|---|---:|---:|
| Concurrent participants | 250 | 250 |
| Accepted submissions | 250 | 250 |
| Rejected submissions | 0 | 0 |
| Success rate | 100% | 100% |
| Error rate | 0% | 0% |
| Average latency | 633.82 ms | 816.67 ms |
| Median latency | 654.60 ms | 825.98 ms |
| p90 latency | 1004.50 ms | 1361.39 ms |
| p95 latency | 1056.40 ms | 1442.66 ms |
| p99 latency | 1095.09 ms | 1501.51 ms |
| Maximum latency | 1097.50 ms | 1513.61 ms |

## 6. Data Integrity Verification

The second benchmark was verified against PostgreSQL.

| Metric | Actual Result |
|---|---:|
| Persisted responses | 250 |
| Unique participants | 250 |
| Unique event IDs | 250 |
| Duplicate responses | 0 |
| Processed submissions | 250 |

All accepted submissions from this benchmark were
successfully persisted.

## 7. Optimization Experiment

The following changes were evaluated together:

- Increasing the database connection pool size
- Combining submission tracking and outbox insertion
  using a SQL common table expression

The experiment increased p95 latency by approximately
36.56%.

Because both changes were evaluated together, their
individual performance impact was not isolated.

The experimental tracked source changes were reverted.

## 8. Duplicate Submission Testing

A concurrent duplicate-submission test script was created.

An earlier duplicate test attempt returned HTTP 401
because the access tokens had expired.

That attempt does not establish duplicate rejection behavior.

Final concurrent duplicate-test results must be supported
by the corresponding saved test output.

## 9. Consumer Recovery

A consumer recovery test script was created to evaluate
response processing after a consumer restart.

Final recovery results must be supported by the
corresponding saved test output.

## 10. Limitations

- The p95 latency target of 500 ms was not achieved.
- Tests were performed in a local Docker environment.
- Results do not establish production capacity.
- HTTP 202 measures durable submission acceptance,
  not complete asynchronous processing latency.
- Sustained traffic and end-to-end processing latency
  require further evaluation.

## 11. Conclusion

The platform successfully accepted 250 concurrent
submissions in both benchmark runs.

Database verification confirmed 250 unique persisted
responses and zero duplicates for the second benchmark.

The concurrency and data integrity objectives were met.

The submission latency objective was not met and remains
an area for future optimization.
