\pset pager off

BEGIN;

-- Ensure benchmark runs only on the test database.

DO $$
BEGIN
    IF current_database() <> 'live_polling_test_db' THEN
        RAISE EXCEPTION 'Benchmark requires the test database';
    END IF;
END $$;


-- Create temporary benchmark table.

CREATE TEMP TABLE index_benchmark (
    id BIGINT PRIMARY KEY,
    email VARCHAR(255) NOT NULL
);


-- Generate 100,000 synthetic records.

INSERT INTO index_benchmark (id, email)
SELECT
    n,
    'user' || n || '@example.com'
FROM generate_series(1, 100000) AS n;


ANALYZE index_benchmark;


SELECT COUNT(*) AS total_records
FROM index_benchmark;


-- =========================================
-- WITHOUT EMAIL INDEX
-- =========================================

\echo 'WITHOUT INDEX - RUN 1'

EXPLAIN (ANALYZE, BUFFERS)
SELECT id, email
FROM index_benchmark
WHERE email = 'user50000@example.com';


\echo 'WITHOUT INDEX - RUN 2'

EXPLAIN (ANALYZE, BUFFERS)
SELECT id, email
FROM index_benchmark
WHERE email = 'user50000@example.com';


\echo 'WITHOUT INDEX - RUN 3'

EXPLAIN (ANALYZE, BUFFERS)
SELECT id, email
FROM index_benchmark
WHERE email = 'user50000@example.com';


-- =========================================
-- CREATE EMAIL INDEX
-- =========================================

CREATE INDEX idx_benchmark_email
ON index_benchmark (email);

ANALYZE index_benchmark;


-- =========================================
-- WITH EMAIL INDEX
-- =========================================

\echo 'WITH INDEX - RUN 1'

EXPLAIN (ANALYZE, BUFFERS)
SELECT id, email
FROM index_benchmark
WHERE email = 'user50000@example.com';


\echo 'WITH INDEX - RUN 2'

EXPLAIN (ANALYZE, BUFFERS)
SELECT id, email
FROM index_benchmark
WHERE email = 'user50000@example.com';


\echo 'WITH INDEX - RUN 3'

EXPLAIN (ANALYZE, BUFFERS)
SELECT id, email
FROM index_benchmark
WHERE email = 'user50000@example.com';


-- Remove all temporary benchmark changes.

ROLLBACK;

SELECT 'Index benchmark completed' AS result;