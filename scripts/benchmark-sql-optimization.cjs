const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { randomUUID } = require('node:crypto');

const root = path.resolve(__dirname, '..');

const servicePath = path.join(
  root,
  'services/response-service',
);

const { Client } = require(
  path.join(servicePath, 'node_modules/pg'),
);

const dotenv = require(
  path.join(servicePath, 'node_modules/dotenv'),
);

const originalQueries = require(
  path.join(
    root,
    'load-tests/baselines/compiled/session-analytics.baseline.js',
  ),
);

const optimizedQueries = require(
  path.join(
    servicePath,
    'dist/analytics/queries/session-analytics.queries.js',
  ),
);

// ======================================================
// CONFIGURATION
// ======================================================

const DATABASE_NAME = 'live_polling_test_db';
const DATABASE_PORT = 5433;

const PARTICIPANTS = 2000;
const POLLS = 50;
const QUIZ_POLLS = 10;

const EXPECTED_RESPONSES =
  PARTICIPANTS * POLLS;

const ITERATIONS = 20;
const WARMUP_ITERATIONS = 3;

const WORK_MEM = '4MB';

const outputDirectory = path.join(
  root,
  'load-tests/results',
);

// ======================================================
// DATABASE CONNECTION
// ======================================================

function createClient() {
  const envPath = path.join(
    servicePath,
    '.env.test',
  );

  const env = dotenv.parse(
    fs.readFileSync(envPath),
  );

  const password =
    process.env.TEST_DB_ADMIN_PASSWORD;

  assert.ok(
    password,
    'TEST_DB_ADMIN_PASSWORD is required',
  );

  const host =
    env.DB_HOST || '127.0.0.1';

  assert.ok(
    ['localhost', '127.0.0.1'].includes(host),
    'Only a local test database is permitted',
  );

  return new Client({
    host,
    port: DATABASE_PORT,
    database: DATABASE_NAME,
    user: 'postgres',
    password,
    connectionTimeoutMillis: 5000,
    statement_timeout: 120000,
  });
}

// ======================================================
// STATISTICS
// ======================================================

function round(value) {
  return Number(value.toFixed(3));
}

function percentile(values, p) {
  const sorted = [...values].sort(
    (a, b) => a - b,
  );

  return sorted[
    Math.max(
      0,
      Math.ceil(
        (p / 100) * sorted.length,
      ) - 1,
    )
  ];
}

function summarize(values) {
  assert.ok(values.length > 0);

  return {
    minMs: round(Math.min(...values)),

    maxMs: round(Math.max(...values)),

    averageMs: round(
      values.reduce(
        (sum, value) => sum + value,
        0,
      ) / values.length,
    ),

    medianMs: round(
      percentile(values, 50),
    ),

    p95Ms: round(
      percentile(values, 95),
    ),
  };
}

function improvement(before, after) {
  if (before === 0) {
    return null;
  }

  return round(
    ((before - after) / before) * 100,
  );
}

// ======================================================
// SYNTHETIC DATASET
// ======================================================

