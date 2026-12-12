# Real-Time WebSocket Design

**Project:** Real-Time Live Polling & Feedback Platform
**Component:** Response Service
**Implementation Phase:** Day 8
**Date:** 12 December 2026
**Status:** Implemented and regression tested

---

## 1. Introduction

The realtime communication layer enables hosts and participants
to receive session updates, poll notifications, response processing
status, and result update notifications without continuously
polling REST APIs.

The implementation integrates Socket.IO with the existing
Kafka-based event-driven architecture.

## 2. Objectives

- Deliver realtime session and poll notifications.
- Authenticate WebSocket connections using RS256 JWT.
- Enforce session ownership and participant membership.
- Deliver private submission notifications securely.
- Disconnect clients when their access tokens expire.
- Recover session state after network disconnection.
- Maintain separation between response persistence and
  realtime notification delivery.

## 3. Technology Stack

| Technology | Purpose |
|---|---|
| NestJS WebSockets | WebSocket gateway |
| Socket.IO | Realtime communication and room management |
| NestJS JWT | JWT verification |
| PostgreSQL | Session ownership and membership validation |
| Apache Kafka | Asynchronous event communication |
| KafkaJS | Kafka consumer integration |
| Zod | Kafka event validation |
| Class Validator | WebSocket request validation |

Socket.IO was selected because it provides room-based
communication, acknowledgements, connection management,
and client reconnection support.

## 4. System Architecture

```mermaid
flowchart TD
    H[Host Client] --> S[Session Service]
    P[Participant Client] --> S
    S --> O[Transactional Outbox]
    O --> K[Apache Kafka]
    K --> C[Response Service Consumers]
    C --> D[(PostgreSQL)]
    C --> B[Realtime Broadcast Service]
    B --> G[WebSocket Gateway]
    G --> H
    G --> P
```

### Architecture Responsibilities

1. The Session Service validates incoming requests.
2. Events are stored in the transactional outbox.
3. The outbox publisher publishes events to Kafka.
4. Response Service consumers process Kafka events.
5. Response events are persisted in PostgreSQL.
6. The Realtime Broadcast Service emits notifications.
7. Authorized clients receive relevant notifications.

The database remains the source of truth for persistent data.

## 5. Project Structure

```text
services/response-service/src/
├── config/
│   └── websocket.config.ts
├── realtime/
│   ├── adapters/
│   │   └── secure-io.adapter.ts
│   ├── constants/
│   │   ├── realtime-events.constants.ts
│   │   └── realtime-rooms.constants.ts
│   ├── dto/
│   │   └── join-session.dto.ts
│   ├── interfaces/
│   │   └── authenticated-socket.interface.ts
│   ├── services/
│   │   ├── socket-auth.service.ts
│   │   ├── room-authorization.service.ts
│   │   └── realtime-broadcast.service.ts
│   ├── realtime.gateway.ts
│   └── realtime.module.ts
└── kafka/
    ├── kafka.module.ts
    ├── lifecycle-consumer.service.ts
    └── response-consumer.service.ts
```

## 6. Component Responsibilities

### 6.1 Realtime Gateway

The Realtime Gateway manages WebSocket connections.

Responsibilities:

- Authenticate incoming connections.
- Handle session room joining.
- Handle session room leaving.
- Validate incoming request payloads.
- Manage JWT expiration timers.
- Clear expiration timers on disconnection.

### 6.2 Socket Authentication Service

The Socket Authentication Service verifies access tokens.

Responsibilities:

- Extract JWT from handshake authentication.
- Verify the RS256 signature.
- Validate token issuer and audience.
- Validate token expiration.
- Validate user identity and role claims.

### 6.3 Room Authorization Service

The Room Authorization Service controls access to
session-specific rooms.

Responsibilities:

- Verify session existence.
- Verify host ownership.
- Verify participant membership.
- Restrict participant access to live sessions.
- Reject unauthorized room access.

### 6.4 Realtime Broadcast Service

The Realtime Broadcast Service delivers notifications
to the appropriate Socket.IO rooms.

Responsibilities:

- Broadcast session lifecycle events.
- Broadcast poll lifecycle events.
- Notify clients about result changes.
- Notify clients about leaderboard changes.
- Deliver private submission processing notifications.

