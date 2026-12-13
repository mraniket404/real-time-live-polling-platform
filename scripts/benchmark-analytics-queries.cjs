const assert = require('node:assert/strict');
const path = require('node:path');
const fs = require('node:fs');

const { execFileSync } = require('node:child_process');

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

const dbEnv = dotenv.parse(
  fs.readFileSync(
    path.join(servicePath, '.env'),
  ),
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

const ITERATIONS = 10;

// ======================================================
// DATABASE CONNECTION
// ======================================================

function createClient() {
  return new Client({
    host: dbEnv.DB_HOST,

    port: Number(dbEnv.DB_PORT || 5432),

    database: dbEnv.DB_NAME,

    user: dbEnv.DB_USERNAME,

    password: dbEnv.DB_PASSWORD,

    connectionTimeoutMillis: 5000,

    statement_timeout: 30000,
  });
}

// ======================================================
// FIND TEST FIXTURE
// ======================================================

function findSessionId() {
  return execFileSync(
    'docker',
    [
      'exec',
      '-i',
      'live-polling-postgres',
      'psql',
      '-X',
      '-q',
      '-A',
      '-t',
      '-U',
      'postgres',
      '-d',
      'live_polling_db',
      '-v',
      'ON_ERROR_STOP=1',
    ],
    {
      input: `
        SELECT id
        FROM session.sessions
        WHERE title LIKE 'Poll Analytics %'
          AND status = 'ENDED'
        ORDER BY created_at DESC, id DESC
        LIMIT 1;
      `,
      encoding: 'utf8',
      timeout: 30000,
    },
  ).trim();
}

// ======================================================
// EXECUTION PLAN ANALYSIS
// ======================================================

function collectPlanNodes(node, result = []) {
  result.push({
    nodeType: node['Node Type'],

    relation: node['Relation Name'] || null,

    index: node['Index Name'] || null,

    estimatedRows: node['Plan Rows'],

    actualRows: node['Actual Rows'],

    actualLoops: node['Actual Loops'],

    actualTotalTimeMs:
      node['Actual Total Time'],
  });

  for (const child of node.Plans || []) {
    collectPlanNodes(child, result);
  }

  return result;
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

  const index = Math.max(
    0,
    Math.ceil((p / 100) * sorted.length) - 1,
  );

  return sorted[index];
}

function summarize(values) {
  return {
    minimumMs: round(Math.min(...values)),

    maximumMs: round(Math.max(...values)),

    averageMs: round(
      values.reduce(
        (sum, value) => sum + value,
        0,
      ) / values.length,
    ),

    medianMs: round(percentile(values, 50)),

    p95Ms: round(percentile(values, 95)),
  };
}

// ======================================================
// EXPLAIN ANALYZE
// ======================================================

async function explain(client, sql, parameters) {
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

  const document =
    result.rows[0]['QUERY PLAN'];

  return document[0];
}

// ======================================================
// BENCHMARK SINGLE QUERY
// ======================================================

async function benchmark(
  client,
  name,
  sql,
  parameters,
) {
  console.log(`\nBENCHMARK: ${name}`);

  assert.equal(typeof sql, 'string');

  // Warm-up executions.
  for (let i = 0; i < 2; i++) {
    await explain(
      client,
      sql,
      parameters,
    );
  }

  const executionTimes = [];
  const planningTimes = [];

  let lastPlan;

  for (let i = 0; i < ITERATIONS; i++) {
    const plan = await explain(
      client,
      sql,
      parameters,
    );

    executionTimes.push(
      plan['Execution Time'],
    );

    planningTimes.push(
      plan['Planning Time'],
    );

    lastPlan = plan;
  }

  const nodes = collectPlanNodes(
    lastPlan.Plan,
  );

  const result = {
    query: name,

    iterations: ITERATIONS,

    execution: summarize(executionTimes),

    planning: summarize(planningTimes),

    buffers: {
      sharedHitBlocks:
        lastPlan.Plan['Shared Hit Blocks'] || 0,

      sharedReadBlocks:
        lastPlan.Plan['Shared Read Blocks'] || 0,

      tempReadBlocks:
        lastPlan.Plan['Temp Read Blocks'] || 0,

      tempWrittenBlocks:
        lastPlan.Plan['Temp Written Blocks'] || 0,
    },

    sequentialScans: nodes.filter(
      (node) => node.nodeType === 'Seq Scan',
    ),

    indexScans: nodes.filter(
      (node) =>
        node.nodeType.includes('Index'),
    ),

    planNodes: nodes,

    explainPlan: lastPlan,
  };

  console.log(
    'Execution:',
    result.execution,
  );

  console.log(
    'Planning:',
    result.planning,
  );

  console.log(
    'Buffers:',
    result.buffers,
  );

  console.table(nodes);

  return result;
}

// ======================================================
// MAIN EXECUTION
// ======================================================

async function main() {
  const sessionId = findSessionId();

  assert.ok(
    sessionId,
    'Completed analytics fixture not found',
  );

  const client = createClient();

  await client.connect();

  const results = [];

  try {
    await client.query(`
      BEGIN TRANSACTION
      ISOLATION LEVEL REPEATABLE READ
      READ ONLY
    `);

    const identity = await client.query(`
      SELECT
        current_user AS database_user,
        current_database() AS database_name,
        version() AS postgres_version
    `);

    console.log(
      'Database:',
      identity.rows[0],
    );

    const parameters = [
      sessionId,
      null,
      null,
      null,
      null,
    ];

    const queries = [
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

    console.log('\nFINAL BENCHMARK SUMMARY');

    console.table(
      results.map((result) => ({
        query: result.query,

        averageMs:
          result.execution.averageMs,

        medianMs:
          result.execution.medianMs,

        p95Ms:
          result.execution.p95Ms,

        sequentialScans:
          result.sequentialScans.length,

        indexScans:
          result.indexScans.length,

        sharedReadBlocks:
          result.buffers.sharedReadBlocks,
      })),
    );

    const outputDirectory = path.resolve(
      __dirname,
      '../load-tests/results',
    );

    fs.mkdirSync(
      outputDirectory,
      { recursive: true },
    );

    const outputFile = path.join(
      outputDirectory,
      'analytics-query-benchmark.json',
    );

    fs.writeFileSync(
      outputFile,

      JSON.stringify(
        {
          generatedAt:
            new Date().toISOString(),

          sessionId,

          database:
            identity.rows[0],

          iterationsPerQuery:
            ITERATIONS,

          warmupIterations: 2,

          results,
        },
        null,
        2,
      ),
    );

    console.log(
      '\nBenchmark report saved:',
      outputFile,
    );

    console.log(
      `Measured executions: ${
        results.length * ITERATIONS
      }`,
    );

    console.log(
      'BENCHMARK COMPLETED SUCCESSFULLY',
    );
  } finally {
    try {
      await client.query('ROLLBACK');
    } finally {
      await client.end();
    }
  }
}

main().catch((error) => {
  console.error(
    '\nBENCHMARK FAILED:',
    error.message,
  );

  process.exitCode = 1;
});