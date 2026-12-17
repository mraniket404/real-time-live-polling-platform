# Analytics Performance Report

## 1. Project Information

- Project: Real-Time Live Polling & Feedback Platform
- Developer: Aniket Gosavi
- Organization: Tekdi Technologies
- Component: Response Service
- Benchmark Date: 13 December 2026
- Database: PostgreSQL 17

## 2. Objective

The objective was to improve analytics query performance
without changing existing API contracts, calculation
semantics, database integrity, or production database
configuration.

The optimization focused on identifying expensive SQL
operations before introducing additional infrastructure.

## 3. Benchmark Environment

The benchmark was performed using an isolated PostgreSQL
test database.

| Parameter | Value |
|---|---:|
| Participants | 2,000 |
| Total polls | 50 |
| Quiz polls | 10 |
| Rating polls | 40 |
| Responses | 100,000 |
| Response options | 20,000 |
| Measured SQL executions | 240 |

The benchmark used synthetic data generated inside a
database transaction.

The transaction was rolled back after benchmark execution
to avoid retaining synthetic benchmark data.

## 4. Benchmark Methodology

The following methodology was used:

1. Identify expensive analytics queries.
2. Capture the original SQL implementation.
3. Generate a representative synthetic dataset.
4. Execute the original queries.
5. Inspect execution plans using EXPLAIN ANALYZE.
6. Analyze buffer and temporary storage usage.
7. Implement targeted SQL optimizations.
8. Execute optimized queries against the same dataset.
9. Compare average and P95 execution latency.
10. Review result consistency and performance trade-offs.

These measurements represent SQL execution performance,
not complete HTTP request or Kafka processing latency.

## 5. Identified Bottlenecks

The original implementation showed the following issues:

- Large intermediate participant eligibility joins.
- Repeated eligibility calculations.
- Expensive distinct-participant aggregation.
- External sorting and temporary storage usage.
- Inaccurate query cardinality estimates.
- Unnecessary processing before pagination.

## 6. Implemented Optimizations

### 6.1 Native Enum Comparisons

PostgreSQL enum values were compared directly where
applicable instead of unnecessary text conversions.

This simplified filtering operations.

### 6.2 Participant Eligibility Reuse

Repeated participant eligibility calculations were
restructured to reuse common eligibility cutoffs.

This reduced redundant intermediate calculations.

### 6.3 Participant-Level Aggregation

Response statistics were aggregated at participant
level where appropriate.

This reduced the amount of intermediate data required
for session-level analytics.

### 6.4 Pagination-Aware Calculations

Poll analytics calculations were restructured to reuse
eligibility information for the requested page.

This reduced unnecessary processing for paginated
analytics responses.

## 7. Average Query Execution Results

| Query | Original (ms) | Optimized (ms) | Reduction |
|---|---:|---:|---:|
| Session Analytics Summary | 424.036 | 310.007 | 26.89% |
| Filtered Rating Analytics | 244.340 | 139.044 | 43.09% |
| Filtered Quiz Analytics | 58.606 | 49.608 | 15.35% |
| Session Poll Analytics | 37.204 | 30.173 | 18.90% |
| Session Poll Analytics Page 2 | 39.449 | 32.145 | 18.52% |
| Session Top Scorers | 38.004 | 39.406 | -3.69% |

Negative reduction indicates increased execution latency.

## 8. P95 Query Execution Results

| Query | Original (ms) | Optimized (ms) | Reduction |
|---|---:|---:|---:|
| Session Analytics Summary | 632.168 | 471.720 | 25.38% |
| Filtered Rating Analytics | 334.414 | 165.705 | 50.45% |
| Filtered Quiz Analytics | 71.022 | 56.638 | 20.25% |
| Session Poll Analytics | 42.874 | 32.739 | 23.64% |
| Session Poll Analytics Page 2 | 49.969 | 40.225 | 19.50% |
| Session Top Scorers | 45.688 | 49.035 | -7.33% |

P95 represents the execution latency at or below which
95 percent of measured executions completed.

## 9. Temporary Storage Improvements

| Query | Original Temp Blocks | Optimized Temp Blocks |
|---|---:|---:|
| Session Analytics Summary | 1815 | 0 |
| Filtered Rating Analytics | 1453 | 0 |

The optimized queries eliminated temporary block writes
in these measured scenarios.

