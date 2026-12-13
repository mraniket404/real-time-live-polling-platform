/**
 * Returns session-level leaderboard summary.
 *
 * Parameters:
 * $1 - Session ID
 * $2 - Include open quizzes (true for host)
 */
export const LEADERBOARD_SUMMARY_QUERY = `
  WITH eligible_quizzes AS (
    SELECT
      p.id,
      p.points
    FROM session.polls p
    WHERE p.session_id = $1::uuid
      AND p.is_quiz = TRUE
      AND (
        p.status = 'CLOSED'
        OR (
          $2::boolean = TRUE
          AND p.status = 'OPEN'
        )
      )
  )
  SELECT
    (
      SELECT COUNT(*)
      FROM session.session_participants sp
      WHERE sp.session_id = $1::uuid
    )::bigint AS "totalParticipants",

    COUNT(eq.id)::bigint AS "totalQuizPolls",

    COALESCE(
      SUM(eq.points),
      0
    )::bigint AS "maximumScore"

  FROM eligible_quizzes eq;
`;

/**
 * Returns ranked and paginated leaderboard entries.
 *
 * Parameters:
 * $1 - Session ID
 * $2 - Include open quizzes (true for host)
 * $3 - Page size
 * $4 - Offset
 */
export const LEADERBOARD_ENTRIES_QUERY = `
  WITH eligible_quizzes AS (
    SELECT
      p.id,
      p.points,
      p.opened_at
    FROM session.polls p
    WHERE p.session_id = $1::uuid
      AND p.is_quiz = TRUE
      AND (
        p.status = 'CLOSED'
        OR (
          $2::boolean = TRUE
          AND p.status = 'OPEN'
        )
      )
  ),

  participant_scores AS (
    SELECT
      r.participant_id,

      SUM(r.score)::bigint AS total_score,

      COUNT(r.id)::bigint AS attempted_questions,

      COUNT(r.id) FILTER (
        WHERE r.score = eq.points
          AND eq.points > 0
      )::bigint AS correct_answers,

      ROUND(
        AVG(
          EXTRACT(
            EPOCH FROM (
              r.submitted_at - eq.opened_at
            )
          ) * 1000
        ),
        2
      )::numeric AS average_response_time_ms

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
      )::bigint AS total_score,

      COALESCE(
        ps.attempted_questions,
        0
      )::bigint AS attempted_questions,

      COALESCE(
        ps.correct_answers,
        0
      )::bigint AS correct_answers,

      ps.average_response_time_ms

    FROM session.session_participants sp

    INNER JOIN auth.users u
      ON u.id = sp.participant_id

    LEFT JOIN participant_scores ps
      ON ps.participant_id = sp.participant_id

    WHERE sp.session_id = $1::uuid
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
    rank::bigint AS "rank",

    participant_id AS "participantId",

    participant_name AS "participantName",

    total_score::bigint AS "totalScore",

    attempted_questions::bigint
      AS "attemptedQuestions",

    correct_answers::bigint
      AS "correctAnswers",

    average_response_time_ms::numeric
      AS "averageResponseTimeMs"

  FROM ranked_participants

  ORDER BY
    total_score DESC,
    correct_answers DESC,
    average_response_time_ms ASC NULLS LAST,
    participant_id ASC

  LIMIT $3::integer
  OFFSET $4::integer;
`;