async function seedDataset(client) {
  const hostId = randomUUID();
  const sessionId = randomUUID();
  const runId = randomUUID();

  const start = Date.now();

  console.log(
    '\nGenerating synthetic dataset...',
  );

  // Host.

  await client.query(
    `
      INSERT INTO auth.users (
        id,
        name,
        email,
        password_hash,
        role
      )
      VALUES (
        $1,
        'SQL Benchmark Host',
        $2,
        'BENCHMARK_LOGIN_DISABLED',
        'HOST'
      )
    `,
    [
      hostId,
      `sql-host-${runId}@example.invalid`,
    ],
  );

  // Participant identifiers.

  await client.query(`
    CREATE TEMP TABLE benchmark_participants (
      id uuid PRIMARY KEY,
      participant_number integer NOT NULL
    )
    ON COMMIT DROP
  `);

  await client.query(
    `
      INSERT INTO benchmark_participants
      SELECT
        gen_random_uuid(),
        generate_series(1, $1::integer)
    `,
    [PARTICIPANTS],
  );

  // Participant users.

  await client.query(
    `
      INSERT INTO auth.users (
        id,
        name,
        email,
        password_hash,
        role
      )
      SELECT
        id,
        'SQL Benchmark Participant ' ||
          participant_number,

        'sql-benchmark-' ||
          $1::text || '-' ||
          participant_number ||
          '@example.invalid',

        'BENCHMARK_LOGIN_DISABLED',
        'PARTICIPANT'

      FROM benchmark_participants
    `,
    [runId],
  );

  // Session.

  await client.query(
    `
      INSERT INTO session.sessions (
        id,
        host_id,
        title,
        join_code,
        status,
        started_at,
        ended_at
      )
      VALUES (
        $1,
        $2,
        'SQL Optimization Benchmark',
        $3,
        'ENDED',
        CURRENT_TIMESTAMP - INTERVAL '2 hours',
        CURRENT_TIMESTAMP - INTERVAL '10 minutes'
      )
    `,
    [
      sessionId,
      hostId,
      runId
        .replace(/-/g, '')
        .slice(0, 6)
        .toUpperCase(),
    ],
  );

  // Session memberships.

  await client.query(
    `
      INSERT INTO session.session_participants (
        id,
        session_id,
        participant_id,
        joined_at
      )
      SELECT
        gen_random_uuid(),
        $1,
        id,
        CURRENT_TIMESTAMP - INTERVAL '2 hours'

      FROM benchmark_participants
    `,
    [sessionId],
  );

  // Poll identifiers.

  await client.query(`
    CREATE TEMP TABLE benchmark_polls (
      id uuid PRIMARY KEY,
      poll_number integer NOT NULL
    )
    ON COMMIT DROP
  `);

  await client.query(
    `
      INSERT INTO benchmark_polls
      SELECT
        gen_random_uuid(),
        generate_series(1, $1::integer)
    `,
    [POLLS],
  );

  // Quiz polls.

  await client.query(
    `
      INSERT INTO session.polls (
        id,
        session_id,
        question,
        type,
        status,
        is_quiz,
        points,
        position,
        opened_at,
        closed_at
      )
      SELECT
        id,
        $1,
        'Benchmark Quiz ' || poll_number,
        'SINGLE_CHOICE',
        'CLOSED',
        true,
        10,
        poll_number,
        CURRENT_TIMESTAMP - INTERVAL '1 hour',
        CURRENT_TIMESTAMP - INTERVAL '30 minutes'

      FROM benchmark_polls

      WHERE poll_number <= $2
    `,
    [sessionId, QUIZ_POLLS],
  );

  // Rating polls.

  await client.query(
    `
      INSERT INTO session.polls (
        id,
        session_id,
        question,
        type,
        status,
        is_quiz,
        points,
        position,
        rating_min,
        rating_max,
        opened_at,
        closed_at
      )
      SELECT
        id,
        $1,
        'Benchmark Rating ' || poll_number,
        'RATING',
        'CLOSED',
        false,
        0,
        poll_number,
        1,
        5,
        CURRENT_TIMESTAMP - INTERVAL '1 hour',
        CURRENT_TIMESTAMP - INTERVAL '30 minutes'

      FROM benchmark_polls

      WHERE poll_number > $2
    `,
    [sessionId, QUIZ_POLLS],
  );

  // Quiz options.

  await client.query(
    `
      INSERT INTO session.options (
        id,
        poll_id,
        text,
        is_correct,
        position
      )
      SELECT
        gen_random_uuid(),
        bp.id,

        CASE
          WHEN choice = 1
            THEN 'Correct Answer'
          ELSE 'Incorrect Answer'
        END,

        choice = 1,
        choice

      FROM benchmark_polls bp

      CROSS JOIN generate_series(1, 2) choice

      WHERE bp.poll_number <= $1
    `,
    [QUIZ_POLLS],
  );

  // Responses.

  await client.query(
    `
      INSERT INTO response.responses (
        id,
        event_id,
        poll_id,
        participant_id,
        rating_value,
        score,
        submitted_at,
        processed_at
      )
      SELECT
        gen_random_uuid(),
        gen_random_uuid(),
        bp.id,
        participant.id,

        CASE
          WHEN bp.poll_number > $1
          THEN (
            participant.participant_number % 5
          ) + 1
          ELSE NULL
        END,

        CASE
          WHEN bp.poll_number <= $1
            AND (
              participant.participant_number +
              bp.poll_number
            ) % 3 <> 0
          THEN 10
          ELSE 0
        END,

        CURRENT_TIMESTAMP -
          INTERVAL '1 hour' +
          (
            (
              participant.participant_number % 600
            ) + 1
          ) * INTERVAL '1 second',

        CURRENT_TIMESTAMP -
          INTERVAL '20 minutes'

      FROM benchmark_polls bp

      CROSS JOIN benchmark_participants participant
    `,
    [QUIZ_POLLS],
  );

  // Response options.

  await client.query(
    `
      INSERT INTO response.response_options (
        response_id,
        option_id
      )
      SELECT
        r.id,
        o.id

      FROM response.responses r

      JOIN benchmark_polls bp
        ON bp.id = r.poll_id

      JOIN session.options o
        ON o.poll_id = r.poll_id

      WHERE bp.poll_number <= $1

        AND o.is_correct = (r.score = 10)
    `,
    [QUIZ_POLLS],
  );

  console.log(
    `Dataset generated in ${Date.now() - start}ms`,
  );

  return sessionId;
}

