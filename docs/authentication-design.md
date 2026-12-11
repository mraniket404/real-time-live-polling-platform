# Authentication and Authorization — Technical Design

**Project:** Real-Time Live Polling & Feedback Platform
**Service:** Auth Service
**Implementation Phase:** Day 4
**Status:** Implemented — Final Regression Verification Pending

---

## 1. Introduction

The Authentication Service is responsible for managing user identities, authenticating users, issuing access tokens, and providing role-based authorization mechanisms.

It operates as an independently runnable NestJS service within the distributed application architecture.

The service establishes the authentication foundation required by the Session Service, Response Service, and React frontend.

## 2. Objectives

- Provide secure user registration and login.
- Prevent duplicate user accounts.
- Protect stored passwords.
- Issue digitally signed JWT access tokens.
- Support Admin, Host, and Participant roles.
- Protect authenticated endpoints.
- Prevent unauthorized privilege escalation.
- Limit excessive authentication requests.
- Provide standardized API responses and documentation.
- Maintain automated functional and security tests.

## 3. Technology Stack and Justification

| Technology | Purpose | Justification |
|---|---|---|
| NestJS | Backend framework | Modular architecture and dependency injection |
| TypeScript | Programming language | Static typing and maintainability |
| PostgreSQL | Database | Transactions, constraints, and relational integrity |
| TypeORM | ORM | Entity mapping, repositories, and migrations |
| bcrypt | Password hashing | Adaptive password hashing with automatic salts |
| JWT | Access tokens | Stateless authentication |
| RS256 | JWT signing algorithm | Separation of signing and verification keys |
| Passport.js | Authentication middleware | Integration with NestJS strategies and guards |
| class-validator | Input validation | Declarative DTO validation |
| class-transformer | Input transformation | Normalization of incoming request data |
| Helmet | HTTP security headers | Browser-oriented security protections |
| NestJS Throttler | Rate limiting | Configurable request limits |
| Swagger/OpenAPI | API documentation | Documented frontend-backend contracts |
| Jest | Automated testing | Unit and integration testing |
| Supertest | HTTP testing | End-to-end API verification |
| Oxlint | Static analysis | Fast source code analysis |

## 4. Service Architecture

The Auth Service follows a layered architecture.

```mermaid
flowchart TD
    A[Client Application] --> B[HTTP Security Middleware]
    B --> C[Rate Limiting Guard]
    C --> D[Authentication and Authorization Guards]
    D --> E[DTO Validation]
    E --> F[Auth Controller]
    F --> G[Auth Service]
    G --> H[Users Service]
    H --> I[TypeORM Repository]
    I --> J[(PostgreSQL)]
    G --> K[bcrypt]
    G --> L[JWT Service]
    L --> M[RSA Signing Key]
```

Controllers handle HTTP requests and responses. Business logic remains within services, while repositories handle database operations.

Public registration and login endpoints do not require JWT authentication. Protected endpoints apply the appropriate authentication guards.

## 5. Module Responsibilities

### Auth Module

Responsible for:

- Registration.
- Login.
- JWT generation.
- JWT authentication strategy.
- Authentication guards.
- Role-based authorization.
- Authenticated user profile retrieval.

### Users Module

Responsible for:

- User entity management.
- User lookup by email.
- User lookup by ID.
- Explicit password hash retrieval for authentication.
- User persistence.

### Health Module

Responsible for:

- Application liveness.
- Database readiness.

### Configuration Layer

Responsible for:

- Database configuration.
- JWT configuration.
- CORS configuration.
- Rate limiting configuration.
- Environment variable validation.

### Common Layer

Responsible for:

- Global exception handling.
- Application configuration.
- Custom validation decorators.
- Standardized error response documentation.

## 6. Directory Structure

```text
services/auth-service/
├── scripts/
│   ├── generate-jwt-keys.cjs
│   └── generate-test-jwt-keys.cjs
├── src/
│   ├── auth/
│   │   ├── decorators/
│   │   ├── dto/
│   │   ├── guards/
│   │   ├── interfaces/
│   │   ├── strategies/
│   │   ├── auth.controller.ts
│   │   ├── auth.module.ts
│   │   └── auth.service.ts
│   ├── users/
│   │   ├── entities/
│   │   ├── enums/
│   │   ├── users.module.ts
│   │   └── users.service.ts
│   ├── common/
│   │   ├── dto/
│   │   ├── filters/
│   │   ├── validators/
│   │   └── configure-app.ts
│   ├── config/
│   ├── database/
│   │   ├── migrations/
│   │   ├── seeds/
│   │   └── data-source.ts
│   ├── health/
│   ├── app.module.ts
│   └── main.ts
├── test/
├── .env.example
├── package.json
└── tsconfig.json
```

