
const assert = require('node:assert/strict');
const path = require('node:path');
const fs = require('node:fs');
const { randomUUID } = require('node:crypto');

const servicePath = path.resolve(
  __dirname,
  '../services/response-service',
);

const { Client } = require(
  path.join(servicePath, 'node_modules/pg'),
);

const dotenv = require(
  path.join(servicePath, 'node_modules/dotenv'),
);

const {
  SESSION_ANALYTICS_SUMMARY_QUERY,
  SESSION_POLL_ANALYTICS_QUERY,
  SESSION_TOP_SCORERS_QUERY,
} = require(
  path.join(
    servicePath,
    'dist/analytics/queries/session-analytics.queries.js',
  ),
);

const {
  LEADERBOARD_SUMMARY_QUERY,
  LEADERBOARD_ENTRIES_QUERY,
} = require(
  path.join(
    servicePath,
    'dist/analytics/queries/leaderboard.queries.js',
  ),
);

// ======================================================
// BENCHMARK CONFIGURATION
// ======================================================

const PARTICIPANTS = 2000;
const POLLS = 50;
const QUIZ_POLLS = 10;

const EXPECTED_RESPONSES =
  PARTICIPANTS * POLLS;

const ITERATIONS = 20;
const WARMUP_ITERATIONS = 3;

const DATABASE_NAME =
  'live_polling_test_db';

const DATABASE_PORT = 5433;

const MEMORY_CONFIGURATIONS = [
  '4MB',
  '16MB',
];

const OUTPUT_DIRECTORY = path.resolve(
  __dirname,
  '../load-tests/results',
);

// ======================================================
// DATABASE CONNECTION
// ======================================================

function createClient() {
  const envPath = path.join(
    servicePath,
    '.env.test',
  );

  const env = fs.existsSync(envPath)
    ? dotenv.parse(
        fs.readFileSync(envPath),
      )
    : {};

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
    'Benchmark requires a local test database',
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
// STATISTICS HELPERS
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
  assert.ok(
    values.length > 0,
    'No benchmark measurements available',
  );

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

function percentageReduction(before, after) {
  if (before === 0) {
    return null;
  }

  return round(
    ((before - after) / before) * 100,
  );
}

// ======================================================
// GENERATE SYNTHETIC DATA
// ======================================================

async function seedBenchmarkData(client) {
  const hostId = randomUUID();
  const sessionId = randomUUID();
  const runId = randomUUID();

  console.log(
    '\nGenerating synthetic benchmark data...',
  );

  const start = Date.now();

  // ----------------------------------------------------
  // 1. HOST USER
  // ----------------------------------------------------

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
        'Benchmark Host',
        $2,
        'BENCHMARK_LOGIN_DISABLED',
        'HOST'
      )
    `,
    [
      hostId,
      `benchmark-host-${runId}@example.invalid`,
    ],
  );

  // ----------------------------------------------------
  // 2. PARTICIPANTS
  // ----------------------------------------------------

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
        'Benchmark Participant ' ||
          participant_number,
        'benchmark-' ||
          $1::text || '-' ||
          participant_number ||
          '@example.invalid',
        'BENCHMARK_LOGIN_DISABLED',
        'PARTICIPANT'
      FROM benchmark_participants
    `,
    [runId],
  );

  // ----------------------------------------------------
  // 3. SESSION
  // ----------------------------------------------------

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
        'Large Analytics Benchmark',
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

  // ----------------------------------------------------
  // 4. SESSION MEMBERSHIPS
  // ----------------------------------------------------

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

  // ----------------------------------------------------
  // 5. POLL IDENTIFIERS
  // ----------------------------------------------------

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

  // ----------------------------------------------------
  // 6. CREATE QUIZ POLLS
  // ----------------------------------------------------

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

  // ----------------------------------------------------
  // 7. CREATE RATING POLLS
  // ----------------------------------------------------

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

  // ----------------------------------------------------
  // 8. QUIZ OPTIONS
  // ----------------------------------------------------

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

  // ----------------------------------------------------
  // 9. GENERATE 100,000 RESPONSES
  // ----------------------------------------------------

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

  // ----------------------------------------------------
  // 10. QUIZ RESPONSE OPTIONS
  // ----------------------------------------------------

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
    `Dataset generated in ${
      Date.now() - start
    }ms`,
  );

  return sessionId;
}

