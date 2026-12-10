#!/usr/bin/env bash

set -euo pipefail

psql \
  --username "$POSTGRES_USER" \
  --dbname "$POSTGRES_DB" \
  --set=ON_ERROR_STOP=1 \
  --set=auth_password="$AUTH_DB_PASSWORD" \
  --set=session_password="$SESSION_DB_PASSWORD" \
  --set=response_password="$RESPONSE_DB_PASSWORD" <<'SQL'

CREATE ROLE auth_user
WITH LOGIN PASSWORD :'auth_password';

CREATE ROLE session_service_user
WITH LOGIN PASSWORD :'session_password';

CREATE ROLE response_user
WITH LOGIN PASSWORD :'response_password';

CREATE SCHEMA auth
AUTHORIZATION auth_user;

CREATE SCHEMA session
AUTHORIZATION session_service_user;

CREATE SCHEMA response
AUTHORIZATION response_user;

REVOKE ALL ON SCHEMA auth FROM PUBLIC;
REVOKE ALL ON SCHEMA session FROM PUBLIC;
REVOKE ALL ON SCHEMA response FROM PUBLIC;

REVOKE CREATE ON SCHEMA public FROM PUBLIC;

GRANT USAGE ON SCHEMA auth
TO session_service_user;

GRANT USAGE ON SCHEMA auth
TO response_user;

GRANT USAGE ON SCHEMA session
TO response_user;

SQL

echo "Database initialization completed successfully."