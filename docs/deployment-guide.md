# Docker Deployment Guide

## 1. Prerequisites

- Docker Desktop or Docker Engine
- Docker Compose
- Git
- Node.js and npm for local development

## 2. Architecture

The Docker Compose environment contains six
long-running services.

| Service | Local Port |
|---|---:|
| Frontend | 8080 |
| Auth Service | 3001 |
| Session Service | 3002 |
| Response Service | 3003 |
| PostgreSQL | 5432 |
| Kafka | 9092 |

Initialization services manage database migrations
and Kafka topic creation.

## 3. Configuration

Configure the root environment file and individual
backend service environment files using their
environment templates.

Configure database credentials, JWT settings,
Kafka brokers and allowed origins.

Generate the RSA signing keys before starting
the authentication service.

Never commit passwords, private keys or access tokens.

## 4. Build and Start

Run from the project root:

    docker compose up -d --build

## 5. Verify Services

    docker compose ps

Inspect service logs when troubleshooting:

    docker compose logs --tail=100

## 6. Application Access

Frontend:

    http://localhost:8080

API documentation:

    http://localhost:3001/docs
    http://localhost:3002/docs
    http://localhost:3003/docs

## 7. Database Management

Database migrations are executed through dedicated
initialization services.

PostgreSQL data is stored in a persistent Docker volume.

Development seed data can be generated using the
project seed scripts after configuring the required
environment variables.

## 8. Kafka Management

Kafka topics are created during initialization.

Kafka data is stored in a persistent Docker volume.

The local environment uses a single Kafka broker.

## 9. Frontend Deployment

The frontend uses a multi-stage Docker build.

Node.js builds the React application.
Nginx serves the compiled static assets.

API requests are proxied to the appropriate
backend microservices.

WebSocket requests are forwarded to the
response service.

## 10. Stop Application

    docker compose down

Avoid removing persistent volumes unless intentional
data deletion is required.

## 11. Deployment Limitations

This configuration is intended for local development
and demonstration.

Production deployment requires additional infrastructure,
HTTPS, secure secret management, monitoring, backups,
resource planning and availability considerations.