// ======================================================
// UPDATE PLANNER STATISTICS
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
// TRANSACTION-LOCAL MEMORY CONFIGURATION
// ======================================================

async function configureWorkMem(
  client,
  workMem,
) {
  assert.ok(
    MEMORY_CONFIGURATIONS.includes(workMem),
    'Unsupported benchmark work_mem value',
  );

  await client.query(
    `
      SELECT set_config(
        'work_mem',
        $1,
        true
      )
    `,
    [workMem],
  );

  const result = await client.query(
    'SHOW work_mem',
  );

  const actualWorkMem =
    result.rows[0].work_mem;

  assert.equal(
    actualWorkMem,
    workMem,
  );

  console.log(
    `Transaction-local work_mem: ${actualWorkMem}`,
  );

  return actualWorkMem;
}

// ======================================================
// VERIFY DATASET INTEGRITY
// ======================================================

async function verifyDataset(
  client,
  sessionId,
) {
  const parameters = [
    sessionId,
    null,
    null,
    null,
    null,
  ];

  const summary = await client.query(
    SESSION_ANALYTICS_SUMMARY_QUERY,
    parameters,
  );

  const row = summary.rows[0];

  assert.ok(
    row,
    'Missing session analytics summary',
  );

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
    Number(
      row.eligibleResponseOpportunities,
    ),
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

  const filtered = await client.query(
    SESSION_ANALYTICS_SUMMARY_QUERY,
    [
      sessionId,
      'RATING',
      'CLOSED',
      null,
      null,
    ],
  );

  const filteredRow = filtered.rows[0];

  assert.ok(filteredRow);

  assert.equal(
    Number(filteredRow.totalPolls),
    POLLS - QUIZ_POLLS,
  );

  assert.equal(
    Number(filteredRow.totalResponses),
    (POLLS - QUIZ_POLLS) * PARTICIPANTS,
  );

  console.log(
    '\nDataset integrity verified',
  );

  console.table({
    participants: PARTICIPANTS,
    polls: POLLS,
    quizPolls: QUIZ_POLLS,
    ratingPolls: POLLS - QUIZ_POLLS,
    responses: EXPECTED_RESPONSES,
    participationRate: '100%',
  });
}

// ======================================================
// BUILD BENCHMARK QUERIES
// ======================================================

function createBenchmarkQueries(sessionId) {
  const parameters = [
    sessionId,
    null,
    null,
    null,
    null,
  ];

  return [
    {
      name: 'Session Analytics Summary',

      sql: SESSION_ANALYTICS_SUMMARY_QUERY,

      parameters,
    },

    {
      name: 'Session Poll Analytics',

      sql: SESSION_POLL_ANALYTICS_QUERY,

      parameters: [
        ...parameters,
        10,
        0,
      ],
    },

    {
      name: 'Session Top Scorers',

      sql: SESSION_TOP_SCORERS_QUERY,

      parameters: [
        ...parameters,
        5,
      ],
    },

    {
      name: 'Filtered Rating Analytics',

      sql: SESSION_ANALYTICS_SUMMARY_QUERY,

      parameters: [
        sessionId,
        'RATING',
        'CLOSED',
        null,
        null,
      ],
    },

    {
      name: 'Leaderboard Summary',

      sql: LEADERBOARD_SUMMARY_QUERY,

      parameters: [
        sessionId,
        true,
      ],
    },

    {
      name: 'Leaderboard Entries',

      sql: LEADERBOARD_ENTRIES_QUERY,

      parameters: [
        sessionId,
        true,
        10,
        0,
      ],
    },
  ];
}