Generated JWT key files and local environment files are excluded from the intended repository structure.

## 7. Database Design

The Auth Service uses the `auth` schema within PostgreSQL.

### Users Table

| Column | Data Type | Constraint |
|---|---|---|
| id | UUID | Primary key |
| name | VARCHAR(100) | Not null |
| email | VARCHAR(255) | Unique, not null |
| password_hash | VARCHAR(255) | Not null |
| role | ENUM | Not null |
| created_at | TIMESTAMPTZ | Creation timestamp |
| updated_at | TIMESTAMPTZ | Update timestamp |

Supported roles:

- ADMIN
- HOST
- PARTICIPANT

The default registration role is PARTICIPANT.

### Entity Relationship Diagram

```mermaid
erDiagram
    USERS {
        uuid id PK
        varchar name
        varchar email UK
        varchar password_hash
        enum role
        timestamptz created_at
        timestamptz updated_at
    }
```

### Database Security

The service connects using the dedicated `auth_user` database role rather than the PostgreSQL superuser.

Database schema ownership and permissions restrict unauthorized access from other services.

Password hashes are excluded from normal TypeORM entity selection using `select: false`.

Authentication queries explicitly select the password hash when required.

### Indexing Strategy

The primary key supports efficient user lookup by ID.

The unique email constraint creates an index that supports email lookup and prevents duplicate email records.

Additional indexes are not introduced without query evidence.

## 8. Registration Design

### Endpoint

`POST /api/v1/auth/register`

### Request

```json
{
  "name": "Example Participant",
  "email": "participant@example.com",
  "password": "ExamplePassword@123"
}
```

### Response

HTTP 201 Created

```json
{
  "id": "00000000-0000-4000-8000-000000000001",
  "name": "Example Participant",
  "email": "participant@example.com",
  "role": "PARTICIPANT"
}
```

The request and response above are illustrative examples.

### Registration Workflow

```mermaid
sequenceDiagram
    participant C as Client
    participant AC as Auth Controller
    participant AS as Auth Service
    participant US as Users Service
    participant DB as PostgreSQL

    C->>AC: Registration request
    AC->>AC: Validate and normalize input
    AC->>AS: Register user
    AS->>US: Find user by email
    US->>DB: Query normalized email
    DB-->>US: Lookup result
    US-->>AS: Existing user or null

    alt Email already exists
        AS-->>C: HTTP 409 Conflict
    else Email available
        AS->>AS: Hash password using bcrypt
        AS->>US: Create PARTICIPANT account
        US->>DB: Insert user

        alt Unique constraint violation
            DB-->>US: Duplicate email error
            AS-->>C: HTTP 409 Conflict
        else Insert successful
            DB-->>US: Saved user
            US-->>AS: User entity
            AS-->>C: HTTP 201 Safe user response
        end
    end
```

### Validation Rules

- Name length: 2 to 100 characters.
- Valid email format.
- Maximum email length: 255 characters.
- Email is trimmed and converted to lowercase.
- Password minimum length: 12 characters.
- Password maximum UTF-8 byte length: 72 bytes.
- Unknown request properties are rejected.
- Public registration does not accept a role property.

### Duplicate Registration Protection

An application-level email lookup provides an early duplicate check.

However, concurrent requests can both observe that an email is available before either inserts a record.

The PostgreSQL unique constraint provides the final consistency guarantee.

Unique email violations are translated into HTTP 409 responses.

The current implementation identifies duplicate email errors using PostgreSQL error information. Matching the verified constraint name instead of relying on error detail text is a potential improvement.

## 9. Password Security

Passwords are hashed using bcrypt with a cost factor of 12.

The original password is never intentionally stored in the database.

bcrypt generates a random salt as part of the hashing process.

Two users with identical passwords can therefore have different stored hashes.

### Password Verification

During login, bcrypt compares the supplied password against the stored password hash.

The application does not decrypt stored passwords.

### UTF-8 Byte-Length Validation

bcrypt has a 72-byte password input limitation.

Character length alone is insufficient because Unicode characters may occupy multiple UTF-8 bytes.

A custom validation decorator checks the actual byte length using Buffer.byteLength().

Passwords exceeding the supported byte length are rejected before hashing.

### Password Hashing Trade-off

bcrypt was selected because it is mature and widely supported.

Argon2id is a viable alternative with memory-hard password hashing characteristics.

The bcrypt cost factor of 12 is an initial security configuration. Its performance suitability must be assessed under realistic workloads.

## 10. Login Design

### Endpoint

`POST /api/v1/auth/login`

### Request

```json
{
  "email": "participant@example.com",
  "password": "ExamplePassword@123"
}
```

