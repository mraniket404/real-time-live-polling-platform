# Software Requirements Specification (SRS)

## Real-Time Live Polling & Feedback Platform

- **Project:** Full-Stack Engineer Internship — Part 1
- **Author:** Aniket Gosavi
- **Date:** 2026-12-07
- **Version:** 0.1.0
- **Status:** Draft — Pending Review

## 1. Introduction

The Real-Time Live Polling & Feedback Platform is an event-driven full-stack application that enables hosts to conduct live polls, quizzes, and feedback sessions.

Participants can join sessions, submit responses concurrently, and receive real-time results. The platform uses asynchronous response processing to improve scalability, reliability, and responsiveness.

## 2. Project Objectives

- Enable interactive live polling and feedback sessions.
- Support concurrent participant submissions.
- Process responses asynchronously using Apache Kafka.
- Prevent duplicate responses.
- Maintain database consistency.
- Provide real-time results and analytics.
- Implement secure role-based access.
- Measure and evaluate system performance.

## 3. User Roles

### 3.1 Admin

- Secure administrative access.
- Role-based authorization.
- Detailed administrative permissions are pending clarification.

### 3.2 Host

- Create and manage sessions.
- Create and configure polls and quizzes.
- Open and close polls.
- View real-time results.
- Access analytics and leaderboards.
- Export analytics data.

### 3.3 Participant

- Register and log in.
- Join sessions using a join code.
- View active polls.
- Submit responses.
- View real-time results and quiz leaderboards.

## 4. Functional Requirements

### FR-01: Authentication and Authorization

- User registration and login.
- JWT-based authentication.
- Support Admin, Host, and Participant roles.
- Backend authorization guards.
- Protected frontend routes.

### FR-02: Session Management

- Create, read, update, and delete sessions.
- Configure session title and schedule.
- Generate a session join code.
- Support session search, filtering, and pagination.

Session statuses:

- draft
- live
- ended

### FR-03: Poll and Quiz Management

Support the following poll types:

- single-choice
- multi-choice
- rating
- short text

Additional requirements:

- Configure poll questions and options.
- Configure correct answers and points for quizzes.
- Allow hosts to open and close polls.
- Validate poll configurations.

### FR-04: Participant Interaction

- Join sessions using a join code.
- Retrieve the current session state for late participants.
- Submit responses only to open polls.
- Prevent multiple responses from the same participant for the same poll, including concurrent submissions.
- Display clear rejection and closed-poll messages.

### FR-05: Event-Driven Response Processing

- Validate incoming responses through the submission API.
- Publish validated response events to Apache Kafka.
- Do not directly persist poll results through the submission API.
- Process events using an independent consumer.
- Persist responses and update results through the consumer.
- Implement idempotent event processing.
- Implement retries and dead-letter queue handling.
- Document Kafka topics, partition keys, and consumer groups.

### FR-06: Real-Time Communication

- Deliver live results to hosts and participants.
- Use WebSocket or Server-Sent Events.
- Display connection status.
- Support reconnection and state recovery.
- Avoid client-side polling loops.

### FR-07: Analytics and Leaderboard

- Provide poll-level and session-level analytics.
- Calculate participation rates.
- Display option distributions.
- Calculate response-time metrics.
- Display quiz leaderboards and top scorers.
- Support analytics filters.
- Display charts.
- Support CSV exports.

### FR-08: Frontend Application

Required screens:

- Login and registration
- Host dashboard
- Session builder
- Live host dashboard
- Participant interface
- Results
- Analytics

Frontend requirements:

- Responsive design.
- Loading states.
- Empty states.
- Error states.
- Real-time updates.
- Optimistic updates where appropriate.
- Reusable components.
- Typed API integration.
- Accessible user interface.

## 5. Non-Functional Requirements

### NFR-01: Performance

- Conduct load testing with at least 200 concurrent participants.
- Measure throughput.
- Measure error rate.
- Measure p95 response latency.
- Identify and document performance bottlenecks.

### NFR-02: Reliability

