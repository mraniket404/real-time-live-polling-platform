const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { execFileSync } = require('node:child_process');

const TOTAL_TESTS = 20;

let passed = 0;
let failed = 0;
let setupFailed = false;

const ROOT = path.resolve(__dirname, '..');

const QUERY_FILE = path.join(
  ROOT,
  'services',
  'response-service',
  'src',
  'analytics',
  'queries',
  'session-analytics.queries.ts',
);

// ======================================================
// LOAD ACTUAL SQL QUERIES
// ======================================================

function loadQueries() {
  const source = fs.readFileSync(
    QUERY_FILE,
    'utf8',
  );

  const constants = new Map();

  const pattern =
    /(?:export\s+)?const\s+([A-Z_]+)\s*=\s*`([\s\S]*?)`;/g;

  for (const match of source.matchAll(pattern)) {
    constants.set(match[1], match[2]);
  }

  function resolve(name, stack = []) {
    assert.ok(
      constants.has(name),
      `Missing SQL constant: ${name}`,
    );

    assert.ok(
      !stack.includes(name),
      `Circular SQL reference: ${name}`,
    );

    return constants.get(name).replace(
      /\$\{([A-Z_]+)\}/g,
      (_, reference) =>
        resolve(reference, [...stack, name]),
    ).trim().replace(/;\s*$/, '');
  }

  return {
    summary: resolve(
      'SESSION_ANALYTICS_SUMMARY_QUERY',
    ),

    polls: resolve(
      'SESSION_POLL_ANALYTICS_QUERY',
    ),

    topScorers: resolve(
      'SESSION_TOP_SCORERS_QUERY',
    ),
  };
}

// ======================================================
// POSTGRESQL EXECUTION
// ======================================================

function executeSql(sql) {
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
      '-P',
      'pager=off',
    ],
    {
      input: sql,
      encoding: 'utf8',
      timeout: 30000,
      maxBuffer: 10 * 1024 * 1024,
    },
  ).trim();
}

function sqlLiteral(value) {
  if (value === null || value === undefined) {
    return 'NULL';
  }

  if (typeof value === 'number') {
    assert.ok(Number.isSafeInteger(value));

    return String(value);
  }

  return `'${String(value).replaceAll("'", "''")}'`;
}

// ======================================================
// EXECUTE ACTUAL QUERY AS RESPONSE USER
// ======================================================

function runQuery(query, parameters) {
  const boundQuery = query.replace(
    /\$(\d+)\b/g,
    (_, index) => {
      const position = Number(index) - 1;

      assert.ok(
        position < parameters.length,
        `Missing SQL parameter $${index}`,
      );

      return sqlLiteral(parameters[position]);
    },
  );

  const result = executeSql(`
    BEGIN TRANSACTION
      ISOLATION LEVEL REPEATABLE READ
      READ ONLY;

    SET LOCAL ROLE response_user;

    SELECT COALESCE(
      json_agg(result),
      '[]'::json
    )
    FROM (
      ${boundQuery}
    ) AS result;

    ROLLBACK;
  `);

  return JSON.parse(result);
}

// ======================================================
// TEST RUNNER
// ======================================================

function test(name, callback) {
  console.log(`\n[TEST] ${name}`);

  try {
    callback();

    passed++;

    console.log(`PASS: ${name}`);
  } catch (error) {
    failed++;

    console.error(`FAIL: ${name}`);
    console.error(error.message);
  }
}

function number(value) {
  const result = Number(value);

  assert.ok(Number.isFinite(result));

  return result;
}

// ======================================================
// MAIN EXECUTION
// ======================================================

