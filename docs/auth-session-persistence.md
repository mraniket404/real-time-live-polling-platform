# Authentication Session Persistence

## 1. Problem Identification

During manual application testing, users were logged out
after the 15-minute JWT access token expired.

This interrupted the user experience, particularly during
long-running live polling and quiz sessions.

## 2. Root Cause

The original authentication implementation issued
short-lived JWT access tokens without an automatic
token renewal mechanism.

## 3. Solution

A refresh token mechanism was introduced instead of
simply increasing the access token lifetime.

The implementation includes:

- JWT access tokens with a 15-minute lifetime.
- Refresh tokens with a 7-day session lifetime.
- Cryptographically generated opaque refresh tokens.
- SHA-256 hashed refresh tokens stored in PostgreSQL.
- HttpOnly cookies with SameSite Strict.
- Refresh token rotation.
- Token family tracking and reuse detection.
- Refresh token revocation during logout.
- Automatic access token renewal on the frontend.
- WebSocket reconnection using renewed credentials.

## 4. Authentication Flow

1. The user logs in using valid credentials.
2. The Auth Service issues an access token.
3. A refresh token is stored in an HttpOnly cookie.
4. The frontend uses the access token for API requests.
5. Before expiration, the frontend requests a new token.
6. The Auth Service validates and rotates the refresh token.
7. The frontend receives a renewed access token.
8. The WebSocket connection uses the renewed credentials.
9. Logout revokes the refresh token family.

## 5. Database Changes

A new auth.refresh_tokens table was introduced.

The table stores token hashes, user references,
token family identifiers, expiration timestamps,
revocation timestamps, and replacement token references.

Indexes support user-based lookups, family tracking,
and expiration-based queries.

## 6. API Changes

| Method | Endpoint | Purpose |
|--------|----------|---------|
| POST | /api/v1/auth/login | Issue access and refresh tokens |
| POST | /api/v1/auth/refresh | Rotate tokens and renew access |
| POST | /api/v1/auth/logout | Revoke refresh session |
| GET | /api/v1/auth/me | Retrieve authenticated user |

## 7. Security Considerations

- Raw refresh tokens are not stored in the database.
- HttpOnly cookies restrict JavaScript access.
- Trusted origin validation protects refresh and logout.
- Token rotation reduces replay risk.
- Token family revocation supports reuse detection.
- Access tokens remain short-lived.
- Production deployment requires HTTPS and secure cookies.

## 8. Verification

| Verification | Result |
|--------------|--------|
| Docker image compilation | Passed |
| Database migration execution | Passed |
| Refresh token table creation | Passed |
| Application container health | 6/6 Healthy |
| Migration and initialization services | 4/4 Successful |
| Hard refresh session persistence | Passed |
| Automatic token renewal | Manually reported successful |

## 9. Known Limitations

- Existing access tokens remain valid until expiration.
- Strict token rotation can revoke a session when
  concurrent refresh requests reuse an old token.
- Cross-tab coordination depends on browser support.
- Production HTTPS deployment has not been verified.
- Dedicated automated refresh token security tests
  remain future work.

## 10. Engineering Justification

The project brief requires JWT authentication but does
not explicitly require refresh tokens.

This enhancement was introduced after identifying
a practical usability issue during manual testing.

The objective was to improve session continuity
without unnecessarily extending access token validity.