- Handle duplicate Kafka messages.
- Handle concurrent response submissions.
- Support consumer failure and recovery.
- Document behaviour during Kafka unavailability.
- Maintain consistent response processing.

### NFR-03: Security

- JWT authentication.
- Role-based authorization.
- Request and input validation.
- Response submission rate limiting.
- Secure environment variable management.
- Prevent sensitive information from appearing in application logs.

### NFR-04: Maintainability

- Modular backend architecture.
- Separation of controllers, services, DTOs, and entities.
- No business logic inside controllers.
- Consistent naming conventions.
- Reusable frontend components.
- Clear technical documentation.

### NFR-05: Database Integrity

- Normalized PostgreSQL schema.
- Appropriate relationships and constraints.
- Database indexes.
- Database migrations.
- Transaction management where required.
- Explain aggregation queries.
- Justify caching and pre-aggregation decisions.

### NFR-06: API Quality

- RESTful API design.
- Appropriate HTTP methods and status codes.
- DTO validation.
- Global exception handling.
- Authorization guards.
- Pagination where required.
- Swagger/OpenAPI documentation.

### NFR-07: Testability

- Unit tests.
- API tests.
- At least one end-to-end test.
- Duplicate-message tests.
- Concurrent-submission tests.
- Performance and load tests.

### NFR-08: Deployment

- At least three independently runnable backend services.
- Docker Compose-based application setup.
- Environment configuration examples.
- Database migrations and seed data.
- Reproducible setup instructions.

## 6. Technology Stack

| Component | Technology |
|---|---|
| Frontend | React, TypeScript |
| Backend | NestJS, TypeScript |
| Database | PostgreSQL |
| Event Messaging | Apache Kafka |
| Real-Time Communication | WebSocket or SSE |
| Optional Caching | Redis |
| Containerization | Docker |
| Container Management | Docker Compose |
| API Documentation | Swagger / OpenAPI |
| Load Testing | k6 or Artillery |
| Version Control | Git and GitHub |

Additional libraries must be justified during technical design.

## 7. Required Database Entities

The following database entities are required:

- users
- sessions
- polls
- options
- responses

Additional entities, columns, relationships, constraints, and indexes will be defined during database design.

## 8. Required Backend Services

### Auth/User Service

Responsible for authentication, user management, and role-based access.

### Session/Poll Service

Responsible for session management, poll management, participant interaction, response validation, and event publishing.

### Response/Analytics Service

Responsible for Kafka event consumption, response persistence, result aggregation, analytics, and leaderboard processing.

Each service must be independently runnable.

Service responsibilities are proposed and will be finalized during architecture design.

## 9. Required Deliverables

- Working full-stack application.
- Docker Compose configuration.
- GitHub repository with meaningful commits and pull requests.
- README.md with setup instructions.
- Solution Architecture and Technical Design document.
- AI Tools Utilization and Justification Report.
- AI_LOG.md.
- Testing and Performance Report.
- Swagger/OpenAPI documentation or Postman collection.
- Database migrations.
- Seed scripts.
- Load testing scripts.
- Technical walkthrough and live demonstration.

## 10. Development Standards

- Follow clean code principles.
- Maintain consistent naming conventions.
- Use feature-specific Git branches.
- Create meaningful Git commits.
- Maintain pull request history.
- Document significant technical decisions.
- Record significant AI assistance.
- Validate AI-generated outputs.
- Report actual test results without fabricated metrics.
- Do not commit credentials or secrets.

## 11. Scope and Limitations

This document covers Part 1 of the internship assignment.

Part 2, API Optimization of Production Apps, will be handled separately after Part 1 acceptance and production repository access.

## 12. Open Questions

- What are the exact administrative permissions?
- Can participants join without registration?
- Can hosts modify polls after opening them?
- How should accepted response events be handled when a poll closes before consumption?
- Are there specific performance acceptance thresholds beyond the required measurements?

These questions will be resolved through mentor clarification or documented design decisions.

## 13. Revision History

| Version | Date | Description |
|---|---|---|
| 0.1.0 | 2026-12-07 | Initial requirements specification based on the internship project brief |