function main() {
  console.log(
    '\n=== SESSION ANALYTICS SQL VERIFICATION ===',
  );

  const queries = loadQueries();

  console.log('Actual SQL queries loaded.');

  // ----------------------------------------------------
  // FIND PREVIOUS SUCCESSFUL TEST SESSION
  // ----------------------------------------------------

  const fixture = JSON.parse(
    executeSql(`
      SELECT COALESCE(
        json_agg(result),
        '[]'::json
      )
      FROM (
        SELECT
          id,
          title,
          status
        FROM session.sessions
        WHERE title LIKE 'Poll Analytics %'
          AND status = 'ENDED'
        ORDER BY created_at DESC, id DESC
        LIMIT 1
      ) result;
    `),
  );

  assert.equal(
    fixture.length,
    1,
    'No completed Poll Analytics test session found',
  );

  const sessionId = fixture[0].id;

  console.log('Session ID:', sessionId);
  console.log('Session title:', fixture[0].title);

  const baseParameters = [
    sessionId,
    null,
    null,
    null,
    null,
  ];

  // ====================================================
  // SUMMARY QUERY TESTS
  // ====================================================

  let summary;

  test('SA01: Summary query executes successfully', () => {
    const rows = runQuery(
      queries.summary,
      baseParameters,
    );

    assert.equal(rows.length, 1);

    summary = rows[0];

    console.log(
      JSON.stringify(summary, null, 2),
    );
  });

  assert.ok(
    summary,
    'Summary query failed; dependent tests cannot run',
  );

  test('SA02: Total participants equals 3', () => {
    assert.equal(
      number(summary.totalParticipants),
      3,
    );
  });

  test('SA03: Active participants equals 2', () => {
    assert.equal(
      number(summary.activeParticipants),
      2,
    );
  });

  test('SA04: Total polls equals 5', () => {
    assert.equal(
      number(summary.totalPolls),
      5,
    );
  });

  test('SA05: Total responses equals 8', () => {
    assert.equal(
      number(summary.totalResponses),
      8,
    );
  });

  test('SA06: Eligible response opportunities equals 15', () => {
    assert.equal(
      number(
        summary.eligibleResponseOpportunities,
      ),
      15,
    );
  });

  test('SA07: Overall participation equals 53.33%', () => {
    const rate = Math.round(
      (
        number(summary.totalResponses) /
        number(
          summary.eligibleResponseOpportunities,
        )
      ) * 10000,
    ) / 100;

    assert.equal(rate, 53.33);
  });

  test('SA08: Poll type distribution is correct', () => {
    assert.equal(
      number(summary.singleChoice),
      2,
    );

    assert.equal(
      number(summary.multipleChoice),
      1,
    );

    assert.equal(
      number(summary.rating),
      1,
    );

    assert.equal(
      number(summary.shortText),
      1,
    );
  });

  test('SA09: Poll status distribution is correct', () => {
    assert.equal(number(summary.draft), 0);
    assert.equal(number(summary.open), 0);
    assert.equal(number(summary.closed), 5);
  });

  test('SA10: Quiz statistics are correct', () => {
    assert.equal(
      number(summary.totalQuizPolls),
      2,
    );

    assert.equal(
      number(summary.totalQuizResponses),
      2,
    );

    assert.equal(
      number(summary.correctResponses),
      1,
    );

    assert.equal(
      number(summary.incorrectResponses),
      1,
    );

    assert.equal(
      number(summary.maximumPossibleScore),
      15,
    );

    assert.equal(
      number(summary.totalAwardedScore),
      10,
    );

    assert.equal(
      number(summary.averageScorePerResponse),
      5,
    );
  });

  test('SA11: Response time statistics are valid', () => {
    assert.notEqual(summary.minimumMs, null);
    assert.notEqual(summary.maximumMs, null);
    assert.notEqual(summary.averageMs, null);

    const min = number(summary.minimumMs);
    const max = number(summary.maximumMs);
    const avg = number(summary.averageMs);

    assert.ok(min >= 0);
    assert.ok(avg >= min);
    assert.ok(max >= avg);
  });

  // ====================================================
  // POLL-WISE ANALYTICS TESTS
  // ====================================================

  let polls;

  test('SA12: Poll-wise query returns five polls', () => {
    polls = runQuery(
      queries.polls,
      [
        ...baseParameters,
        10,
        0,
      ],
    );

    assert.equal(polls.length, 5);

    console.table(polls);
  });

  test('SA13: Poll response totals match summary', () => {
    assert.ok(polls);

    const total = polls.reduce(
      (sum, poll) =>
        sum + number(poll.totalResponses),
      0,
    );

    assert.equal(
      total,
      number(summary.totalResponses),
    );
  });

  test('SA14: Empty quiz returns zero responses', () => {
    assert.ok(polls);

    const emptyPoll = polls.find(
      (poll) =>
        poll.question ===
        'Empty quiz analytics test',
    );

    assert.ok(emptyPoll);

    assert.equal(
      number(emptyPoll.totalResponses),
      0,
    );

    assert.equal(
      number(emptyPoll.totalParticipants),
      3,
    );

    assert.equal(
      emptyPoll.averageResponseTimeMs,
      null,
    );
  });

  test('SA15: Pagination returns correct pages', () => {
    const firstPage = runQuery(
      queries.polls,
      [...baseParameters, 2, 0],
    );

    const secondPage = runQuery(
      queries.polls,
      [...baseParameters, 2, 2],
    );

    const thirdPage = runQuery(
      queries.polls,
      [...baseParameters, 2, 4],
    );

    const emptyPage = runQuery(
      queries.polls,
      [...baseParameters, 2, 6],
    );

    assert.equal(firstPage.length, 2);
    assert.equal(secondPage.length, 2);
    assert.equal(thirdPage.length, 1);
    assert.equal(emptyPage.length, 0);

    const ids = [
      ...firstPage,
      ...secondPage,
      ...thirdPage,
    ].map((poll) => poll.pollId);

    assert.equal(new Set(ids).size, 5);

    assert.deepEqual(
      ids,
      polls.map((poll) => poll.pollId),
    );
  });

  // ====================================================
  // TOP SCORERS TESTS
  // ====================================================

  let topScorers;

  test('SA16: Top scorers query returns three participants', () => {
    topScorers = runQuery(
      queries.topScorers,
      [...baseParameters, 5],
    );

    assert.equal(topScorers.length, 3);

    console.table(topScorers);
  });

  test('SA17: Ranking and zero-score participants', () => {
    assert.ok(topScorers);

    assert.deepEqual(
      topScorers.map(
        (participant) =>
          number(participant.totalScore),
      ),
      [10, 0, 0],
    );

    assert.deepEqual(
      topScorers.map(
        (participant) =>
          number(participant.rank),
      ),
      [1, 2, 2],
    );

    assert.equal(
      number(topScorers[0].correctAnswers),
      1,
    );

    assert.equal(
      number(
        topScorers[0].attemptedQuestions,
      ),
      1,
    );
  });

  // ====================================================
  // FILTER TESTS
  // ====================================================

  test('SA18: Rating filter returns correct analytics', () => {
    const parameters = [
      sessionId,
      'RATING',
      null,
      null,
      null,
    ];

    const [result] = runQuery(
      queries.summary,
      parameters,
    );

    assert.equal(
      number(result.totalPolls),
      1,
    );

    assert.equal(
      number(result.totalResponses),
      2,
    );

    assert.equal(
      number(result.totalQuizPolls),
      0,
    );

    assert.equal(
      number(
        result.eligibleResponseOpportunities,
      ),
      3,
    );

    const ranking = runQuery(
      queries.topScorers,
      [...parameters, 5],
    );

    assert.deepEqual(ranking, []);
  });

  test('SA19: Closed and draft status filters', () => {
    const [closed] = runQuery(
      queries.summary,
      [
        sessionId,
        null,
        'CLOSED',
        null,
        null,
      ],
    );

    assert.equal(
      number(closed.totalPolls),
      5,
    );

    const [draft] = runQuery(
      queries.summary,
      [
        sessionId,
        null,
        'DRAFT',
        null,
        null,
      ],
    );

    assert.equal(
      number(draft.totalPolls),
      0,
    );

    assert.equal(
      number(draft.totalResponses),
      0,
    );

    assert.equal(
      number(draft.totalParticipants),
      3,
    );

    assert.equal(
      draft.averageMs,
      null,
    );
  });

  test('SA20: Future date filter returns empty analytics', () => {
    const parameters = [
      sessionId,
      null,
      null,
      '2099-01-01T00:00:00Z',
      '2099-12-31T23:59:59Z',
    ];

    const [result] = runQuery(
      queries.summary,
      parameters,
    );

    assert.equal(
      number(result.totalPolls),
      0,
    );

    assert.equal(
      number(result.totalResponses),
      0,
    );

    assert.equal(
      number(result.activeParticipants),
      0,
    );

    assert.equal(
      number(result.totalParticipants),
      3,
    );

    assert.equal(
      number(
        result.eligibleResponseOpportunities,
      ),
      0,
    );

    assert.equal(result.averageMs, null);

    const polls = runQuery(
      queries.polls,
      [...parameters, 10, 0],
    );

    const ranking = runQuery(
      queries.topScorers,
      [...parameters, 5],
    );

    assert.deepEqual(polls, []);
    assert.deepEqual(ranking, []);
  });
}

// ======================================================
// FINAL EXECUTION
// ======================================================

const start = Date.now();

try {
  main();
} catch (error) {
  setupFailed = true;

  console.error('\nFATAL ERROR');
  console.error(error.message);
} finally {
  const executed = passed + failed;

  console.log('\n====================================');
  console.log('          FINAL RESULTS');
  console.log('====================================');

  console.log(`Passed       : ${passed}`);
  console.log(`Failed       : ${failed}`);
  console.log(`Executed     : ${executed}`);

  console.log(
    `Not Executed : ${TOTAL_TESTS - executed}`,
  );

  console.log(
    `Total Planned: ${TOTAL_TESTS}`,
  );

  console.log(
    `Setup Error  : ${setupFailed ? 'YES' : 'NO'}`,
  );

  console.log(
    `Duration     : ${(
      (Date.now() - start) / 1000
    ).toFixed(2)}s`,
  );

  if (
    setupFailed ||
    failed > 0 ||
    passed !== TOTAL_TESTS
  ) {
    process.exitCode = 1;

    console.log(
      '\nTESTING INCOMPLETE OR FAILED',
    );
  } else {
    console.log('\nALL TESTS PASSED');
  }

  console.log('====================================');
}