// ======================================================
// REFRESH PLANNER STATISTICS
// ======================================================

async function analyzeTables(client) {
  const tables = [
    'auth.users',
    'session.sessions',
    'session.polls',
    'session.options',
    'session.session_participants',
    'response.responses',
    'response.response_options',
  ];

  for (const table of tables) {
    await client.query(
      `ANALYZE ${table}`,
    );
  }

  console.log(
    'Planner statistics refreshed',
  );
}

// ======================================================
// VERIFY DATASET
// ======================================================

async function verifyDataset(
  client,
  sessionId,
) {
  const result = await client.query(
    originalQueries.SESSION_ANALYTICS_SUMMARY_QUERY,
    [
      sessionId,
      null,
      null,
      null,
      null,
    ],
  );

  const row = result.rows[0];

  assert.ok(row);

  assert.equal(
    Number(row.totalParticipants),
    PARTICIPANTS,
  );

  assert.equal(
    Number(row.totalPolls),
    POLLS,
  );

  assert.equal(
    Number(row.totalResponses),
    EXPECTED_RESPONSES,
  );

  assert.equal(
    Number(row.eligibleResponseOpportunities),
    EXPECTED_RESPONSES,
  );

  assert.equal(
    Number(row.totalQuizPolls),
    QUIZ_POLLS,
  );

  assert.equal(
    Number(row.totalQuizResponses),
    QUIZ_POLLS * PARTICIPANTS,
  );

  console.log(
    'PASS: Dataset integrity verified',
  );
}

// ======================================================
// BENCHMARK SCENARIOS
// ======================================================

