# User Stories and Acceptance Criteria

**Project:** Real-Time Live Polling & Feedback Platform  
**Author:** Aniket Gosavi  
**Version:** 0.1.0  
**Date:** 2026-12-07  
**Status:** Draft — Pending Review

## US-01: User Registration and Login

As a user, I want to register and log in so that I can securely access the platform.

### Acceptance Criteria

- Users can register with valid credentials.
- Duplicate registration is rejected.
- Invalid login credentials are rejected.
- Successful login returns a JWT.
- Protected endpoints reject invalid or missing tokens.

## US-02: Role-Based Access Control

As a system administrator, I want role-based access control so that users can access only authorized functionality.

### Acceptance Criteria

- Admin, Host, and Participant roles are supported.
- Backend guards enforce role-based permissions.
- Frontend routes are protected.
- Users cannot assign themselves unauthorized privileges.
- Unauthorized operations are rejected.

## US-03: Session Management

As a Host, I want to create and manage sessions so that I can conduct live polling events.

### Acceptance Criteria

- Hosts can create, view, update, and delete eligible sessions.
- Sessions contain a title, schedule, and unique join code.
- Session statuses include draft, live, and ended.
- Session listings support search, filtering, and pagination.
- Hosts cannot modify sessions owned by other hosts.

## US-04: Poll and Quiz Management

As a Host, I want to create polls and quizzes so that I can collect participant feedback.

### Acceptance Criteria

- single-choice polls are supported.
- multi-choice polls are supported.
- rating polls are supported.
- short text polls are supported.
- Quiz correct answers and points can be configured.
- Invalid poll configurations are rejected.
- Hosts can open and close their polls.

## US-05: Join Session

As a Participant, I want to join a session using a join code so that I can participate in live polls.

### Acceptance Criteria

- Valid join codes allow eligible participants to join.
- Invalid join codes are rejected.
- Participants receive the current session state.
- Late participants can retrieve the currently active poll.
- Repeated join requests do not create duplicate membership records.

## US-06: Submit Response

As a Participant, I want to submit a response so that my answer is recorded.

### Acceptance Criteria

- Responses are accepted only for eligible open polls.
- Response data is validated according to the poll type.
- Validated responses are published to Apache Kafka.
- The submission API does not directly persist poll results.
- Only one response per participant per poll is recorded.
- Concurrent submissions do not create duplicate responses.
- Closed-poll and rejected-response messages are clearly displayed.
- Submission rate limiting is enforced.

## US-07: Asynchronous Response Processing

As a system operator, I want reliable asynchronous response processing so that the platform maintains data consistency.

### Acceptance Criteria

- An independent Kafka consumer processes response events.
- Valid responses are persisted in PostgreSQL.
- Duplicate events do not create duplicate response records.
- Duplicate events do not inflate aggregated results or quiz scores.
- Transient failures are handled through retries.
- Events that cannot be processed are routed to a dead-letter queue.
- Consumer restart and recovery behaviour are verified.

## US-08: Real-Time Results

As a Host or Participant, I want to receive live results so that I can follow the ongoing session.

### Acceptance Criteria

- Results update through WebSocket or Server-Sent Events.
- Client-side polling loops are not used.
- Connection status is visible.
- Reconnection restores the current session state and results.
- Live updates reflect successfully processed responses.

## US-09: Quiz Leaderboard

As a user, I want to view quiz rankings so that I can understand participant performance.

### Acceptance Criteria

- Scores are calculated using configured correct answers and points.
- Duplicate responses do not inflate scores.
- Participants are ranked according to their scores.
- Leaderboard updates are delivered in real time.

## US-10: Analytics Dashboard

As a Host, I want to analyze session results so that I can understand participant engagement.

### Acceptance Criteria

- Poll-level and session-level analytics are available.
- Participation rates are calculated.
- Option distributions are displayed.
- Response-time metrics are available.
- Top scorers are displayed.
- Analytics support filters and charts.
- Analytics data can be exported as CSV.

## US-11: Responsive Frontend

As a user, I want a responsive and accessible interface so that I can use the platform across supported devices.

### Acceptance Criteria

- Required application screens are available.
- Layouts support desktop and mobile devices.
- Loading, empty, and error states are displayed.
- API integration is type-safe.
- Real-time updates do not require page refreshes.

## US-12: Application Deployment

As a developer, I want to run the complete application using Docker Compose so that the environment is reproducible.

### Acceptance Criteria

- At least three backend services are independently runnable.
- PostgreSQL and Kafka are available.
- The frontend can connect to the required backend services.
- Environment configuration is documented.
- Database migrations and seed scripts are available.
- README setup instructions are reproducible.

## US-13: Testing and Performance

As a developer, I want to verify system correctness and performance so that the application can reliably handle concurrent participation.

### Acceptance Criteria

- Unit tests are available.
- API tests are available.
- At least one end-to-end test is available.
- Duplicate Kafka message handling is tested.
- Concurrent response submissions are tested.
- Load testing covers at least 200 concurrent participants.
- Throughput, error rate, and p95 latency are recorded.
- Kafka and consumer failure behaviour is documented.
- Actual test results and known limitations are reported.

## Assumptions and Open Decisions

- Detailed Admin permissions require clarification.
- Participant registration and session eligibility rules require confirmation.
- Session deletion restrictions and poll modification rules will be finalized during technical design.
- Leaderboard tie-breaking rules require a documented decision.
- The response acceptance and poll-closing consistency policy will be finalized during architecture design.
- Performance acceptance thresholds require confirmation.

## Revision History

| Version | Date | Description |
|---|---|---|
| 0.1.0 | 2026-12-07 | Initial user stories and acceptance criteria |