// ======================================================
// EXECUTION PLAN ANALYSIS
// ======================================================

function collectPlanNodes(
  node,
  nodes = [],
) {
  nodes.push(node);

  for (const child of node.Plans || []) {
    collectPlanNodes(
      child,
      nodes,
    );
  }

  return nodes;
}

function extractSortOperations(plan) {
  const nodes = collectPlanNodes(
    plan.Plan,
  );

  return nodes
    .filter(
      (node) => node['Sort Method'],
    )
    .map((node) => ({
      nodeType: node['Node Type'],

      method: node['Sort Method'],

      spaceUsedKB:
        node['Sort Space Used'] || 0,

      spaceType:
        node['Sort Space Type'] || null,

      actualRows:
        node['Actual Rows'] || 0,

      actualLoops:
        node['Actual Loops'] || 0,
    }));
}

// ======================================================
// EXPLAIN ANALYZE BENCHMARK
// ======================================================

async function benchmark(
  client,
  name,
  sql,
  parameters,
) {
  const executionTimes = [];
  const planningTimes = [];

  const tempReadMeasurements = [];
  const tempWriteMeasurements = [];

  let lastPlan;

  for (
    let iteration = -WARMUP_ITERATIONS;
    iteration < ITERATIONS;
    iteration++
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

    const plan =
      result.rows[0]['QUERY PLAN'][0];

    if (iteration >= 0) {
      executionTimes.push(
        plan['Execution Time'],
      );

      planningTimes.push(
        plan['Planning Time'],
      );

      tempReadMeasurements.push(
        plan.Plan['Temp Read Blocks'] || 0,
      );

      tempWriteMeasurements.push(
        plan.Plan['Temp Written Blocks'] || 0,
      );

      lastPlan = plan;
    }
  }

  assert.ok(
    lastPlan,
    'Missing execution plan',
  );

  const result = {
    query: name,

    iterations: ITERATIONS,

    execution: summarize(
      executionTimes,
    ),

    planning: summarize(
      planningTimes,
    ),

    buffers: {
      sharedHitBlocks:
        lastPlan.Plan['Shared Hit Blocks'] || 0,

      sharedReadBlocks:
        lastPlan.Plan['Shared Read Blocks'] || 0,

      tempReadBlocks:
        lastPlan.Plan['Temp Read Blocks'] || 0,

      tempWrittenBlocks:
        lastPlan.Plan['Temp Written Blocks'] || 0,

      averageTempReadBlocks: round(
        tempReadMeasurements.reduce(
          (sum, value) => sum + value,
          0,
        ) / ITERATIONS,
      ),

      averageTempWrittenBlocks: round(
        tempWriteMeasurements.reduce(
          (sum, value) => sum + value,
          0,
        ) / ITERATIONS,
      ),

      maxTempWrittenBlocks:
        Math.max(...tempWriteMeasurements),
    },

    sortOperations:
      extractSortOperations(lastPlan),

    explainPlan: lastPlan,
  };

  console.log(`\n${name}`);

  console.log(
    'Execution:',
    result.execution,
  );

  console.log(
    'Buffers:',
    result.buffers,
  );

  console.log(
    'Sort operations:',
    result.sortOperations,
  );

  return result;
}

// ======================================================
// VERIFY QUERY RESULTS REMAIN UNCHANGED
// ======================================================

async function captureQueryResults(
  client,
  queries,
) {
  const results = new Map();

  for (const query of queries) {
    const result = await client.query(
      query.sql,
      query.parameters,
    );

    results.set(
      query.name,
      result.rows,
    );
  }

  return results;
}

function verifyUnchangedResults(
  baseline,
  current,
) {
  let passed = 0;

  for (const [name, rows] of baseline) {
    assert.deepEqual(
      current.get(name),
      rows,
      `Query result changed: ${name}`,
    );

    passed++;

    console.log(
      `PASS: Unchanged results - ${name}`,
    );
  }

  console.log(
    `\nResult consistency: ${passed}/${baseline.size}`,
  );

  return passed;
}