function createScenarios(sessionId) {
  const base = [
    sessionId,
    null,
    null,
    null,
    null,
  ];

  return [
    {
      name: 'Session Analytics Summary',

      key: 'SESSION_ANALYTICS_SUMMARY_QUERY',

      parameters: base,
    },

    {
      name: 'Filtered Rating Analytics',

      key: 'SESSION_ANALYTICS_SUMMARY_QUERY',

      parameters: [
        sessionId,
        'RATING',
        'CLOSED',
        null,
        null,
      ],
    },

    {
      name: 'Filtered Quiz Analytics',

      key: 'SESSION_ANALYTICS_SUMMARY_QUERY',

      parameters: [
        sessionId,
        'SINGLE_CHOICE',
        'CLOSED',
        null,
        null,
      ],
    },

    {
      name: 'Session Poll Analytics',

      key: 'SESSION_POLL_ANALYTICS_QUERY',

      parameters: [
        ...base,
        10,
        0,
      ],
    },

    {
      name: 'Session Poll Analytics Page 2',

      key: 'SESSION_POLL_ANALYTICS_QUERY',

      parameters: [
        ...base,
        10,
        10,
      ],
    },

    {
      name: 'Session Top Scorers',

      key: 'SESSION_TOP_SCORERS_QUERY',

      parameters: [
        ...base,
        5,
      ],
    },
  ];
}

// ======================================================
// NORMALIZE QUERY RESULTS
// ======================================================

function normalizeRows(rows) {
  const numericFields = new Set([
    'minimumMs',
    'maximumMs',
    'averageMs',
    'averageScorePerResponse',
    'averageResponseTimeMs',
  ]);

  return rows.map((row) => {
    const normalized = {};

    for (const [key, value] of Object.entries(row)) {
      if (
        numericFields.has(key) &&
        value !== null
      ) {
        const number = Number(value);

        assert.ok(
          Number.isFinite(number),
          `Invalid numeric value: ${key}`,
        );

        normalized[key] = number;
      } else {
        normalized[key] = value;
      }
    }

    return normalized;
  });
}

// ======================================================
// VERIFY ORIGINAL AND OPTIMIZED RESULTS
// ======================================================

async function verifyScenario(
  client,
  scenario,
) {
  const originalSql =
    originalQueries[scenario.key];

  const optimizedSql =
    optimizedQueries[scenario.key];

  assert.equal(
    typeof originalSql,
    'string',
  );

  assert.equal(
    typeof optimizedSql,
    'string',
  );

  assert.notEqual(
    originalSql,
    optimizedSql,
    `Query was not changed: ${scenario.key}`,
  );

  const before = await client.query(
    originalSql,
    scenario.parameters,
  );

  const after = await client.query(
    optimizedSql,
    scenario.parameters,
  );

  assert.deepEqual(
    before.fields.map(
      (field) => field.name,
    ),

    after.fields.map(
      (field) => field.name,
    ),

    `Response fields changed: ${scenario.name}`,
  );

  assert.deepEqual(
    normalizeRows(after.rows),

    normalizeRows(before.rows),

    `Query results changed: ${scenario.name}`,
  );

  console.log(
    `PASS: Identical results - ${scenario.name}`,
  );
}

// ======================================================
// ADDITIONAL EDGE CASE VERIFICATION
// ======================================================

async function verifyEdgeCases(
  client,
  sessionId,
) {
  const scenarios = [
    {
      name: 'No matching polls',

      key: 'SESSION_ANALYTICS_SUMMARY_QUERY',

      parameters: [
        sessionId,
        'SHORT_TEXT',
        null,
        null,
        null,
      ],
    },

    {
      name: 'Draft poll filter',

      key: 'SESSION_ANALYTICS_SUMMARY_QUERY',

      parameters: [
        sessionId,
        null,
        'DRAFT',
        null,
        null,
      ],
    },

    {
      name: 'Future date filter',

      key: 'SESSION_ANALYTICS_SUMMARY_QUERY',

      parameters: [
        sessionId,
        null,
        null,
        '2099-01-01T00:00:00Z',
        null,
      ],
    },

    {
      name: 'Historical date filter',

      key: 'SESSION_ANALYTICS_SUMMARY_QUERY',

      parameters: [
        sessionId,
        null,
        null,
        null,
        '2000-01-01T00:00:00Z',
      ],
    },

    {
      name: 'Pagination beyond last page',

      key: 'SESSION_POLL_ANALYTICS_QUERY',

      parameters: [
        sessionId,
        null,
        null,
        null,
        null,
        10,
        1000,
      ],
    },

    {
      name: 'Top scorers without quiz polls',

      key: 'SESSION_TOP_SCORERS_QUERY',

      parameters: [
        sessionId,
        'RATING',
        null,
        null,
        null,
        5,
      ],
    },
  ];

  for (const scenario of scenarios) {
    await verifyScenario(
      client,
      scenario,
    );
  }

  return scenarios.length;
}