### Response

HTTP 200 OK

```json
{
  "accessToken": "<signed-jwt>",
  "tokenType": "Bearer",
  "expiresIn": 900,
  "user": {
    "id": "00000000-0000-4000-8000-000000000001",
    "name": "Example Participant",
    "email": "participant@example.com",
    "role": "PARTICIPANT"
  }
}
```

### Login Workflow

```mermaid
sequenceDiagram
    participant C as Client
    participant A as Auth Service
    participant U as Users Service
    participant D as PostgreSQL
    participant J as JWT Service

    C->>A: Email and password
    A->>U: Find user with password hash
    U->>D: Query user
    D-->>U: User or null
    U-->>A: Lookup result
    A->>A: bcrypt password comparison

    alt Invalid credentials
        A-->>C: HTTP 401 Unauthorized
    else Valid credentials
        A->>J: Sign access token
        J-->>A: RS256 JWT
        A-->>C: Access token and safe user profile
    end
```

### Invalid Credential Handling

Unknown email addresses and incorrect passwords return the same generic error message:

`Invalid email or password`

A dummy bcrypt hash is used when the user does not exist to reduce obvious password-comparison timing differences.

This mitigation does not guarantee identical response times or eliminate every account enumeration possibility.

## 11. JWT Authentication Design

The service issues JSON Web Tokens signed using RS256.

### Token Configuration

| Property | Value |
|---|---|
| Algorithm | RS256 |
| RSA key size | 2048 bits |
| Access token lifetime | 900 seconds |
| Issuer | live-polling-auth |
| Audience | live-polling-platform |

### JWT Claims

| Claim | Purpose |
|---|---|
| sub | Authenticated user UUID |
| role | User role |
| iat | Token issuance timestamp |
| exp | Token expiration timestamp |
| iss | Trusted token issuer |
| aud | Intended application audience |

Passwords and password hashes are not included in JWT claims.

### RS256 Key Management

The Auth Service signs tokens using its private RSA key.

The public RSA key is used to verify token signatures.

The private signing key must not be shared with the Session Service or Response Service.

Other services will use the public verification key when their authentication integration is implemented.

```mermaid
flowchart LR
    A[Auth Service] --> B[Private RSA Key]
    B --> C[Signed JWT]
    C --> D[Client]
    D --> E[Session Service]
    D --> F[Response Service]
    G[Public RSA Key] --> E
    G --> F
```

The diagram represents the intended cross-service authentication architecture. Integration with the remaining services is pending.

### RS256 versus HS256

HS256 uses a shared secret for signing and verification.

Any service possessing that shared secret can generate valid tokens.

RS256 separates signing and verification capabilities. This reduces the need to distribute the private signing key across services.

The trade-off is additional key management complexity and asymmetric cryptographic processing.

## 12. JWT Strategy and Authentication Guard

The JWT strategy extracts the access token from the Authorization header.

```text
Authorization: Bearer <access-token>
```

The strategy verifies:

- Token signature.
- Allowed signing algorithm.
- Token expiration.
- Issuer.
- Audience.
- Valid user UUID.
- Supported user role.

Invalid authentication tokens result in HTTP 401 Unauthorized.

The JwtAuthGuard integrates the JWT strategy into protected NestJS endpoints.

The CurrentUser decorator provides access to the authenticated user identity.

## 13. Role-Based Access Control

Role-based authorization is implemented using the Roles decorator and RolesGuard.

### Intended Business Permissions

| Operation | Admin | Host | Participant |
|---|---|---|---|
| Login | Yes | Yes | Yes |
| View own profile | Yes | Yes | Yes |
| Create sessions | Pending policy | Yes | No |
| Manage owned sessions | Pending policy | Yes | No |
| Create and manage polls | Pending policy | Yes | No |
| Join sessions as participant | Pending policy | Pending policy | Yes |
| Submit participant responses | Pending policy | Pending policy | Yes |

Session and poll permissions are planned business rules, not completed Auth Service functionality.

Admin-specific privileges and Host account provisioning require policy confirmation.

### Authorization Flow

```mermaid
flowchart TD
    A[Incoming Request] --> B[JwtAuthGuard]
    B --> C{Valid JWT?}
    C -->|No| D[401 Unauthorized]
    C -->|Yes| E[RolesGuard]
    E --> F{Role Allowed?}
    F -->|No| G[403 Forbidden]
    F -->|Yes| H[Controller]
```

RolesGuard reads allowed role metadata from the route handler and controller.

The authenticated user's role is compared against the allowed roles.

Admin does not automatically inherit every Host or Participant permission.

Resource ownership checks will be implemented separately in the relevant business services.

## 14. Authenticated Profile Endpoint

### Endpoint

