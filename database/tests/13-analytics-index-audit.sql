\echo '========================================'
\echo 'ANALYTICS DATABASE PERFORMANCE AUDIT'
\echo '========================================'

BEGIN TRANSACTION READ ONLY;

-- =====================================================
-- 1. DATABASE VERSION
-- =====================================================

\echo '1. PostgreSQL Version'

SELECT version();

-- =====================================================
-- 2. TABLE SIZE AND ROW STATISTICS
-- =====================================================

\echo '2. Table Statistics'

SELECT
    schemaname,
    relname AS table_name,
    n_live_tup AS estimated_live_rows,
    n_dead_tup AS estimated_dead_rows,
    pg_size_pretty(
        pg_total_relation_size(relid)
    ) AS total_size,
    seq_scan,
    idx_scan,
    last_analyze,
    last_autoanalyze
FROM pg_stat_user_tables
WHERE schemaname IN (
    'auth',
    'session',
    'response'
)
ORDER BY schemaname, relname;

-- =====================================================
-- 3. EXISTING INDEX DEFINITIONS
-- =====================================================

\echo '3. Existing Index Definitions'

SELECT
    schemaname,
    tablename,
    indexname,
    indexdef
FROM pg_indexes
WHERE schemaname IN (
    'auth',
    'session',
    'response'
)
ORDER BY schemaname, tablename, indexname;

-- =====================================================
-- 4. INDEX USAGE STATISTICS
-- =====================================================

\echo '4. Index Usage Statistics'

SELECT
    schemaname,
    relname AS table_name,
    indexrelname AS index_name,
    idx_scan AS index_scans,
    idx_tup_read AS tuples_read,
    idx_tup_fetch AS tuples_fetched,
    pg_size_pretty(
        pg_relation_size(indexrelid)
    ) AS index_size
FROM pg_stat_user_indexes
WHERE schemaname IN (
    'auth',
    'session',
    'response'
)
ORDER BY idx_scan DESC;

-- =====================================================
-- 5. UNIQUE AND PRIMARY KEY INDEXES
-- =====================================================

\echo '5. Index Integrity'

SELECT
    ns.nspname AS schema_name,
    tbl.relname AS table_name,
    idx.relname AS index_name,
    pi.indisprimary AS is_primary,
    pi.indisunique AS is_unique,
    pi.indisvalid AS is_valid,
    pi.indisready AS is_ready
FROM pg_index pi
JOIN pg_class tbl
    ON tbl.oid = pi.indrelid
JOIN pg_class idx
    ON idx.oid = pi.indexrelid
JOIN pg_namespace ns
    ON ns.oid = tbl.relnamespace
WHERE ns.nspname IN (
    'auth',
    'session',
    'response'
)
ORDER BY schema_name, table_name, index_name;

-- =====================================================
-- 6. DATABASE CACHE STATISTICS
-- =====================================================

\echo '6. Database Cache Statistics'

SELECT
    datname,
    blks_read,
    blks_hit,
    ROUND(
        100.0 * blks_hit /
        NULLIF(blks_hit + blks_read, 0),
        2
    ) AS buffer_hit_percentage,
    temp_files,
    pg_size_pretty(temp_bytes) AS temporary_data,
    deadlocks,
    stats_reset
FROM pg_stat_database
WHERE datname = current_database();

-- =====================================================
-- 7. DATABASE CONFIGURATION
-- =====================================================

\echo '7. Performance Configuration'

SELECT
    name,
    setting,
    unit
FROM pg_settings
WHERE name IN (
    'shared_buffers',
    'work_mem',
    'effective_cache_size',
    'maintenance_work_mem',
    'max_connections',
    'random_page_cost',
    'effective_io_concurrency',
    'jit'
)
ORDER BY name;

-- =====================================================
-- 8. EXACT TABLE COUNTS
-- =====================================================

\echo '8. Exact Table Row Counts'

SELECT 'auth.users' AS table_name,
       COUNT(*) AS total_rows
FROM auth.users

UNION ALL

SELECT 'session.sessions', COUNT(*)
FROM session.sessions

UNION ALL

SELECT 'session.polls', COUNT(*)
FROM session.polls

UNION ALL

SELECT 'session.options', COUNT(*)
FROM session.options

UNION ALL

SELECT 'session.session_participants', COUNT(*)
FROM session.session_participants

UNION ALL

SELECT 'response.responses', COUNT(*)
FROM response.responses

UNION ALL

SELECT 'response.response_options', COUNT(*)
FROM response.response_options;

ROLLBACK;

\echo '========================================'
\echo 'INDEX AUDIT COMPLETED'
\echo '========================================'