// ======================================================
// EXECUTION PLAN
// ======================================================

async function executeExplain(
  client,
  sql,
  parameters,
) {
  const result = await client.query(
    `
      EXPLAIN (
        ANALYZE,
        BUFFERS,
        FORMAT JSON
      )
      ${sql.trim().replace(/;$/, '')}
    `,
    parameters,
  );

  return result.rows[0]['QUERY PLAN'][0];
}

function createMeasurements() {
  return {
    execution: [],
    planning: [],
    tempRead: [],
    tempWritten: [],
    lastPlan: null,
  };
}

function recordMeasurement(
  measurements,
  plan,
) {
  measurements.execution.push(
    plan['Execution Time'],
  );

  measurements.planning.push(
    plan['Planning Time'],
  );

  measurements.tempRead.push(
    plan.Plan['Temp Read Blocks'] || 0,
  );

  measurements.tempWritten.push(
    plan.Plan['Temp Written Blocks'] || 0,
  );

  measurements.lastPlan = plan;
}

function collectPlanNodes(
  node,
  result = [],
) {
  result.push(node);

  for (const child of node.Plans || []) {
    collectPlanNodes(
      child,
      result,
    );
  }

  return result;
}

function summarizeMeasurements(
  measurements,
) {
  const plan =
    measurements.lastPlan;

  const nodes =
    collectPlanNodes(plan.Plan);

  return {
    execution: summarize(
      measurements.execution,
    ),

    planning: summarize(
      measurements.planning,
    ),

    buffers: {
      sharedHitBlocks:
        plan.Plan['Shared Hit Blocks'] || 0,

      sharedReadBlocks:
        plan.Plan['Shared Read Blocks'] || 0,

      averageTempReadBlocks: round(
        measurements.tempRead.reduce(
          (sum, value) => sum + value,
          0,
        ) / measurements.tempRead.length,
      ),

      averageTempWrittenBlocks: round(
        measurements.tempWritten.reduce(
          (sum, value) => sum + value,
          0,
        ) / measurements.tempWritten.length,
      ),

      maxTempWrittenBlocks:
        Math.max(
          ...measurements.tempWritten,
        ),
    },

    sortOperations: nodes
      .filter(
        (node) => node['Sort Method'],
      )
      .map((node) => ({
        method: node['Sort Method'],

        spaceType:
          node['Sort Space Type'] || null,

        spaceUsedKB:
          node['Sort Space Used'] || 0,

        actualRows:
          node['Actual Rows'] || 0,
      })),

    aggregateOperations: nodes
      .filter(
        (node) =>
          node['Node Type'] === 'Aggregate',
      )
      .map((node) => ({
        strategy:
          node.Strategy || null,

        actualRows:
          node['Actual Rows'] || 0,

        estimatedRows:
          node['Plan Rows'] || 0,

        hashBatches:
          node['HashAgg Batches'] || null,

        peakMemoryUsageKB:
          node['Peak Memory Usage'] || null,

        diskUsageKB:
          node['Disk Usage'] || 0,
      })),

    explainPlan: plan,
  };
}

// ======================================================
// PAIRED BENCHMARK
// ======================================================