`GET /api/v1/auth/me`

### Authentication

Bearer JWT is required.

### Workflow

1. Validate the JWT.
2. Extract the authenticated user ID.
3. Retrieve the current user from PostgreSQL.
4. Reject the request if the user no longer exists.
5. Reject the request if the current database role differs from the token role.
6. Return the safe user profile.

This endpoint detects deleted accounts and outdated role claims.

Other endpoints that only perform stateless JWT verification do not automatically receive the same account-state protection.

## 15. API Contract

| Method | Endpoint | Authentication | Success |
|---|---|---|---|
| POST | /api/v1/auth/register | Public | 201 |
| POST | /api/v1/auth/login | Public | 200 |
| GET | /api/v1/auth/me | Bearer JWT | 200 |
| GET | /health/live | Public | 200 |
| GET | /health/ready | Public | 200 |

### Error Status Codes

| Status | Meaning |
|---|---|
| 400 | Invalid request data |
| 401 | Authentication failed |
| 403 | Insufficient permissions |
| 404 | Resource or route not found |
| 409 | Duplicate registration |
| 429 | Request limit exceeded |
| 500 | Unexpected internal error |
| 503 | Service readiness dependency unavailable |

### Standard Error Response

```json
{
  "statusCode": 409,
  "errorCode": "CONFLICT",
  "message": "Email is already registered",
  "timestamp": "2026-12-11T10:00:00.000Z",
  "path": "/auth/register",
  "requestId": "00000000-0000-4000-8000-000000000001"
}
```

This is an illustrative response. Validation errors may contain an array of messages.

Unexpected internal errors return a generic client-facing message rather than exposing database or implementation details.

## 16. Rate Limiting

Named throttlers provide separate limits for authentication endpoints and general API requests.

| Category | Default Limit | Time Window |
|---|---:|---:|
| Registration | 5 requests | 60 seconds |
| Login | 5 requests | 60 seconds |
| General API | 100 requests | 60 seconds |
| Health endpoints | Exempt | Not applicable |

The current implementation uses in-memory rate limiting.

This approach is appropriate for the initial single-instance implementation.

Multiple application instances would require shared rate limit storage and appropriate proxy configuration to maintain consistent enforcement.

## 17. HTTP Security

### Helmet

Helmet provides HTTP security headers intended to reduce common browser-based security risks.

### CORS

Allowed frontend origins are configured through environment variables.

The initial development origin is:

`http://localhost:5173`

CORS does not replace authentication or authorization.

### Input Validation

The global ValidationPipe:

- Validates DTO properties.
- Rejects unknown properties.
- Transforms incoming data.

### Sensitive Data Protection

The service explicitly maps user entities to safe response objects.

Passwords, password hashes, database credentials, and private signing keys must not appear in API responses or application logs.

## 18. Environment Configuration

| Variable | Purpose |
|---|---|
| PORT | Auth Service HTTP port |
| NODE_ENV | Application environment |
| DB_HOST | PostgreSQL host |
| DB_PORT | PostgreSQL port |
| DB_NAME | Database name |
| DB_SCHEMA | Auth database schema |
| DB_USERNAME | Dedicated database role |
| DB_PASSWORD | Database password |
| JWT_PRIVATE_KEY_PATH | Private signing key location |
| JWT_PUBLIC_KEY_PATH | Public verification key location |
| JWT_ACCESS_TOKEN_TTL | Access token lifetime |
| JWT_ISSUER | Token issuer |
| JWT_AUDIENCE | Token audience |
| CORS_ORIGINS | Allowed frontend origins |
| RATE_LIMIT_TTL | Rate limit duration in milliseconds |
| RATE_LIMIT_MAX | General API request limit |
| AUTH_LOGIN_RATE_LIMIT | Login request limit |
| AUTH_REGISTER_RATE_LIMIT | Registration request limit |

Actual credentials and private keys are maintained outside tracked source files.

Environment example files contain configuration names and non-sensitive placeholders.

Final Git secret exclusion verification remains pending.

## 19. Health Monitoring

### Liveness

`GET /health/live`

Indicates that the application process is running.

### Readiness

`GET /health/ready`

Checks database connectivity.

The service can remain live while reporting that it is not ready to handle database-dependent requests.

Health endpoints are excluded from authentication rate limits.

## 20. Failure Handling

| Failure Scenario | Expected Behavior |
|---|---|
| Invalid request | Reject with HTTP 400 |
| Duplicate email | Reject with HTTP 409 |
| Invalid credentials | Reject with HTTP 401 |
| Expired JWT | Reject with HTTP 401 |
| Invalid role | Reject with HTTP 403 when authenticated but unauthorized |
| Database unavailable | Readiness