### 6.5 Secure Socket.IO Adapter

The adapter configures WebSocket connection security.

Responsibilities:

- Restrict transport to WebSocket.
- Enforce allowed origins.
- Configure heartbeat intervals.
- Limit incoming message size.
- Disable per-message compression.

## 7. Authentication Design

The Auth Service issues RS256 JWT access tokens.

The Response Service verifies access tokens using the
Auth Service public key.

The private signing key is not required by the Response Service.

### JWT Claims

| Claim | Description |
|---|---|
| sub | User identifier |
| role | User role |
| iss | Token issuer |
| aud | Token audience |
| iat | Token issue time |
| exp | Token expiration time |

### Connection Example

```javascript
const socket = io('http://localhost:3003', {
  transports: ['websocket'],
  auth: {
    token: accessToken,
  },
});
```

### Authentication Workflow

```mermaid
flowchart TD
    A[Client Connection Request] --> B[Extract JWT]
    B --> C[Verify Signature and Claims]
    C --> D{Valid Token?}
    D -->|No| E[Reject Connection]
    D -->|Yes| F[Store Authenticated User]
    F --> G[Join Private User Room]
    G --> H[Start Expiration Timer]
    H --> I[Connection Established]
```

Invalid, missing, expired, and tampered access tokens
are rejected.

When an authenticated token expires, the gateway emits
the auth:expired event and disconnects the socket.

## 8. Room Design

Socket.IO rooms provide targeted notification delivery.

| Room | Purpose |
|---|---|
| session:{sessionId} | Session and poll notifications |
| host:{sessionId} | Reserved host-specific notifications |
| user:{userId} | Private user notifications |

### 8.1 Session Room

Authorized hosts and participants receive session,
poll, result, and leaderboard notifications.

### 8.2 Host Room

Only the session owner can join the host room.

The room is reserved for host-specific functionality.

### 8.3 Private User Room

Authenticated sockets join their own user room.

Submission processing notifications are delivered
privately through this room.

## 9. Authorization Rules

| Role | Access |
|---|---|
| HOST | Own sessions only |
| PARTICIPANT | Joined live sessions only |
| ADMIN | Not currently permitted |

The Response Service queries the required session and
membership information from PostgreSQL.

Database permissions are restricted to the required
columns.

The ADMIN authorization policy remains subject to
requirement clarification.

## 10. Client Event Contracts

| Event | Payload | Purpose |
|---|---|---|
| session:join | sessionId | Join authorized session room |
| session:leave | sessionId | Leave session and host rooms |

### Join Request

```json
{
  "sessionId": "session-uuid"
}
```

### Successful Acknowledgement

```json
{
  "success": true,
  "sessionId": "session-uuid",
  "message": "Session room joined"
}
```

Invalid or unauthorized requests return WebSocket
exceptions.

## 11. Server Event Contracts

| Event | Destination |
|---|---|
| session:updated | Session room |
| session:ended | Session room |
| poll:opened | Session room |
| poll:closed | Session room |
| results:updated | Session room |
| leaderboard:updated | Session room |
| submission:processed | Private user room |
| submission:failed | Private user room |
| auth:expired | Individual socket |

### Poll Opened Event Example

```json
{
  "eventId": "event-uuid",
  "sessionId": "session-uuid",
  "pollId": "poll-uuid",
  "occurredAt": "2026-12-12T08:00:00.000Z"
}
```

### Submission Processed Event Example

```json
{
  "eventId": "event-uuid",
  "sessionId": "session-uuid",
  "pollId": "poll-uuid",
  "responseId": "response-uuid",
  "processedAt": "2026-12-12T08:00:01.000Z"
}
```

The results:updated and leaderboard:updated events
currently act as data-change notifications.

They do not contain complete aggregated results.

## 12. Kafka Integration

### 12.1 Session Lifecycle Events

Topic:

    session.lifecycle.v1

Consumer group:

    session-lifecycle-group

Supported events:

- session.started
- session.ended
- poll.opened
- poll.closed

The lifecycle consumer validates incoming Kafka events
and forwards them to the Realtime Broadcast Service.

### 12.2 Response Processing Events