// ======================================================
// SAVE PERFORMANCE REPORT
// ======================================================

function saveReport(
  filename,
  report,
) {
  fs.mkdirSync(
    OUTPUT_DIRECTORY,
    { recursive: true },
  );

  const outputFile = path.join(
    OUTPUT_DIRECTORY,
    filename,
  );

  fs.writeFileSync(
    outputFile,
    JSON.stringify(
      report,
      null,
      2,
    ),
  );

  console.log(
    '\nReport saved:',
    outputFile,
  );

  return outputFile;
}

// ======================================================
// RUN BENCHMARK FOR MEMORY CONFIGURATION
// ======================================================

async function runMemoryBenchmark(
  client,
  queries,
  workMem,
  metadata,
) {
  console.log(
    '\n========================================',
  );

  console.log(
    `BENCHMARK CONFIGURATION: ${workMem}`,
  );

  console.log(
    '========================================',
  );

  const actualWorkMem =
    await configureWorkMem(
      client,
      workMem,
    );

  const results = [];

  for (const query of queries) {
    results.push(
      await benchmark(
        client,
        query.name,
        query.sql,
        query.parameters,
      ),
    );
  }

  const report = {
    generatedAt:
      new Date().toISOString(),

    benchmarkRunId:
      metadata.benchmarkRunId,

    sessionId:
      metadata.sessionId,

    database: DATABASE_NAME,

    databasePort: DATABASE_PORT,

    postgresVersion:
      metadata.postgresVersion,

    originalWorkMem:
      metadata.originalWorkMem,

    workMem: actualWorkMem,

    sharedBuffers:
      metadata.sharedBuffers,

    blockSize:
      metadata.blockSize,

    dataset: {
      participants: PARTICIPANTS,

      polls: POLLS,

      quizPolls: QUIZ_POLLS,

      ratingPolls:
        POLLS - QUIZ_POLLS,

      responses: EXPECTED_RESPONSES,
    },

    iterationsPerQuery: ITERATIONS,

    warmupIterations: WARMUP_ITERATIONS,

    measuredExecutions:
      results.length * ITERATIONS,

    results,
  };

  console.table(
    results.map((result) => ({
      query: result.query,

      averageMs:
        result.execution.averageMs,

      p95Ms:
        result.execution.p95Ms,

      maxMs:
        result.execution.maxMs,

      tempWrittenBlocks:
        result.buffers.tempWrittenBlocks,

      avgTempWrittenBlocks:
        result.buffers.averageTempWrittenBlocks,
    })),
  );

  return report;
}

// ======================================================
// BEFORE AND AFTER COMPARISON
// ======================================================

function compareReports(
  baseline,
  optimized,
) {
  assert.equal(
    baseline.benchmarkRunId,
    optimized.benchmarkRunId,
    'Benchmark run mismatch',
  );

  assert.equal(
    baseline.sessionId,
    optimized.sessionId,
    'Dataset mismatch',
  );

  assert.deepEqual(
    baseline.dataset,
    optimized.dataset,
  );

  return optimized.results.map(
    (current) => {
      const previous =
        baseline.results.find(
          (item) =>
            item.query === current.query,
        );

      assert.ok(
        previous,
        `Missing baseline: ${current.query}`,
      );

      return {
        query: current.query,

        beforeWorkMem:
          baseline.workMem,

        afterWorkMem:
          optimized.workMem,

        beforeAverageMs:
          previous.execution.averageMs,

        afterAverageMs:
          current.execution.averageMs,

        averageImprovementPercent:
          percentageReduction(
            previous.execution.averageMs,
            current.execution.averageMs,
          ),

        beforeP95Ms:
          previous.execution.p95Ms,

        afterP95Ms:
          current.execution.p95Ms,

        p95ImprovementPercent:
          percentageReduction(
            previous.execution.p95Ms,
            current.execution.p95Ms,
          ),

        beforeTempWrittenBlocks:
          previous.buffers.tempWrittenBlocks,

        afterTempWrittenBlocks:
          current.buffers.tempWrittenBlocks,

        beforeAverageTempWrittenBlocks:
          previous.buffers.averageTempWrittenBlocks,

        afterAverageTempWrittenBlocks:
          current.buffers.averageTempWrittenBlocks,

        beforeSortOperations:
          previous.sortOperations,

        afterSortOperations:
          current.sortOperations,
      };
    },
  );
}

