\set ON_ERROR_STOP on
\pset pager off

DO $$
BEGIN
    IF current_database() <> 'live_polling_test_db' THEN
        RAISE EXCEPTION 'Unsafe database: analysis aborted';
    END IF;
END $$;


-- Update query planner statistics

ANALYZE auth.users;
ANALYZE session.sessions;
ANALYZE session.polls;
ANALYZE session.options;
ANALYZE session.session_participants;
ANALYZE response.responses;
ANALYZE response.response_options;


-- IDX-01: Verify business index count

DO $$
BEGIN

    IF (
        SELECT COUNT(*)
        FROM pg_indexes
        WHERE schemaname IN (
            'auth',
            'session',
            'response'
        )
        AND tablename <> 'typeorm_migrations'
    ) <> 18 THEN
        RAISE EXCEPTION
            'IDX-01 FAIL: Unexpected index count';
    END IF;

    RAISE NOTICE
        'IDX-01 PASS: 18 business indexes exist';

END $$;


-- Query 01: Authentication lookup

\echo 'Q01: User lookup by email'

EXPLAIN (ANALYZE, BUFFERS)
SELECT id, name, email, role
FROM auth.users
WHERE email = 'admin@example.com';


-- Query 02: Host dashboard

\echo 'Q02: Host session listing'

EXPLAIN (ANALYZE, BUFFERS)
SELECT id, title, status, scheduled_at
FROM session.sessions
WHERE host_id =
    '00000000-0000-4000-8000-000000000002'
ORDER BY created_at DESC
LIMIT 10;


-- Query 03: Join session

\echo 'Q03: Session lookup by join code'

EXPLAIN (ANALYZE, BUFFERS)
SELECT id, title, status
FROM session.sessions
WHERE join_code = 'JS2026';


-- Query 04: Filter sessions by status

\echo 'Q04: Live session filtering'

EXPLAIN (ANALYZE, BUFFERS)
SELECT id, title
FROM session.sessions
WHERE status = 'LIVE';


-- Query 05: Ordered session polls

\echo 'Q05: Session polls by position'

EXPLAIN (ANALYZE, BUFFERS)
SELECT id, question, type, status
FROM session.polls
WHERE session_id =
    '00000001-0000-4000-8000-000000000001'
ORDER BY position;


-- Query 06: Ordered poll options

\echo 'Q06: Poll options by position'

EXPLAIN (ANALYZE, BUFFERS)
SELECT id, text, position
FROM session.options
WHERE poll_id =
    '00000002-0000-4000-8000-000000000001'
ORDER BY position;


-- Query 07: Duplicate response lookup

\echo 'Q07: Participant response existence'

EXPLAIN (ANALYZE, BUFFERS)
SELECT EXISTS (
    SELECT 1
    FROM response.responses
    WHERE poll_id =
        '00000002-0000-4000-8000-000000000001'
    AND participant_id =
        '00000000-0000-4000-8000-000000000004'
);


-- Query 08: Kafka event idempotency lookup

\echo 'Q08: Existing Kafka event lookup'

EXPLAIN (ANALYZE, BUFFERS)
SELECT id
FROM response.responses
WHERE event_id =
    '00000006-0000-4000-8000-000000000001';


-- Query 09: Participant response history

\echo 'Q09: Participant response history'

EXPLAIN (ANALYZE, BUFFERS)
SELECT id, poll_id, score, submitted_at
FROM response.responses
WHERE participant_id =
    '00000000-0000-4000-8000-000000000004'
ORDER BY submitted_at DESC;


-- Query 10: Live option distribution

\echo 'Q10: Poll option vote aggregation'

EXPLAIN (ANALYZE, BUFFERS)
SELECT
    o.id,
    o.text,
    COUNT(ro.response_id) AS votes
FROM session.options o
LEFT JOIN response.response_options ro
    ON ro.option_id = o.id
WHERE o.poll_id =
    '00000002-0000-4000-8000-000000000001'
GROUP BY o.id, o.text, o.position
ORDER BY o.position;


-- Query 11: Quiz leaderboard

\echo 'Q11: Session leaderboard'

EXPLAIN (ANALYZE, BUFFERS)
SELECT
    sp.participant_id,
    COALESCE(SUM(r.score), 0) AS total_score
FROM session.session_participants sp
LEFT JOIN session.polls p
    ON p.session_id = sp.session_id
    AND p.is_quiz = true
LEFT JOIN response.responses r
    ON r.poll_id = p.id
    AND r.participant_id = sp.participant_id
WHERE sp.session_id =
    '00000001-0000-4000-8000-000000000002'
GROUP BY sp.participant_id
ORDER BY total_score DESC, sp.participant_id
LIMIT 10;


-- Query 12: Poll participation rate

\echo 'Q12: Poll participation rate'

EXPLAIN (ANALYZE, BUFFERS)
SELECT
    p.id,
    COUNT(DISTINCT r.participant_id)
        AS total_responses,
    COUNT(DISTINCT sp.participant_id)
        AS total_participants,
    ROUND(
        100.0 * COUNT(DISTINCT r.participant_id)
        / NULLIF(
            COUNT(DISTINCT sp.participant_id),
            0
        ),
        2
    ) AS participation_rate
FROM session.polls p
LEFT JOIN response.responses r
    ON r.poll_id = p.id
LEFT JOIN session.session_participants sp
    ON sp.session_id = p.session_id
WHERE p.id =
    '00000002-0000-4000-8000-000000000001'
GROUP BY p.id;


-- Query 13: Average response time

\echo 'Q13: Average participant response time'

EXPLAIN (ANALYZE, BUFFERS)
SELECT
    ROUND(
        AVG(
            EXTRACT(
                EPOCH FROM (
                    r.submitted_at - p.opened_at
                )
            )
        ),
        2
    ) AS average_response_seconds
FROM response.responses r
JOIN session.polls p
    ON p.id = r.poll_id
WHERE p.id =
    '00000002-0000-4000-8000-000000000001';


-- Query 14: Average rating

\echo 'Q14: Average rating aggregation'

EXPLAIN (ANALYZE, BUFFERS)
SELECT
    COUNT(*) AS total_ratings,
    ROUND(AVG(rating_value), 2) AS average_rating
FROM response.responses
WHERE poll_id =
    '00000002-0000-4000-8000-000000000003'
AND rating_value IS NOT NULL;


-- Index usage statistics

\echo 'Index usage statistics'

SELECT
    schemaname,
    relname AS table_name,
    indexrelname AS index_name,
    idx_scan,
    idx_tup_read,
    idx_tup_fetch
FROM pg_stat_user_indexes
WHERE schemaname IN (
    'auth',
    'session',
    'response'
)
AND relname <> 'typeorm_migrations'
ORDER BY schemaname, relname, indexrelname;


SELECT 'Query analysis completed' AS result;