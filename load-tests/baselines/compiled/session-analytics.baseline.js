"use strict";
// ======================================================
// SHARED FILTERED POLLS CTE
// ======================================================
Object.defineProperty(exports, "__esModule", { value: true });
exports.SESSION_TOP_SCORERS_QUERY = exports.SESSION_POLL_ANALYTICS_QUERY = exports.SESSION_ANALYTICS_SUMMARY_QUERY = void 0;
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
        $2::text IS NULL
        OR p.type::text = $2::text
      )

      AND (
        $3::text IS NULL
        OR p.status::text = $3::text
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
  eligible_participants AS (
    SELECT
      fp.id AS poll_id,

      CASE
        WHEN fp.status = 'DRAFT'
          THEN 0::bigint

        ELSE COUNT(sp.participant_id)
      END AS total_participants

    FROM filtered_polls fp

    LEFT JOIN session.session_participants sp
      ON sp.session_id = fp.session_id

      AND fp.status <> 'DRAFT'

      AND sp.joined_at <= COALESCE(
        fp.closed_at,
        CURRENT_TIMESTAMP
      )

    GROUP BY
      fp.id,
      fp.status
  )
`;
// ======================================================
// QUERY 1: COMPLETE SESSION ANALYTICS SUMMARY
// ======================================================
exports.SESSION_ANALYTICS_SUMMARY_QUERY = `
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

  response_summary AS (
    SELECT
      COUNT(r.id) AS total_responses,

      COUNT(
        DISTINCT r.participant_id
      ) AS active_participants,

      ROUND(
        MIN(
          EXTRACT(
            EPOCH FROM (
              r.submitted_at - fp.opened_at
            )
          ) * 1000
        ) FILTER (
          WHERE fp.opened_at IS NOT NULL
            AND r.submitted_at >= fp.opened_at
        ),
        2
      ) AS minimum_ms,

      ROUND(
        MAX(
          EXTRACT(
            EPOCH FROM (
              r.submitted_at - fp.opened_at
            )
          ) * 1000
        ) FILTER (
          WHERE fp.opened_at IS NOT NULL
            AND r.submitted_at >= fp.opened_at
        ),
        2
      ) AS maximum_ms,

      ROUND(
        AVG(
          EXTRACT(
            EPOCH FROM (
              r.submitted_at - fp.opened_at
            )
          ) * 1000
        ) FILTER (
          WHERE fp.opened_at IS NOT NULL
            AND r.submitted_at >= fp.opened_at
        ),
        2
      ) AS average_ms,

      COUNT(r.id) FILTER (
        WHERE fp.is_quiz = TRUE
      ) AS total_quiz_responses,

      COUNT(r.id) FILTER (
        WHERE fp.is_quiz = TRUE
          AND fp.points > 0
          AND r.score = fp.points
      ) AS correct_responses,

      COUNT(r.id) FILTER (
        WHERE fp.is_quiz = TRUE
          AND NOT (
            fp.points > 0
            AND r.score = fp.points
          )
      ) AS incorrect_responses,

      COALESCE(
        SUM(r.score) FILTER (
          WHERE fp.is_quiz = TRUE
        ),
        0
      )::bigint AS total_awarded_score,

      ROUND(
        AVG(r.score) FILTER (
          WHERE fp.is_quiz = TRUE
        ),
        2
      ) AS average_score_per_response

    FROM response.responses r

    INNER JOIN filtered_polls fp
      ON fp.id = r.poll_id

    WHERE fp.status <> 'DRAFT'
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
exports.SESSION_POLL_ANALYTICS_QUERY = `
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

  poll_participants AS (
    SELECT
      pp.id AS poll_id,

      CASE
        WHEN pp.status = 'DRAFT'
          THEN 0::bigint

        ELSE COUNT(sp.participant_id)
      END AS total_participants

    FROM paginated_polls pp

    LEFT JOIN session.session_participants sp
      ON sp.session_id = pp.session_id

      AND pp.status <> 'DRAFT'

      AND sp.joined_at <= COALESCE(
        pp.closed_at,
        CURRENT_TIMESTAMP
      )

    GROUP BY
      pp.id,
      pp.status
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
exports.SESSION_TOP_SCORERS_QUERY = `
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