Topic:

    poll.response.submitted.v1

Consumer group:

    response-processing-group

### Response Processing Workflow

```mermaid
sequenceDiagram
    participant P as Participant
    participant S as Session Service
    participant K as Kafka
    participant R as Response Service
    participant D as PostgreSQL
    participant W as WebSocket Gateway

    P->>S: Submit response
    S-->>P: 202 Accepted
    S->>K: Publish response through outbox
    K->>R: Consume response event
    R->>D: Persist response transaction
    D-->>R: Transaction committed
    R->>K: Publish processing status
    R->>W: Broadcast notifications
    W-->>P: submission:processed
    R->>K: Commit consumer offset
```

Successful processing generates:

- submission:processed
- results:updated
- leaderboard:updated

Permanent processing failures can generate a private
submission:failed notification.

Realtime broadcast failures do not invalidate an
already committed response transaction.

## 13. Reconnection and State Recovery

A disconnected client may miss realtime notifications.

The recovery strategy uses REST APIs to retrieve
the latest persistent session state.

```mermaid
flowchart TD
    A[Client Disconnected] --> B[Reconnect]
    B --> C[Authenticate JWT]
    C --> D[Rejoin Session Room]
    D --> E[Fetch Latest Session State]
    E --> F[Synchronize Active Polls]
    F --> G[Resume Live Notifications]
```

### Session State Endpoint

    GET /api/v1/sessions/:id/state

### Submission Status Endpoint

    GET /api/v1/submissions/:id/status

Manual reconnection, room restoration, active poll
recovery, and resumed notifications have been verified.

Automatic frontend reconnection, submission status
recovery, and snapshot reconciliation remain pending.

## 14. Room Lifecycle Management

Socket.IO removes disconnected sockets from their rooms.

The gateway clears JWT expiration timers when sockets
disconnect.

The session:leave event explicitly removes a socket
from the session room and host room.

Automatic room eviction immediately after session end
is intentionally deferred.

This allows connected clients to receive final result
notifications for responses accepted before closure.

Private user rooms remain available until disconnection.

Frontend session exit must explicitly manage room
membership and event listener cleanup.

## 15. Security Configuration

| Variable | Development Value |
|---|---|
| JWT_PUBLIC_KEY_PATH | keys/public.pem |
| JWT_ISSUER | live-polling-auth |
| JWT_AUDIENCE | live-polling-platform |
| WS_ALLOWED_ORIGINS | http://localhost:5173 |
| WS_PING_INTERVAL | 25000 |
| WS_PING_TIMEOUT | 20000 |
| WS_MAX_HTTP_BUFFER_SIZE | 100000 |

### Implemented Security Controls

- RS256 signature verification.
- Token expiration enforcement.
- Origin allowlisting.
- Session ownership validation.
- Participant membership validation.
- Incoming payload validation.
- Private notification isolation.
- Restricted database permissions.
- Environment-based configuration.

Private keys and environment secrets must not be
committed to version control.

Production deployment must use TLS-secured connections.

## 16. Failure Handling

| Failure | Handling |
|---|---|
| Missing JWT | Reject connection |
| Invalid JWT | Reject connection |
| Expired JWT | Reject or disconnect |
| Unauthorized origin | Reject connection |
| Unauthorized room access | Return exception |
| Invalid payload | Reject request |
| Network disconnection | Reconnect and recover state |
| Invalid lifecycle event | Log and skip |
| Broadcast failure | Log failure |
| Duplicate Kafka event | Database duplicate protection |

WebSocket notification delivery is best-effort.

Notifications may be missed or duplicated.

The database remains the source of truth.

Frontend event deduplication should use the combination
of event name and event identifier.

## 17. Testing and Validation

Test date: 12 December 2026

### 17.1 Regression Test Results

| Test Category | Passed | Failed |
|---|---:|---:|
| Session Service unit tests | 131 | 0 |
| Response Service unit tests | 20 | 0 |
| WebSocket authentication | 7 | 0 |
| WebSocket integration | 15 | 0 |
| JWT expiration | 4 | 0 |
| Reconnection | 6 | 0 |
| Total | 183 | 0 |

The results represent the latest successful execution
of each test category.

