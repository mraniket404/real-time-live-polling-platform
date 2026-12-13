\set ON_ERROR_STOP on

BEGIN TRANSACTION ISOLATION LEVEL REPEATABLE READ READ ONLY;

-- ==================================================
-- 1. VERIFY POLL ANALYTICS TEST DATA
-- ==================================================

SELECT
    s.id AS session_id,
    s.title,
    s.status,
    p.question,
    p.type,
    p.status AS poll_status,
    COUNT(r.id) AS total_responses
FROM session.sessions s
INNER JOIN session.polls p
    ON p.session_id = s.id
LEFT JOIN response.responses r
    ON r.poll_id = p.id
WHERE s.id = (
    SELECT id
    FROM session.sessions
    WHERE title LIKE 'Poll Analytics %'
      AND status = 'ENDED'
    ORDER BY created_at DESC
    LIMIT 1
)
GROUP BY
    s.id,
    s.title,
    s.status,
    p.id,
    p.question,
    p.type,
    p.status,
    p.position
ORDER BY p.position;

-- ==================================================
-- 2. VERIFY ANALYTICS QUERY PERFORMANCE
-- ==================================================

SET LOCAL ROLE response_user;

EXPLAIN (ANALYZE, BUFFERS)
SELECT
    r.poll_id,
    COUNT(*) AS total_responses,

    ROUND(
        MIN(
            EXTRACT(
                EPOCH FROM (
                    r.submitted_at - p.opened_at
                )
            ) * 1000
        ),
        2
    ) AS minimum_ms,

    ROUND(
        MAX(
            EXTRACT(
                EPOCH FROM (
                    r.submitted_at - p.opened_at
                )
            ) * 1000
        ),
        2
    ) AS maximum_ms,

    ROUND(
        AVG(
            EXTRACT(
                EPOCH FROM (
                    r.submitted_at - p.opened_at
                )
            ) * 1000
        ),
        2
    ) AS average_ms

FROM response.responses r
INNER JOIN session.polls p
    ON p.id = r.poll_id
WHERE r.poll_id = (
    SELECT p2.id
    FROM session.polls p2
    INNER JOIN session.sessions s2
        ON s2.id = p2.session_id
    WHERE s2.title LIKE 'Poll Analytics %'
      AND s2.status = 'ENDED'
      AND p2.is_quiz = TRUE
    ORDER BY s2.id, p2.position
    LIMIT 1
)
AND p.opened_at IS NOT NULL
AND r.submitted_at >= p.opened_at
GROUP BY r.poll_id;

-- ==================================================
-- 3. VERIFY DATA INTEGRITY
-- ==================================================

DO $$
BEGIN
    IF EXISTS (
        SELECT 1
        FROM response.responses
        GROUP BY poll_id, participant_id
        HAVING COUNT(*) > 1
    ) THEN
        RAISE EXCEPTION 'Duplicate responses detected';
    END IF;

    RAISE NOTICE 'PASS: No duplicate participant responses';

    IF EXISTS (
        SELECT 1
        FROM response.responses
        GROUP BY event_id
        HAVING COUNT(*) > 1
    ) THEN
        RAISE EXCEPTION 'Duplicate event IDs detected';
    END IF;

    RAISE NOTICE 'PASS: No duplicate event IDs';

    IF EXISTS (
        SELECT 1
        FROM response.responses r
        INNER JOIN session.polls p
            ON p.id = r.poll_id
        WHERE r.score < 0
           OR r.score > p.points
    ) THEN
        RAISE EXCEPTION 'Invalid quiz score detected';
    END IF;

    RAISE NOTICE 'PASS: Valid response scores';

    IF EXISTS (
        SELECT 1
        FROM response.responses r
        INNER JOIN session.polls p
            ON p.id = r.poll_id
        WHERE p.opened_at IS NULL
           OR r.submitted_at < p.opened_at
           OR (
               p.closed_at IS NOT NULL
               AND r.submitted_at > p.closed_at
           )
    ) THEN
        RAISE EXCEPTION 'Invalid response timestamp';
    END IF;

    RAISE NOTICE 'PASS: Valid response timestamps';

    RAISE NOTICE 'ALL 4 INTEGRITY CHECKS PASSED';
END $$;

ROLLBACK;