## 10. Memory Configuration Experiment

Transaction-local PostgreSQL work_mem configurations
of 4 MB and 16 MB were evaluated.

Increasing work_mem improved some expensive sorting
and aggregation operations.

However, the improvement was not consistent across
all measured query scenarios.

Increasing memory globally could also increase total
memory consumption during concurrent query execution.

Therefore, production work_mem configuration was not
changed.

## 11. Optimization Summary

- Five out of six measured query scenarios improved.
- Maximum average latency reduction: 43.09%.
- Maximum P95 latency reduction: 50.45%.
- Temporary storage usage was reduced in two scenarios.
- No additional database indexes were introduced.
- No production memory configuration was changed.
- No additional caching infrastructure was introduced.

## 12. Performance Regression

The Session Top Scorers query showed:

- Average latency increase of approximately 3.69%.
- P95 latency increase of approximately 7.33%.

This regression is documented rather than excluded
from the benchmark results.

Further optimization requires additional workload
analysis and controlled measurements.

## 13. Why Redis Was Not Introduced

Redis was considered as a potential analytics caching
solution.

However, introducing caching would require additional
decisions regarding:

- Cache invalidation.
- Data consistency.
- Cache expiration.
- Additional infrastructure.
- Failure recovery.
- Synchronization with asynchronous Kafka processing.

The measured SQL improvements demonstrated that
meaningful optimization was possible without adding
another infrastructure dependency.

Redis remains a potential future improvement when
supported by workload evidence.

## 14. Why Additional Indexes Were Not Introduced

Additional indexes may improve selected read operations
but can also introduce:

- Additional storage requirements.
- Increased insertion overhead.
- Increased update overhead.
- Index maintenance costs.

The optimization focused on improving query structure
while retaining existing indexes.

## 15. Correctness and Verification

The optimization was designed to preserve:

- Participant eligibility rules.
- Poll participation calculations.
- Session participation calculations.
- Quiz score calculations.
- Response time calculations.
- Poll filtering.
- Pagination.
- Existing API response contracts.

Historical analytics verification included:

| Test Category | Passed |
|---|---:|
| Poll Results Integration | 13 |
| Participant Results Access | 15 |
| Leaderboard Integration | 30 |
| Real-Time Leaderboard | 10 |
| Poll Analytics Integration | 30 |
| Session Analytics Integration | 40 |
| Analytics Snapshot Consistency | 12 |
| Total | 150 |

These are historical individual test executions.

They do not represent a complete post-optimization
regression test of the final application.

## 16. Benchmark Reproduction

The benchmark implementation includes the following
scripts and baseline files:

- scripts/benchmark-analytics-queries.cjs
- scripts/benchmark-large-analytics.cjs
- scripts/benchmark-sql-optimization.cjs
- load-tests/baselines/session-analytics.baseline.ts

Before running benchmarks:

1. Configure an isolated test database.
2. Apply required database migrations.
3. Build the Response Service.
4. Verify benchmark script availability.
5. Verify the output directory is writable.

Run the optimization comparison:

    node scripts/benchmark-sql-optimization.cjs

Expected result location:

    load-tests/results/sql-optimization-comparison.json

Never execute synthetic benchmark workloads against
production databases.

## 17. Known Limitations

- Benchmark data is synthetic.
- SQL latency does not represent complete API latency.
- Production workloads may have different distributions.
- Multi-instance performance has not been evaluated.
- Top Scorers query performance showed a regression.
- Full post-optimization regression testing is pending.
- Redis and pre-aggregated analytics are not implemented.

## 18. Future Improvements

Potential improvements include:

- Production-like workload benchmarking.
- Controlled concurrent analytics API testing.
- Further Top Scorers query analysis.
- Evidence-based index optimization.
- Incremental analytics aggregation.
- Cache introduction when justified by measurements.

## 19. Conclusion

The SQL optimization experiment improved five of six
measured analytics query scenarios.

The largest observed average latency reduction was
43.09 percent, while the largest observed P95 latency
reduction was 50.45 percent.

These improvements were achieved without introducing
additional indexes, Redis, or global database memory
configuration changes.

The remaining regression and benchmark limitations
are explicitly documented.

The results demonstrate an evidence-based approach
to database performance optimization.

---

Prepared by Aniket Gosavi

Full-Stack Engineer Intern

Tekdi Technologies
