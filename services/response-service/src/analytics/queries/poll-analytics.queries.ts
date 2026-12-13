export const POLL_RESPONSE_TIME_QUERY = `
  SELECT
    ROUND(
      MIN(
        EXTRACT(
          EPOCH FROM (
            r.submitted_at - p.opened_at
          )
        ) * 1000
      ),
      2
    ) AS "minimumMs",

    ROUND(
      MAX(
        EXTRACT(
          EPOCH FROM (
            r.submitted_at - p.opened_at
          )
        ) * 1000
      ),
      2
    ) AS "maximumMs",

    ROUND(
      AVG(
        EXTRACT(
          EPOCH FROM (
            r.submitted_at - p.opened_at
          )
        ) * 1000
      ),
      2
    ) AS "averageMs"

  FROM response.responses r

  INNER JOIN session.polls p
    ON p.id = r.poll_id

  WHERE r.poll_id = $1::uuid

    AND p.opened_at IS NOT NULL

    AND r.submitted_at >= p.opened_at
`;

export const POLL_QUIZ_STATISTICS_QUERY = `
  SELECT
    COUNT(*) FILTER (
      WHERE r.score = p.points
        AND p.points > 0
    ) AS "correctResponses",

    COUNT(*) FILTER (
      WHERE NOT (
        r.score = p.points
        AND p.points > 0
      )
    ) AS "incorrectResponses",

    ROUND(
      AVG(r.score),
      2
    ) AS "averageScore",

    MIN(r.score)::bigint AS "minimumScore",

    MAX(r.score)::bigint AS "maximumScore",

    COALESCE(
      SUM(r.score),
      0
    )::bigint AS "totalScore"

  FROM response.responses r

  INNER JOIN session.polls p
    ON p.id = r.poll_id

  WHERE r.poll_id = $1::uuid

    AND p.is_quiz = TRUE
`;

export const POLL_SHORT_TEXT_STATISTICS_QUERY = `
  SELECT
    COUNT(r.text_answer) AS "totalAnswers",

    MIN(
      CHAR_LENGTH(r.text_answer)
    )::bigint AS "minimumLength",

    MAX(
      CHAR_LENGTH(r.text_answer)
    )::bigint AS "maximumLength",

    ROUND(
      AVG(
        CHAR_LENGTH(r.text_answer)
      ),
      2
    ) AS "averageLength"

  FROM response.responses r

  WHERE r.poll_id = $1::uuid

    AND r.text_answer IS NOT NULL
`;