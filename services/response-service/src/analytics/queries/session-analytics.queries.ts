// ======================================================
// SHARED FILTERED POLLS CTE
// ======================================================

const FILTERED_POLLS_CTE = `
  filtered_polls AS (
    SELECT
      p.id,
      p.session_id,
      p.question,
      p.type,
      p.status,
      p.position,
      p.is_quiz,
      p.points,
      p.opened_at,
      p.closed_at
    FROM session.polls p
    WHERE p.session_id = $1::uuid

      AND (
        $2::session.poll_type_enum IS NULL
        OR p.type = $2::session.poll_type_enum
      )

      AND (
        $3::session.poll_status_enum IS NULL
        OR p.status = $3::session.poll_status_enum
      )

      AND (
        $4::timestamptz IS NULL
        OR p.opened_at >= $4::timestamptz
      )

      AND (
        $5::timestamptz IS NULL
        OR p.opened_at <= $5::timestamptz
      )
  )
`;

// ======================================================
// SHARED ELIGIBLE PARTICIPANTS CTE
// ======================================================

const ELIGIBLE_PARTICIPANTS_CTE = `
  eligibility_cutoffs AS (
    SELECT DISTINCT
      session_id,

      COALESCE(
        closed_at,
        CURRENT_TIMESTAMP
      ) AS cutoff

    FROM filtered_polls

    WHERE status <> 'DRAFT'
  ),

  eligibility_counts AS (
    SELECT
      ec.session_id,

      ec.cutoff,

      (
        SELECT COUNT(*)

        FROM session.session_participants sp

        WHERE sp.session_id = ec.session_id

          AND sp.joined_at <= ec.cutoff

      ) AS total_participants

    FROM eligibility_cutoffs ec
  ),

  eligible_participants AS (
    SELECT
      fp.id AS poll_id,

      CASE
        WHEN fp.status = 'DRAFT'
          THEN 0::bigint

        ELSE COALESCE(
          ec.total_participants,
          0
        )
      END AS total_participants

    FROM filtered_polls fp

    LEFT JOIN eligibility_counts ec
      ON ec.session_id = fp.session_id

      AND ec.cutoff = COALESCE(
        fp.closed_at,
        CURRENT_TIMESTAMP
      )

      AND fp.status <> 'DRAFT'
  )
`;

// ======================================================
// QUERY 1: COMPLETE SESSION ANALYTICS SUMMARY
// ======================================================