async function benchmarkScenario(
  client,
  scenario,
) {
  const originalSql =
    originalQueries[scenario.key];

  const optimizedSql =
    optimizedQueries[scenario.key];

  const original =
    createMeasurements();

  const optimized =
    createMeasurements();

  console.log(
    `\nBenchmarking: ${scenario.name}`,
  );

  // Alternate execution order to reduce
  // systematic cache-warming bias.

  for (
    let iteration = -WARMUP_ITERATIONS;
    iteration < ITERATIONS;
    iteration++
  ) {
    const originalFirst =
      iteration % 2 === 0;

    const order = originalFirst
      ? [
          [originalSql, original],
          [optimizedSql, optimized],
        ]
      : [
          [optimizedSql, optimized],
          [originalSql, original],
        ];

    for (const [sql, measurements] of order) {
      const plan = await executeExplain(
        client,
        sql,
        scenario.parameters,
      );

      if (iteration >= 0) {
        recordMeasurement(
          measurements,
          plan,
        );
      }
    }
  }

  const before =
    summarizeMeasurements(original);

  const after =
    summarizeMeasurements(optimized);

  const comparison = {
    query: scenario.name,

    beforeAverageMs:
      before.execution.averageMs,

    afterAverageMs:
      after.execution.averageMs,

    averageImprovementPercent:
      improvement(
        before.execution.averageMs,
        after.execution.averageMs,
      ),

    beforeP95Ms:
      before.execution.p95Ms,

    afterP95Ms:
      after.execution.p95Ms,

    p95ImprovementPercent:
      improvement(
        before.execution.p95Ms,
        after.execution.p95Ms,
      ),

    beforeTempWrittenBlocks:
      before.buffers.averageTempWrittenBlocks,

    afterTempWrittenBlocks:
      after.buffers.averageTempWrittenBlocks,
  };

  console.log(
    'Original average:',
    comparison.beforeAverageMs,
    'ms',
  );

  console.log(
    'Optimized average:',
    comparison.afterAverageMs,
    'ms',
  );

  console.log(
    'Average improvement:',
    comparison.averageImprovementPercent,
    '%',
  );

  console.log(
    'P95 improvement:',
    comparison.p95ImprovementPercent,
    '%',
  );

  return {
    query: scenario.name,
    original: before,
    optimized: after,
    comparison,
  };
}

// ======================================================
// MAIN
// ======================================================

