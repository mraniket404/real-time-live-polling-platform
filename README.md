# Real-Time Live Polling & Feedback Platform

An event-driven full-stack application designed to support
real-time polling, quizzes, participant feedback, and analytics
during live sessions.

## Project Overview

This project is being developed as an individual full-stack
engineering internship assignment.

The platform aims to allow hosts to create live sessions,
manage polls and quizzes, collect concurrent participant
responses, and display real-time results.

## Project Scope

### Part 1: Real-Time Live Polling & Feedback Platform

- User authentication and role-based authorization
- Live session and poll management
- Participant response submission
- Event-driven response processing using Kafka
- Real-time results using WebSockets
- Quiz leaderboard and analytics
- Concurrent submission handling
- Performance and reliability testing

### Part 2: API Optimization of Production Apps

- API request auditing
- Identification of redundant and duplicate requests
- API performance optimization
- Before-and-after performance comparison
- Regression testing

Part 2 will begin after Part 1 review and access to the
assigned production application.

## Technology Stack

| Technology | Purpose |
| --- | --- |
| NestJS | Backend framework |
| TypeScript | Type-safe development |
| PostgreSQL | Relational database (planned) |
| TypeORM | Database access and migrations (planned) |
| Apache Kafka | Event-driven communication (planned) |
| Socket.IO | Real-time communication (planned) |
| React | Frontend development (planned) |
| Docker Compose | Container orchestration (planned) |
| Swagger | API documentation |
| Jest | Unit and integration testing |
| Supertest | HTTP endpoint testing |
| k6 | Performance testing (planned) |
| Git and GitHub | Version control |

## System Architecture

The project follows a service-oriented, event-driven
architecture with three independently runnable backend
services.

| Service | Port | Responsibility |
| --- | --- | --- |
| Auth Service | 3001 | Authentication and user management |
| Session Service | 3002 | Session, poll and participant management |
| Response Service | 3003 | Response processing and analytics |

The backend services are initialized. Business functionality,
database integration, and event processing are pending.

## Repository Structure

```text
real-time-live-polling-platform/
├── services/
│   ├── auth-service/
│   ├── session-service/
│   └── response-service/
├── docs/
│   ├── requirements.md
│   ├── user-stories.md
│   ├── architecture.md
│   ├── ai-utilization-report.md
│   └── testing-performance-report.md
├── .gitignore
├── AI_LOG.md
└── README.md
```

## Prerequisites

The following environment is used for development:

- Node.js v24.15.0
- npm v11.12.1
- Git
- Docker Desktop
- Docker Compose

## Getting Started

### Clone the Repository

```bash
git clone https://github.com/mraniket404/real-time-live-polling-platform.git
cd real-time-live-polling-platform
```

### Install Dependencies

Run the following command inside each backend service:

```bash
npm ci
```

### Configure Environment Variables

Create a local `.env` file using the `.env.example`
provided inside each service.

For Windows PowerShell:

```powershell
Copy-Item .env.example .env
```

The current environment configuration contains the service
port and application environment.

Actual `.env` files must not be committed to Git.

### Start Backend Services

Open three separate terminals.

Auth Service:

```bash
cd services/auth-service
npm run start:dev
```

Session Service:

```bash
cd services/session-service
npm run start:dev
```

Response Service:

```bash
cd services/response-service
npm run start:dev
```

## API Documentation

Swagger documentation is available at:

| Service | Swagger URL |
| --- | --- |
| Auth Service | http://localhost:3001/docs |
| Session Service | http://localhost:3002/docs |
| Response Service | http://localhost:3003/docs |

All versioned application APIs use the `/api/v1` prefix.

## Health Check Endpoints

Each backend service provides:

- `GET /health/live`
- `GET /health/ready`

The current readiness checks are placeholders.
Database and Kafka dependency checks will be added
during infrastructure integration.

## Backend Foundation Features

- Independent NestJS applications
- Environment-based configuration
- Global API version prefix
- Global DTO validation configuration
- Structured API exception handling
- Swagger documentation
- Liveness and readiness endpoints
- Unit and end-to-end tests

## Testing

Run the following commands inside each service:

```bash
npm run test
npm run test:e2e
npm run build
npm run lint
npm audit --omit=dev
```

### Current Automated Test Results

| Service | Unit Tests | E2E Tests | Total Passed |
| --- | --- | --- | --- |
| Auth Service | 5 | 4 | 9 |
| Session Service | 5 | 4 | 9 |
| Response Service | 5 | 4 | 9 |
| Total | 15 | 12 | 27 |

All 27 foundation tests passed during the latest
recorded automated test runs.

These tests cover basic controller behavior, standalone
validation, health endpoints, API routing, and structured
API error responses.

Business logic, concurrency, Kafka reliability, and load
testing have not yet been implemented.

## Security Practices

- Environment files excluded from version control
- Private key files excluded from version control
- Unknown DTO properties rejected
- Internal server error details hidden from clients
- Production dependency vulnerability auditing

Authentication, authorization, and rate limiting will be
implemented in subsequent development phases.

## Documentation

- [Requirements](docs/requirements.md)
- [User Stories](docs/user-stories.md)
- [System Architecture](docs/architecture.md)
- [Testing and Performance Report](docs/testing-performance-report.md)
- [AI Utilization Report](docs/ai-utilization-report.md)
- [AI Usage Log](AI_LOG.md)

## Development Status

- [x] Development environment setup
- [x] Git repository initialization
- [x] Requirements analysis
- [x] User stories and acceptance criteria
- [x] Proposed system architecture
- [x] Backend service initialization
- [x] Environment configuration
- [x] Global validation configuration
- [x] Global exception handling
- [x] Swagger documentation
- [x] Basic health endpoints
- [x] Foundation automated tests
- [ ] PostgreSQL integration
- [ ] Database migrations and seed data
- [ ] Authentication and authorization
- [ ] Session and poll management
- [ ] Kafka integration
- [ ] Response processing
- [ ] Idempotency and concurrency handling
- [ ] Real-time communication
- [ ] React frontend
- [ ] Analytics and leaderboard
- [ ] Docker Compose integration
- [ ] Performance and reliability testing
- [ ] Production API optimization

## Current Limitations

- PostgreSQL and Kafka are not yet integrated.
- Readiness endpoints do not check external dependencies.
- Validation tests currently verify standalone pipe behavior.
- Unmatched routes outside the API prefix return the
  default Express error response.
- Jest currently requires the experimental VM modules flag.
- Performance and concurrency testing are pending.

## AI Utilization

AI assistance is documented in AI_LOG.md and the
AI Utilization Report.

Generated suggestions and code must be reviewed,
understood, and validated before acceptance.

## Author

Aniket Gosavi

Full-Stack Engineering Intern