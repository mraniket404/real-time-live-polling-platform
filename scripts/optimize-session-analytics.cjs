const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');

const root = path.resolve(__dirname, '..');

const sourcePath = path.join(
  root,
  'services/response-service/src/analytics/queries/session-analytics.queries.ts',
);

const baselinePath = path.join(
  root,
  'load-tests/baselines/session-analytics.baseline.ts',
);

assert.ok(
  fs.existsSync(baselinePath),
  'Create the original SQL baseline first',
);

let source = fs.readFileSync(
  baselinePath,
  'utf8',
).replace(/\r\n/g, '\n');

function replaceOnce(
  original,
  replacement,
  description,
) {
  const first = source.indexOf(original);

  assert.ok(
    first !== -1,
    `Original SQL not found: ${description}`,
  );

  assert.equal(
    source.indexOf(
      original,
      first + original.length,
    ),
    -1,
    `Multiple matches: ${description}`,
  );

  source = source.replace(
    original,
    replacement,
  );

  console.log(`PASS: ${description}`);
}

// ======================================================
// OPTIMIZATION 1: NATIVE ENUM FILTERS
// ======================================================

replaceOnce(
  `$2::text IS NULL
        OR p.type::text = $2::text`,

  `$2::session.poll_type_enum IS NULL
        OR p.type = $2::session.poll_type_enum`,

  'Native poll type enum comparison',
);

replaceOnce(
  `$3::text IS NULL
        OR p.status::text = $3::text`,

  `$3::session.poll_status_enum IS NULL
        OR p.status = $3::session.poll_status_enum`,

  'Native poll status enum comparison',
);

// ======================================================
// OPTIMIZATION 2: REUSABLE PARTICIPANT ELIGIBILITY
// ======================================================

const eligibleStart = source.indexOf(
  'const ELIGIBLE_PARTICIPANTS_CTE = `',
);

assert.ok(
  eligibleStart !== -1,
  'Eligible participants CTE not found',
);

const eligibleEnd = source.indexOf(
  '`;',
  eligibleStart + 1,
);

assert.ok(
  eligibleEnd !== -1,
  'Eligible participants CTE end not found',
);

const optimizedEligibility = `
const ELIGIBLE_PARTICIPANTS_CTE = \`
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
\`;`.trim();

source =
  source.slice(0, eligibleStart) +
  optimizedEligibility +
  source.slice(eligibleEnd + 2);

console.log(
  'PASS: Reusable session participant eligibility',
);

// ======================================================
// OPTIMIZATION 3: PARTICIPANT-LEVEL RESPONSE AGGREGATION
// ======================================================

const responseStart = source.indexOf(
  '  response_summary AS (',
);

assert.ok(
  responseStart !== -1,
  'Response summary CTE not found',
);

const responseEnd = source.indexOf(
  '\n\n  SELECT\n    sm.total_participants',
  responseStart,
);

assert.ok(
  responseEnd !== -1,
  'Response summary CTE end not found',
);

const optimizedResponseSummary = `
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
  )`;

source =
  source.slice(0, responseStart) +
  optimizedResponseSummary +
  source.slice(responseEnd);

console.log(
  'PASS: Participant-level response aggregation',
);

// ======================================================
// OPTIMIZATION 4: PAGINATED POLL ELIGIBILITY
// ======================================================

const pollStart = source.indexOf(
  '  poll_participants AS (',
);

assert.ok(
  pollStart !== -1,
  'Poll participants CTE not found',
);

const pollEnd = source.indexOf(
  '\n\n  poll_responses AS (',
  pollStart,
);

assert.ok(
  pollEnd !== -1,
  'Poll participants CTE end not found',
);

const optimizedPollParticipants = `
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
  ),`;

source =
  source.slice(0, pollStart) +
  optimizedPollParticipants +
  source.slice(pollEnd);

console.log(
  'PASS: Paginated poll eligibility optimization',
);

// ======================================================
// VALIDATE EXPORTED QUERY CONTRACTS
// ======================================================

const expectedExports = [
  'SESSION_ANALYTICS_SUMMARY_QUERY',
  'SESSION_POLL_ANALYTICS_QUERY',
  'SESSION_TOP_SCORERS_QUERY',
];

for (const name of expectedExports) {
  assert.ok(
    source.includes(`export const ${name}`),
    `Missing query export: ${name}`,
  );
}

const baseline = fs.readFileSync(
  baselinePath,
  'utf8',
);

function extractAliases(sql) {
  return [
    ...sql.matchAll(
      /\bAS\s+"([^"]+)"/gi,
    ),
  ].map((match) => match[1]);
}

assert.deepEqual(
  extractAliases(source),
  extractAliases(baseline),
  'SQL response aliases changed',
);

console.log(
  'PASS: All response aliases preserved',
);

// ======================================================
// SAVE COMPLETE UPDATED SQL SOURCE
// ======================================================

fs.writeFileSync(
  sourcePath,
  source,
  'utf8',
);

console.log(
  '\n========================================',
);

console.log(
  'SESSION ANALYTICS SQL UPDATED',
);

console.log(
  '========================================',
);

console.log(
  'Original baseline:',
  baselinePath,
);

console.log(
  'Updated source:',
  sourcePath,
);

console.log(
  'No database schema changes performed',
);

console.log(
  'No new indexes created',
);

console.log(
  'No production memory configuration changed',
);