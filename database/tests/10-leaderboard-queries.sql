\set ON_ERROR_STOP on

\echo '========================================'
\echo 'LEADERBOARD DATABASE QUERY VERIFICATION'
\echo '========================================'

BEGIN TRANSACTION ISOLATION LEVEL REPEATABLE READ READ ONLY;

-- Select an existing session containing a quiz.

SELECT
    s.id AS session_id,
    s.title AS session_title
FROM session.sessions s
WHERE EXISTS (
    SELECT 1
    FROM session.polls p
    WHERE p.session_id = s.id
      AND p.is_quiz = TRUE
      AND p.status IN ('OPEN', 'CLOSED')
)
AND EXISTS (
    SELECT 1
    FROM session.session_participants sp
    WHERE sp.session_id = s.id
)
ORDER BY
    CASE WHEN s.status = 'ENDED' THEN 0 ELSE 1 END,
    s.id
LIMIT 1
\gset

\echo 'Selected Session:' :session_title
\echo 'Session ID:' :session_id

-- Execute queries with the actual Response Service role.

SET LOCAL ROLE response_user;

\echo ''
\echo 'TEST 01: Session leaderboard summary'

PREPARE leaderboard_summary(uuid, boolean) AS

WITH eligible_quizzes AS (
    SELECT
        p.id,
        p.points
    FROM session.polls p
    WHERE p.session_id = $1
      AND p.is_quiz = TRUE
      AND (
          p.status = 'CLOSED'
          OR ($2 AND p.status = 'OPEN')
      )
)
SELECT
    (
        SELECT COUNT(*)
        FROM session.session_participants sp
        WHERE sp.session_id = $1
    ) AS "totalParticipants",

    COUNT(eq.id) AS "totalQuizPolls",

    COALESCE(
        SUM(eq.points),
        0
    ) AS "maximumScore"

FROM eligible_quizzes eq;

EXECUTE leaderboard_summary(
    :'session_id',
    TRUE
);

\echo ''
\echo 'TEST 02: Host leaderboard'

PREPARE leaderboard_entries(
    uuid,
    boolean,
    integer,
    integer
) AS

WITH eligible_quizzes AS (
    SELECT
        p.id,
        p.points,
        p.opened_at
    FROM session.polls p
    WHERE p.session_id = $1
      AND p.is_quiz = TRUE
      AND (
          p.status = 'CLOSED'
          OR ($2 AND p.status = 'OPEN')
      )
),

participant_scores AS (
    SELECT
        r.participant_id,

        SUM(r.score) AS total_score,

        COUNT(r.id) AS attempted_questions,

        COUNT(r.id) FILTER (
            WHERE r.score = eq.points
              AND eq.points > 0
        ) AS correct_answers,

        ROUND(
            AVG(
                EXTRACT(
                    EPOCH FROM (
                        r.submitted_at - eq.opened_at
                    )
                ) * 1000
            ),
            2
        ) AS average_response_time_ms

    FROM response.responses r

    INNER JOIN eligible_quizzes eq
        ON eq.id = r.poll_id

    GROUP BY r.participant_id
),

participant_totals AS (
    SELECT
        sp.participant_id,

        u.name AS participant_name,

        COALESCE(
            ps.total_score,
            0
        ) AS total_score,

        COALESCE(
            ps.attempted_questions,
            0
        ) AS attempted_questions,

        COALESCE(
            ps.correct_answers,
            0
        ) AS correct_answers,

        ps.average_response_time_ms

    FROM session.session_participants sp

    INNER JOIN auth.users u
        ON u.id = sp.participant_id

    LEFT JOIN participant_scores ps
        ON ps.participant_id = sp.participant_id

    WHERE sp.session_id = $1
),

ranked_participants AS (
    SELECT
        DENSE_RANK() OVER (
            ORDER BY total_score DESC
        ) AS rank,

        participant_id,
        participant_name,
        total_score,
        attempted_questions,
        correct_answers,
        average_response_time_ms

    FROM participant_totals
)

SELECT
    rank,
    participant_id,
    participant_name,
    total_score,
    attempted_questions,
    correct_answers,
    average_response_time_ms

FROM ranked_participants

ORDER BY
    total_score DESC,
    correct_answers DESC,
    average_response_time_ms ASC NULLS LAST,
    participant_id ASC

LIMIT $3
OFFSET $4;

EXECUTE leaderboard_entries(
    :'session_id',
    TRUE,
    100,
    0
);

\echo ''
\echo 'TEST 03: Participant leaderboard summary'

EXECUTE leaderboard_summary(
    :'session_id',
    FALSE
);

\echo ''
\echo 'TEST 04: Participant leaderboard'

EXECUTE leaderboard_entries(
    :'session_id',
    FALSE,
    100,
    0
);

\echo ''
\echo 'TEST 05: Pagination page 1'

EXECUTE leaderboard_entries(
    :'session_id',
    TRUE,
    3,
    0
);

\echo ''
\echo 'TEST 06: Pagination page 2'

EXECUTE leaderboard_entries(
    :'session_id',
    TRUE,
    3,
    3
);

\echo ''
\echo 'TEST 07: Empty page'

EXECUTE leaderboard_entries(
    :'session_id',
    TRUE,
    10,
    100000
);

\echo ''
\echo 'TEST 08: Query execution plan'

EXPLAIN (
    ANALYZE,
    BUFFERS
)
EXECUTE leaderboard_entries(
    :'session_id',
    TRUE,
    10,
    0
);

DEALLOCATE leaderboard_summary;
DEALLOCATE leaderboard_entries;

ROLLBACK;

\echo ''
\echo '========================================'
\echo 'ALL QUERY EXECUTION CHECKS COMPLETED'
\echo '========================================'