export const SESSION_ANALYTICS_SUMMARY_QUERY = `
  WITH

  ${FILTERED_POLLS_CTE},

  ${ELIGIBLE_PARTICIPANTS_CTE},

  session_members AS (
    SELECT
      COUNT(*) AS total_participants

    FROM session.session_participants

    WHERE session_id = $1::uuid
  ),

  poll_summary AS (
    SELECT
      COUNT(*) AS total_polls,

      COUNT(*) FILTER (
        WHERE type = 'SINGLE_CHOICE'
      ) AS single_choice,

      COUNT(*) FILTER (
        WHERE type = 'MULTIPLE_CHOICE'
      ) AS multiple_choice,

      COUNT(*) FILTER (
        WHERE type = 'RATING'
      ) AS rating,

      COUNT(*) FILTER (
        WHERE type = 'SHORT_TEXT'
      ) AS short_text,

      COUNT(*) FILTER (
        WHERE status = 'DRAFT'
      ) AS draft,

      COUNT(*) FILTER (
        WHERE status = 'OPEN'
      ) AS open,

      COUNT(*) FILTER (
        WHERE status = 'CLOSED'
      ) AS closed,

      COUNT(*) FILTER (
        WHERE is_quiz = TRUE
          AND status <> 'DRAFT'
      ) AS total_quiz_polls,

      COALESCE(
        SUM(points) FILTER (
          WHERE is_quiz = TRUE
            AND status <> 'DRAFT'
        ),
        0
      )::bigint AS maximum_possible_score

    FROM filtered_polls
  ),

  opportunity_summary AS (
    SELECT
      COALESCE(
        SUM(total_participants),
        0
      )::bigint AS eligible_opportunities

    FROM eligible_participants
  ),


  response_facts AS (
    SELECT
      r.participant_id,

      r.score,

      fp.is_quiz,

      fp.points,

      CASE
        WHEN fp.opened_at IS NOT NULL
          AND r.submitted_at >= fp.opened_at

        THEN EXTRACT(
          EPOCH FROM (
            r.submitted_at - fp.opened_at
          )
        ) * 1000

        ELSE NULL

      END AS response_time_ms

    FROM response.responses r

    INNER JOIN filtered_polls fp
      ON fp.id = r.poll_id

    WHERE fp.status <> 'DRAFT'
  ),

  participant_response_summary AS (
    SELECT
      participant_id,

      COUNT(*) AS response_count,

      COUNT(response_time_ms)
        AS timed_response_count,

      MIN(response_time_ms)
        AS minimum_ms,

      MAX(response_time_ms)
        AS maximum_ms,

      SUM(response_time_ms)
        AS total_response_time_ms,

      COUNT(*) FILTER (
        WHERE is_quiz = TRUE
      ) AS quiz_response_count,

      COUNT(*) FILTER (
        WHERE is_quiz = TRUE
          AND points > 0
          AND score = points
      ) AS correct_count,

      COUNT(*) FILTER (
        WHERE is_quiz = TRUE
          AND NOT (
            points > 0
            AND score = points
          )
      ) AS incorrect_count,

      COALESCE(
        SUM(score) FILTER (
          WHERE is_quiz = TRUE
        ),
        0
      ) AS awarded_score

    FROM response_facts

    GROUP BY participant_id
  ),

  response_summary AS (
    SELECT
      COALESCE(
        SUM(response_count),
        0
      )::bigint AS total_responses,

      COUNT(*) AS active_participants,

      ROUND(
        MIN(minimum_ms),
        2
      ) AS minimum_ms,

      ROUND(
        MAX(maximum_ms),
        2
      ) AS maximum_ms,

      ROUND(
        SUM(total_response_time_ms)
        /
        NULLIF(
          SUM(timed_response_count),
          0
        ),
        2
      ) AS average_ms,

      COALESCE(
        SUM(quiz_response_count),
        0
      )::bigint AS total_quiz_responses,

      COALESCE(
        SUM(correct_count),
        0
      )::bigint AS correct_responses,

      COALESCE(
        SUM(incorrect_count),
        0
      )::bigint AS incorrect_responses,

      COALESCE(
        SUM(awarded_score),
        0
      )::bigint AS total_awarded_score,

      ROUND(
        SUM(awarded_score)::numeric
        /
        NULLIF(
          SUM(quiz_response_count),
          0
        ),
        2
      ) AS average_score_per_response

    FROM participant_response_summary
  )

  SELECT
    sm.total_participants
      AS "totalParticipants",

    rs.active_participants
      AS "activeParticipants",

    ps.total_polls
      AS "totalPolls",

    rs.total_responses
      AS "totalResponses",

    os.eligible_opportunities
      AS "eligibleResponseOpportunities",

    ps.single_choice
      AS "singleChoice",

    ps.multiple_choice
      AS "multipleChoice",

    ps.rating
      AS "rating",

    ps.short_text
      AS "shortText",

    ps.draft
      AS "draft",

    ps.open
      AS "open",

    ps.closed
      AS "closed",

    rs.minimum_ms
      AS "minimumMs",

    rs.maximum_ms
      AS "maximumMs",

    rs.average_ms
      AS "averageMs",

    ps.total_quiz_polls
      AS "totalQuizPolls",

    rs.total_quiz_responses
      AS "totalQuizResponses",

    rs.correct_responses
      AS "correctResponses",

    rs.incorrect_responses
      AS "incorrectResponses",

    ps.maximum_possible_score
      AS "maximumPossibleScore",

    rs.total_awarded_score
      AS "totalAwardedScore",

    rs.average_score_per_response
      AS "averageScorePerResponse"

  FROM session_members sm

  CROSS JOIN poll_summary ps

  CROSS JOIN opportunity_summary os

  CROSS JOIN response_summary rs
`;

// ======================================================
// QUERY 2: PAGINATED POLL-WISE ANALYTICS
// ======================================================