### 17.2 WebSocket Test Scripts

| Script | Passed |
|---|---:|
| scripts/test-websocket-auth.cjs | 7/7 |
| scripts/test-websocket-integration.cjs | 15/15 |
| scripts/test-websocket-expiry.cjs | 4/4 |
| scripts/test-websocket-reconnection.cjs | 6/6 |

### 17.3 Code Quality Results

| Check | Session Service | Response Service |
|---|---|---|
| Build | PASS | PASS |
| Lint | PASS | PASS |
| Files linted | 90 | 51 |
| Lint warnings | 0 | 0 |
| Lint errors | 0 | 0 |
| Unit test suites | 8/8 | 4/4 |
| Unit test duration | 5.404 seconds | 2.32 seconds |
| Production audit vulnerabilities | 0 | 0 |

### 17.4 Issues Encountered

#### Missing Kafka Broadcast Integration

The initial WebSocket integration test passed only
7 out of 15 scenarios.

Some required broadcast integration changes had not
been applied to the Kafka consumers.

After correcting the consumer integration, all
15 scenarios passed.

#### Authentication Rate Limiting

Repeated authentication requests triggered HTTP 429
responses during regression testing.

Integration and reconnection tests passed after
allowing the rate-limit window to reset.

Rate limiting was not disabled as part of the fix.

#### Temporary JWT Expiration Test Failures

Three JWT expiration tests temporarily failed.

A subsequent execution passed all four tests.

The exact cause remains unconfirmed.

#### Incomplete Reconnection Test Output

One reconnection test execution returned incomplete
output.

A subsequent execution passed all six scenarios
with exit code 0.

The exact cause remains unconfirmed.

#### Jest Experimental Warning

Jest reported an experimental VM Modules warning.

The warning did not prevent successful test execution.

## 18. Design Decisions

| Decision | Justification |
|---|---|
| Socket.IO | Room management and connection handling |
| WebSocket-only transport | Consistent realtime communication |
| RS256 JWT | Separate signing and verification responsibilities |
| Room-based broadcasting | Targeted notification delivery |
| Kafka integration | Asynchronous event communication |
| REST state recovery | Recovery from missed notifications |
| Restricted database access | Limit cross-service permissions |
| Deferred room eviction | Allow final result notifications |
| Best-effort broadcasting | Separate notification failures from persistence |

## 19. Current Limitations

- Realtime notifications are not durable client messages.
- Aggregated results and leaderboard APIs are pending.
- Automatic frontend reconnection is pending.
- Frontend event deduplication is pending.
- Snapshot reconciliation is pending.
- Session-end automatic room eviction is deferred.
- Dedicated room cleanup stress testing is pending.
- Dedicated realtime service unit tests are pending.
- WebSocket message rate limiting requires review.
- Token revocation is not currently implemented.
- Multi-instance broadcasting is not implemented.
- Load testing with 200 or more participants is pending.

A clean production dependency audit does not guarantee
the absence of application-level security issues.

## 20. Future Improvements

- Implement results and leaderboard APIs.
- Implement participation analytics.
- Implement frontend connection status indicators.
- Implement automatic reconnection.
- Implement event deduplication.
- Coalesce high-frequency result notifications.
- Evaluate Redis-based Socket.IO adapters when scaling.
- Add realtime-specific security tests.
- Measure throughput and latency under concurrent load.
- Review room lifecycle and token revocation policies.

## 21. References

- NestJS WebSocket Documentation:
  https://docs.nestjs.com/websockets/gateways

- Socket.IO Rooms:
  https://socket.io/docs/v4/rooms/

- Socket.IO Disconnection Handling:
  https://socket.io/docs/v4/tutorial/handling-disconnections

- KafkaJS Documentation:
  https://kafka.js.org/docs/getting-started

## 22. Conclusion

The realtime communication foundation integrates
authenticated WebSocket connections with Kafka-based
session and response processing.

The implementation supports session authorization,
private notifications, JWT expiration handling,
manual reconnection, and session state recovery.

The latest regression executions passed 183 tests
across the Session Service, Response Service, and
WebSocket test scripts.

Further analytics implementation, frontend integration,
security hardening, and load testing are required
before production readiness.