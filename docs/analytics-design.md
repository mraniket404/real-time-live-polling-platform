# Analytics and Leaderboard — Technical Design

## 1. Overview

The analytics module provides real-time poll results, quiz leaderboards, poll-level analytics, and session-level analytics for the Real-Time Live Polling & Feedback Platform.

Analytics are calculated from persisted PostgreSQL responses processed asynchronously through Kafka.

## 2. API Endpoints

| Method | Endpoint | Authorized Roles |
|---|---|---|
| GET | /api/v1/polls/:pollId/results | Host, Participant |
| GET | /api/v1/sessions/:sessionId/leaderboard | Host, Participant |
| GET | /api/v1/polls/:pollId/analytics | Host |
| GET | /api/v1/sessions/:sessionId/analytics | Host |

All endpoints require valid JWT authentication and resource-level authorization.

## 3. Architecture

The Response Service is responsible for response persistence, quiz scoring, analytics aggregation, and real-time notifications.

The Session Service owns session and poll management. The Auth Service manages user identities and authentication.

Analytics queries use restricted cross-schema read permissions without granting unrestricted access to authentication or session data.

## 4. Poll Results

Supported poll types:

- Single Choice
- Multiple Choice
- Rating
- Short Text

Choice polls provide option-level vote counts and percentages.

Rating polls provide rating distributions and weighted averages.

Short-text results expose aggregate participation information without exposing raw participant answers.

Only successfully persisted responses contribute to analytics.

## 5. Leaderboard

The leaderboard provides:

- Participant ranking
- Total quiz score
- Attempted questions
- Correct answers
- Average response time
- Pagination

DENSE_RANK is used to assign equal ranks to participants with equal total scores.

Hosts can view open and closed quiz scores. Participants can view closed quiz scores only.

## 6. Poll Analytics

Poll-level analytics provide:

- Total responses
- Eligible participants
- Participation rate
- Unanswered participants
- Option and rating distributions
- Minimum, maximum, and average response times
- Quiz accuracy and score statistics
- Short-text answer length statistics

Access is restricted to the poll-owning host.

## 7. Session Analytics

Session-level analytics provide:

- Active and inactive participants
- Overall participation rate
- Poll type and status distributions
- Response time statistics
- Quiz performance
- Top scorers
- Paginated poll-wise analytics

Supported filters include poll type, poll status, opening date range, pagination, and top scorer limit.

Participation is calculated using eligible response opportunities rather than assuming every participant was eligible for every poll.

## 8. Data Consistency

Analytics queries use REPEATABLE READ transactions to provide consistent snapshots across related aggregation queries.

Participant eligibility considers poll closing timestamps and participant joining timestamps.

Draft polls do not contribute eligible response opportunities.

Kafka event processing and database uniqueness constraints prevent duplicate responses from inflating analytics.

## 9. Real-Time Updates

Socket.IO provides authenticated real-time notifications.

Relevant events include:

- results:updated
- leaderboard:updated
- poll:opened
- poll:closed
- submission:processed
- submission:failed
- session:ended

Clients retrieve authorized analytics snapshots after relevant notifications and reconnection.

Sensitive quiz results are not included directly in public notification payloads.

## 10. SQL Performance Optimization

PostgreSQL execution plans were analyzed using EXPLAIN ANALYZE and BUFFERS.

Implemented optimizations include:

- Native PostgreSQL enum comparisons
- Reusable participant eligibility calculations
- Participant-level response aggregation
- Paginated eligibility calculations

The benchmark used 2,000 participants, 50 polls, 100,000 responses, and 240 measured executions.

| Query | Original Average (ms) | Optimized Average (ms) | Latency Reduction |
|---|---:|---:|---:|
| Session Summary | 424.036 | 310.007 | 26.891% |
| Filtered Rating | 244.340 | 139.044 | 43.094% |
| Filtered Quiz | 58.606 | 49.608 | 15.353% |
| Poll Analytics | 37.204 | 30.173 | 18.899% |
| Poll Analytics Page 2 | 39.449 | 32.145 | 18.515% |
| Top Scorers | 38.004 | 39.406 | -3.689% |

Temporary block writes were eliminated in the session summary and filtered rating benchmark scenarios.

The maximum observed P95 latency reduction was 50.449%.

No new database indexes or production memory configuration changes were introduced.

The Top Scorers query showed a small performance regression that remains a known trade-off.

## 11. Testing Evidence

Previously verified integration and consistency checks:

| Test Suite | Passed |
|---|---:|
| Poll Results Integration | 13 |
| Participant Results Access | 15 |
| Leaderboard Integration | 30 |
| Real-Time Leaderboard | 10 |
| Poll Analytics Integration | 30 |
| Session Analytics Integration | 40 |
| Analytics Snapshot Consistency | 12 |
| Total | 150 |

These results represent previously executed test suites. Final regression results must be recorded separately when available.

## 12. Security

- RS256 JWT verification
- Role-based authorization
- Session ownership validation
- Participant membership validation
- Parameterized SQL queries
- Restricted database column permissions
- Protection against premature quiz result disclosure
- No exposure of password hashes or raw short-text responses through analytics

## 13. API Documentation

Swagger documentation is available at:

http://localhost:3003/docs

OpenAPI JSON is available at:

http://localhost:3003/docs-json

## 14. Design Decisions and Limitations

Redis caching and pre-aggregated analytics are deferred until workload measurements justify their complexity.

The SQL benchmark represents a synthetic, dense, single-session workload. It does not establish concurrent HTTP throughput or Kafka processing capacity.

Additional standalone sparse-response benchmarking was deferred due to delivery priorities. Critical correctness scenarios remain part of final regression verification.

CSV export and frontend analytics visualization are planned for subsequent implementation.

## 15. Future Improvements

- CSV export
- Frontend analytics visualization
- Concurrent API performance measurements
- Cache invalidation strategy if caching becomes necessary
- Further query optimization based on production workload evidence

## 16. Analytics Data Flow

```mermaid
flowchart TD
    A[Participant] --> B[Session Service]
    B --> C[Kafka]
    C --> D[Response Consumer]
    D --> E[(PostgreSQL)]
    E --> F[Analytics Service]
    F --> G[REST Analytics APIs]
    G --> H[React Frontend]
    D --> I[WebSocket Gateway]
    I --> H
    J[Auth Service] --> B
    J --> F
```