async function main() {
  const client = createClient();

  let transactionStarted = false;
  let report;

  await client.connect();

  try {
    const identity = await client.query(`
      SELECT
        current_database() AS database,
        current_user AS username,
        current_setting('server_version') AS version,
        current_setting('work_mem') AS work_mem,
        current_setting('block_size') AS block_size,
        current_setting('shared_buffers') AS shared_buffers
    `);

    const database =
      identity.rows[0];

    assert.equal(
      database.database,
      DATABASE_NAME,
    );

    assert.equal(
      database.username,
      'postgres',
    );

    console.log(
      'Verified database:',
      database.database,
    );

    console.log(
      'PostgreSQL version:',
      database.version,
    );

    await client.query(
      'BEGIN ISOLATION LEVEL REPEATABLE READ',
    );

    transactionStarted = true;

    const sessionId =
      await seedDataset(client);

    await analyzeTables(client);

    await client.query(
      'SET LOCAL ROLE response_user',
    );

    const role = await client.query(
      'SELECT current_user AS username',
    );

    assert.equal(
      role.rows[0].username,
      'response_user',
    );

    await client.query(
      `
        SELECT set_config(
          'work_mem',
          $1,
          true
        )
      `,
      [WORK_MEM],
    );

    const memory = await client.query(
      'SHOW work_mem',
    );

    assert.equal(
      memory.rows[0].work_mem,
      WORK_MEM,
    );

    console.log(
      'Verified application role: response_user',
    );

    console.log(
      'Fixed work_mem:',
      WORK_MEM,
    );

    await verifyDataset(
      client,
      sessionId,
    );

    const scenarios =
      createScenarios(sessionId);

    // Verify correctness before performance.

    console.log(
      '\nVERIFYING QUERY EQUIVALENCE',
    );

    for (const scenario of scenarios) {
      await verifyScenario(
        client,
        scenario,
      );
    }

    const edgeCaseChecks =
      await verifyEdgeCases(
        client,
        sessionId,
      );

    const consistencyChecks =
      scenarios.length + edgeCaseChecks;

    console.log(
      `Result consistency: ${consistencyChecks}/${consistencyChecks}`,
    );

    // Performance measurements.

    const results = [];

    for (const scenario of scenarios) {
      results.push(
        await benchmarkScenario(
          client,
          scenario,
        ),
      );
    }

    const comparison = results.map(
      (result) => result.comparison,
    );

    report = {
      generatedAt:
        new Date().toISOString(),

      benchmarkRunId:
        randomUUID(),

      database: DATABASE_NAME,

      postgresVersion:
        database.version,

      originalWorkMem:
        database.work_mem,

      benchmarkWorkMem:
        WORK_MEM,

      sharedBuffers:
        database.shared_buffers,

      blockSize:
        database.block_size,

      dataset: {
        participants: PARTICIPANTS,

        polls: POLLS,

        quizPolls: QUIZ_POLLS,

        ratingPolls:
          POLLS - QUIZ_POLLS,

        responses:
          EXPECTED_RESPONSES,
      },

      sameDataset: true,

      sameTransaction: true,

      executionOrder:
        'Alternating original and optimized',

      iterationsPerVersion:
        ITERATIONS,

      warmupIterationsPerVersion:
        WARMUP_ITERATIONS,

      measuredExecutions:
        scenarios.length * ITERATIONS * 2,

      warmupExecutions:
        scenarios.length *
        WARMUP_ITERATIONS *
        2,

      resultConsistency: {
        passed: consistencyChecks,

        total: consistencyChecks,

        allPassed: true,
      },

      limitations: [
        'Synthetic single-session workload',
        'All benchmark polls share a closing timestamp',
        'Full participant response coverage',
        'Sequential execution, not concurrent load',
        'EXPLAIN ANALYZE instrumentation overhead',
        'Cache and background activity may affect latency',
        'No production database settings changed',
      ],

      comparison,

      results,
    };

    console.log(
      '\nFINAL SQL OPTIMIZATION COMPARISON',
    );

    for (const item of comparison) {
      console.log(
        '\n' + item.query,
      );

      console.log(
        `Average: ${item.beforeAverageMs} -> ${item.afterAverageMs} ms`,
      );

      console.log(
        `P95: ${item.beforeP95Ms} -> ${item.afterP95Ms} ms`,
      );

      console.log(
        `Improvement: ${item.averageImprovementPercent}%`,
      );

      console.log(
        `Temp blocks: ${item.beforeTempWrittenBlocks} -> ${item.afterTempWrittenBlocks}`,
      );
    }
  } finally {
    try {
      if (transactionStarted) {
        await client.query(
          'ROLLBACK',
        );

        console.log(
          '\nSynthetic dataset rolled back',
        );
      }
    } finally {
      await client.end();
    }
  }

  assert.ok(
    report,
    'Benchmark report unavailable',
  );

  fs.mkdirSync(
    outputDirectory,
    { recursive: true },
  );

  const outputFile = path.join(
    outputDirectory,
    'sql-optimization-comparison.json',
  );

  fs.writeFileSync(
    outputFile,

    JSON.stringify(
      report,
      null,
      2,
    ),

    'utf8',
  );

  console.log(
    '\nReport saved:',
    outputFile,
  );

  console.log(
    '\n========================================',
  );

  console.log(
    'SQL OPTIMIZATION BENCHMARK COMPLETED',
  );

  console.log(
    '========================================',
  );

  console.log(
    `Measured executions: ${report.measuredExecutions}`,
  );

  console.log(
    `Result consistency: ${report.resultConsistency.passed}/${report.resultConsistency.total}`,
  );

  console.log(
    'Production configuration unchanged',
  );
}

main().catch((error) => {
  console.error(
    '\nBENCHMARK FAILED:',
    error.message,
  );

  process.exitCode = 1;
});