// ======================================================
// MAIN
// ======================================================

async function main() {
  const client = createClient();

  let transactionStarted = false;

  let finalReports;

  await client.connect();

  try {
    // --------------------------------------------------
    // VERIFY DATABASE IDENTITY
    // --------------------------------------------------

    const identity = await client.query(`
      SELECT
        current_database() AS database,
        current_user AS username,
        current_setting('server_version') AS version,
        current_setting('work_mem') AS work_mem,
        current_setting('shared_buffers') AS shared_buffers,
        current_setting('block_size') AS block_size
    `);

    const database = identity.rows[0];

    assert.equal(
      database.database,
      DATABASE_NAME,
    );

    assert.equal(
      database.username,
      'postgres',
    );

    console.log(
      '\nVerified test database:',
      database.database,
    );

    console.log(
      'PostgreSQL version:',
      database.version,
    );

    console.log(
      'Original work_mem:',
      database.work_mem,
    );

    console.log(
      'Shared buffers:',
      database.shared_buffers,
    );

    console.log(
      'Block size:',
      database.block_size,
    );

    // --------------------------------------------------
    // CREATE ONE SHARED SYNTHETIC DATASET
    // --------------------------------------------------

    await client.query(
      'BEGIN ISOLATION LEVEL REPEATABLE READ',
    );

    transactionStarted = true;

    const sessionId =
      await seedBenchmarkData(client);

    await analyzeTables(client);

    // --------------------------------------------------
    // USE APPLICATION DATABASE PERMISSIONS
    // --------------------------------------------------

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

    console.log(
      'Verified application role: response_user',
    );

    // --------------------------------------------------
    // VERIFY DATASET
    // --------------------------------------------------

    await verifyDataset(
      client,
      sessionId,
    );

    const queries =
      createBenchmarkQueries(sessionId);

    const metadata = {
      benchmarkRunId: randomUUID(),

      sessionId,

      postgresVersion:
        database.version,

      originalWorkMem:
        database.work_mem,

      sharedBuffers:
        database.shared_buffers,

      blockSize:
        database.block_size,
    };

    // --------------------------------------------------
    // BASELINE: 4MB
    // --------------------------------------------------

    await configureWorkMem(
      client,
      '4MB',
    );

    const baselineResults =
      await captureQueryResults(
        client,
        queries,
      );

    const baselineReport =
      await runMemoryBenchmark(
        client,
        queries,
        '4MB',
        metadata,
      );

    // --------------------------------------------------
    // EXPERIMENT: 16MB
    // --------------------------------------------------

    await configureWorkMem(
      client,
      '16MB',
    );

    const optimizedResults =
      await captureQueryResults(
        client,
        queries,
      );

    const consistencyChecks =
      verifyUnchangedResults(
        baselineResults,
        optimizedResults,
      );

    const optimizedReport =
      await runMemoryBenchmark(
        client,
        queries,
        '16MB',
        metadata,
      );

    // --------------------------------------------------
    // COMPARE PERFORMANCE
    // --------------------------------------------------

    const comparison =
      compareReports(
        baselineReport,
        optimizedReport,
      );

    const comparisonReport = {
      generatedAt:
        new Date().toISOString(),

      benchmarkRunId:
        metadata.benchmarkRunId,

      sessionId,

      database: DATABASE_NAME,

      experiment:
        'Transaction-local work_mem comparison',

      baselineWorkMem: '4MB',

      experimentalWorkMem: '16MB',

      originalWorkMem:
        metadata.originalWorkMem,

      dataset:
        baselineReport.dataset,

      sameSyntheticDataset: true,

      sameTransaction: true,

      resultConsistency: {
        passed: consistencyChecks,

        total: queries.length,

        allPassed:
          consistencyChecks === queries.length,
      },

      totalMeasuredExecutions:
        baselineReport.measuredExecutions +
        optimizedReport.measuredExecutions,

      totalWarmupExecutions:
        queries.length *
        WARMUP_ITERATIONS *
        MEMORY_CONFIGURATIONS.length,

      limitations: [
        'Synthetic dataset with one dense session',
        'Sequential benchmark, not concurrent load',
        '4MB configuration executed before 16MB',
        'Cache warming and system activity may affect results',
        'EXPLAIN ANALYZE introduces instrumentation overhead',
        'Memory settings are transaction-local',
        'No production configuration was modified',
      ],

      comparison,
    };

    finalReports = {
      baselineReport,
      optimizedReport,
      comparisonReport,
    };

    console.log(
      '\n========================================',
    );

    console.log(
      'FINAL PERFORMANCE COMPARISON',
    );

    console.log(
      '========================================',
    );

    for (const item of comparison) {
      console.log(
        `\n${item.query}`,
      );

      console.log(
        `Before average: ${item.beforeAverageMs} ms`,
      );

      console.log(
        `After average: ${item.afterAverageMs} ms`,
      );

      console.log(
        `Average improvement: ${item.averageImprovementPercent}%`,
      );

      console.log(
        `Before P95: ${item.beforeP95Ms} ms`,
      );

      console.log(
        `After P95: ${item.afterP95Ms} ms`,
      );

      console.log(
        `P95 improvement: ${item.p95ImprovementPercent}%`,
      );

      console.log(
        `Before temp blocks: ${item.beforeTempWrittenBlocks}`,
      );

      console.log(
        `After temp blocks: ${item.afterTempWrittenBlocks}`,
      );
    }
  } finally {
    try {
      if (transactionStarted) {
        await client.query('ROLLBACK');

        console.log(
          '\nSynthetic data transaction rolled back',
        );

        const restored = await client.query(
          'SHOW work_mem',
        );

        console.log(
          'Restored work_mem:',
          restored.rows[0].work_mem,
        );
      }
    } finally {
      await client.end();
    }
  }

  // ----------------------------------------------------
  // SAVE REPORTS AFTER SUCCESSFUL ROLLBACK
  // ----------------------------------------------------

  assert.ok(
    finalReports,
    'Benchmark reports unavailable',
  );

  saveReport(
    'large-analytics-workmem-4MB.json',
    finalReports.baselineReport,
  );

  saveReport(
    'large-analytics-workmem-16MB.json',
    finalReports.optimizedReport,
  );

  saveReport(
    'large-analytics-workmem-comparison.json',
    finalReports.comparisonReport,
  );

  console.log(
    '\n========================================',
  );

  console.log(
    'BENCHMARK COMPLETED SUCCESSFULLY',
  );

  console.log(
    '========================================',
  );

  console.log(
    `Memory configurations: ${MEMORY_CONFIGURATIONS.length}`,
  );

  console.log(
    `Queries per configuration: ${finalReports.baselineReport.results.length}`,
  );

  console.log(
    `Total measured executions: ${finalReports.comparisonReport.totalMeasuredExecutions}`,
  );

  console.log(
    `Result consistency: ${finalReports.comparisonReport.resultConsistency.passed}/${finalReports.comparisonReport.resultConsistency.total}`,
  );

  console.log(
    'Production database configuration unchanged',
  );
}

main().catch((error) => {
  console.error(
    '\nBENCHMARK FAILED:',
    error.message,
  );

  process.exitCode = 1;
});