export const SESSION_POLL_ANALYTICS_QUERY = `
  WITH

  ${FILTERED_POLLS_CTE},

  paginated_polls AS (
    SELECT *

    FROM filtered_polls

    ORDER BY
      position ASC,
      id ASC

    LIMIT $6::integer

    OFFSET $7::integer
  ),


  page_eligibility_cutoffs AS (
    SELECT DISTINCT
      session_id,

      COALESCE(
        closed_at,
        CURRENT_TIMESTAMP
      ) AS cutoff

    FROM paginated_polls

    WHERE status <> 'DRAFT'
  ),

  page_eligibility_counts AS (
    SELECT
      ec.session_id,

      ec.cutoff,

      (
        SELECT COUNT(*)

        FROM session.session_participants sp

        WHERE sp.session_id = ec.session_id

          AND sp.joined_at <= ec.cutoff

      ) AS total_participants

    FROM page_eligibility_cutoffs ec
  ),

  poll_participants AS (
    SELECT
      pp.id AS poll_id,

      CASE
        WHEN pp.status = 'DRAFT'
          THEN 0::bigint

        ELSE COALESCE(
          ec.total_participants,
          0
        )
      END AS total_participants

    FROM paginated_polls pp

    LEFT JOIN page_eligibility_counts ec
      ON ec.session_id = pp.session_id

      AND ec.cutoff = COALESCE(
        pp.closed_at,
        CURRENT_TIMESTAMP
      )

      AND pp.status <> 'DRAFT'
  ),

  poll_responses AS (
    SELECT
      pp.id AS poll_id,

      COUNT(r.id) AS total_responses,

      ROUND(
        AVG(
          EXTRACT(
            EPOCH FROM (
              r.submitted_at - pp.opened_at
            )
          ) * 1000
        ) FILTER (
          WHERE pp.opened_at IS NOT NULL
            AND r.submitted_at >= pp.opened_at
        ),
        2
      ) AS average_response_time_ms,

      COUNT(r.id) FILTER (
        WHERE pp.is_quiz = TRUE
          AND pp.points > 0
          AND r.score = pp.points
      ) AS correct_responses

    FROM paginated_polls pp

    LEFT JOIN response.responses r
      ON r.poll_id = pp.id

      AND pp.status <> 'DRAFT'

    GROUP BY pp.id
  )

  SELECT
    pp.id AS "pollId",

    pp.question,

    pp.type,

    pp.status,

    pp.position,

    pp.is_quiz AS "isQuiz",

    COALESCE(
      pr.total_responses,
      0
    ) AS "totalResponses",

    COALESCE(
      pa.total_participants,
      0
    ) AS "totalParticipants",

    pr.average_response_time_ms
      AS "averageResponseTimeMs",

    COALESCE(
      pr.correct_responses,
      0
    ) AS "correctResponses"

  FROM paginated_polls pp

  LEFT JOIN poll_participants pa
    ON pa.poll_id = pp.id

  LEFT JOIN poll_responses pr
    ON pr.poll_id = pp.id

  ORDER BY
    pp.position ASC,
    pp.id ASC
`;

// ======================================================
// QUERY 3: FILTERED SESSION TOP SCORERS
// ======================================================

export const SESSION_TOP_SCORERS_QUERY = `
  WITH

  ${FILTERED_POLLS_CTE},

  eligible_quizzes AS (
    SELECT
      id,
      points,
      opened_at

    FROM filtered_polls

    WHERE is_quiz = TRUE

      AND status IN (
        'OPEN',
        'CLOSED'
      )
  ),

  participant_scores AS (
    SELECT
      r.participant_id,

      COALESCE(
        SUM(r.score),
        0
      )::bigint AS total_score,

      COUNT(r.id) AS attempted_questions,

      COUNT(r.id) FILTER (
        WHERE eq.points > 0
          AND r.score = eq.points
      ) AS correct_answers,

      ROUND(
        AVG(
          EXTRACT(
            EPOCH FROM (
              r.submitted_at - eq.opened_at
            )
          ) * 1000
        ) FILTER (
          WHERE eq.opened_at IS NOT NULL
            AND r.submitted_at >= eq.opened_at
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

    WHERE sp.session_id = $1::uuid

      AND EXISTS (
        SELECT 1
        FROM eligible_quizzes
      )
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

    participant_id
      AS "participantId",

    participant_name
      AS "participantName",

    total_score
      AS "totalScore",

    attempted_questions
      AS "attemptedQuestions",

    correct_answers
      AS "correctAnswers",

    average_response_time_ms
      AS "averageResponseTimeMs"

  FROM ranked_participants

  ORDER BY
    total_score DESC,

    correct_answers DESC,

    average_response_time_ms ASC NULLS LAST,

    participant_id ASC

  LIMIT $6::integer
`;