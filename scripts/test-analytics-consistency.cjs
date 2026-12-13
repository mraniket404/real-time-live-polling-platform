const assert = require('node:assert/strict');
const { randomUUID } = require('node:crypto');
const path = require('node:path');

const responseServicePath = path.resolve(
  __dirname,
  '../services/response-service',
);

const { Client } = require(
  path.join(
    responseServicePath,
    'node_modules/pg',
  ),
);

const dotenv = require(
  path.join(
    responseServicePath,
    'node_modules/dotenv',
  ),
);

const dbEnv = dotenv.parse(
  require('node:fs').readFileSync(
    path.join(responseServicePath, '.env'),
  ),
);

const {
  SESSION_ANALYTICS_SUMMARY_QUERY,
  SESSION_POLL_ANALYTICS_QUERY,
} = require(
  path.join(
    responseServicePath,
    'dist/analytics/queries/session-analytics.queries.js',
  ),
);

const AUTH_URL =
  'http://localhost:3001/api/v1';

const SESSION_URL =
  'http://localhost:3002/api/v1';

const RESPONSE_URL =
  'http://localhost:3003/api/v1';

const TOTAL_TESTS = 12;

let passed = 0;
let failed = 0;
let setupFailed = false;

// ======================================================
// HTTP REQUEST HELPER
// ======================================================

async function request(
  method,
  url,
  token,
  body,
  expectedStatus = 200,
) {
  const headers = {};

  if (token) {
    headers.Authorization = `Bearer ${token}`;
  }

  if (body !== undefined) {
    headers['Content-Type'] = 'application/json';
  }

  const response = await fetch(url, {
    method,
    headers,

    body:
      body === undefined
        ? undefined
        : JSON.stringify(body),

    signal: AbortSignal.timeout(15000),
  });

  const text = await response.text();

  console.log(
    `[HTTP] ${method} ${url} -> ${response.status}`,
  );

  assert.equal(
    response.status,
    expectedStatus,
    `Unexpected HTTP status: ${text}`,
  );

  return text ? JSON.parse(text) : null;
}

// ======================================================
// TEST RUNNER
// ======================================================

async function test(name, callback) {
  console.log(`\n[TEST] ${name}`);

  try {
    await callback();

    passed++;

    console.log(`PASS: ${name}`);
  } catch (error) {
    failed++;

    console.error(`FAIL: ${name}`);
    console.error(error.message);
  }
}

// ======================================================
// AUTHENTICATION
// ======================================================

async function login(email, password) {
  return request(
    'POST',
    `${AUTH_URL}/auth/login`,
    null,
    { email, password },
    200,
  );
}

async function createParticipant(name) {
  const email =
    `analytics-consistency-${randomUUID()}@example.com`;

  const password =
    `Test!${randomUUID()}`;

  await request(
    'POST',
    `${AUTH_URL}/auth/register`,
    null,
    {
      name,
      email,
      password,
    },
    201,
  );

  return login(email, password);
}

// ======================================================
// DATABASE CONNECTION
// ======================================================

function createDatabaseClient() {
  return new Client({
    host: dbEnv.DB_HOST,

    port: Number(
      dbEnv.DB_PORT || 5432,
    ),

    database: dbEnv.DB_NAME,

    user: dbEnv.DB_USERNAME,

    password: dbEnv.DB_PASSWORD,

    connectionTimeoutMillis: 5000,

    statement_timeout: 10000,
  });
}

// ======================================================
// ACTUAL SQL QUERY HELPERS
// ======================================================

async function getSummary(client, sessionId) {
  const result = await client.query(
    SESSION_ANALYTICS_SUMMARY_QUERY,
    [
      sessionId,
      null,
      null,
      null,
      null,
    ],
  );

  assert.equal(result.rows.length, 1);

  return result.rows[0];
}

async function getPolls(client, sessionId) {
  const result = await client.query(
    SESSION_POLL_ANALYTICS_QUERY,
    [
      sessionId,
      null,
      null,
      null,
      null,
      10,
      0,
    ],
  );

  return result.rows;
}

// ======================================================
// MAIN TEST EXECUTION
// ======================================================

async function main() {
  console.log(
    '\n=== ANALYTICS CONSISTENCY TESTS ===',
  );

  const hostPassword =
    process.env.TEST_HOST_PASSWORD;

  assert.ok(
    hostPassword,
    'TEST_HOST_PASSWORD is required',
  );

  const host = await login(
    process.env.TEST_HOST_EMAIL ||
      'host1@example.com',

    hostPassword,
  );

  assert.equal(host.user.role, 'HOST');

  const participantA =
    await createParticipant(
      'Consistency Participant A',
    );

  const participantB =
    await createParticipant(
      'Consistency Participant B',
    );

  const hostToken = host.accessToken;

  // ----------------------------------------------------
  // CREATE ISOLATED SESSION
  // ----------------------------------------------------

  const session = await request(
    'POST',
    `${SESSION_URL}/sessions`,
    hostToken,
    {
      title:
        `Analytics Consistency ${randomUUID()}`,

      description:
        'Late joiner and snapshot verification',
    },
    201,
  );

  const sessionId = session.id;

  const analyticsUrl =
    `${RESPONSE_URL}/sessions/${sessionId}/analytics`;

  async function getAnalytics() {
    return request(
      'GET',
      analyticsUrl,
      hostToken,
    );
  }

  async function createPoll(question) {
    return request(
      'POST',
      `${SESSION_URL}/sessions/${sessionId}/polls`,
      hostToken,
      {
        question,
        type: 'RATING',
        isQuiz: false,
        ratingMin: 1,
        ratingMax: 5,
      },
      201,
    );
  }

  async function joinSession(participant) {
    return request(
      'POST',
      `${SESSION_URL}/sessions/join`,
      participant.accessToken,
      {
        joinCode: session.joinCode,
      },
      200,
    );
  }

  // ----------------------------------------------------
  // CREATE THREE POLLS
  // ----------------------------------------------------

  const firstPoll = await createPoll(
    'First rating poll',
  );

  const secondPoll = await createPoll(
    'Second rating poll',
  );

  const draftPoll = await createPoll(
    'Draft rating poll',
  );

  // ----------------------------------------------------
  // START SESSION
  // ----------------------------------------------------

  await request(
    'POST',
    `${SESSION_URL}/sessions/${sessionId}/start`,
    hostToken,
  );

  await joinSession(participantA);

  // ----------------------------------------------------
  // OPEN AND CLOSE FIRST POLL
  // ----------------------------------------------------

  await request(
    'POST',
    `${SESSION_URL}/polls/${firstPoll.id}/open`,
    hostToken,
  );

  await request(
    'POST',
    `${SESSION_URL}/polls/${firstPoll.id}/close`,
    hostToken,
  );

  // ----------------------------------------------------
  // OPEN SECOND POLL
  // ----------------------------------------------------

  await request(
    'POST',
    `${SESSION_URL}/polls/${secondPoll.id}/open`,
    hostToken,
  );

  // ====================================================
  // TESTS BEFORE LATE JOIN
  // ====================================================

  const before = await getAnalytics();

  await test(
    'AC01: Initial participant count is one',
    async () => {
      assert.equal(
        before.summary.totalParticipants,
        1,
      );
    },
  );

  await test(
    'AC02: Closed poll has one eligible participant',
    async () => {
      const poll = before.polls.find(
        (item) =>
          item.pollId === firstPoll.id,
      );

      assert.ok(poll);

      assert.equal(
        poll.totalParticipants,
        1,
      );
    },
  );

  await test(
    'AC03: Open poll has one eligible participant',
    async () => {
      const poll = before.polls.find(
        (item) =>
          item.pollId === secondPoll.id,
      );

      assert.ok(poll);

      assert.equal(
        poll.totalParticipants,
        1,
      );
    },
  );

  await test(
    'AC04: Draft poll has zero opportunities',
    async () => {
      const poll = before.polls.find(
        (item) =>
          item.pollId === draftPoll.id,
      );

      assert.ok(poll);

      assert.equal(
        poll.totalParticipants,
        0,
      );
    },
  );

  // ====================================================
  // OPEN REPEATABLE READ SNAPSHOT
  // ====================================================

  const snapshotClient =
    createDatabaseClient();

  await snapshotClient.connect();

  let snapshotBefore;
  let snapshotAfter;
  let snapshotPolls;

  try {
    await snapshotClient.query(`
      BEGIN TRANSACTION
      ISOLATION LEVEL REPEATABLE READ
      READ ONLY
    `);

    snapshotBefore = await getSummary(
      snapshotClient,
      sessionId,
    );

    // --------------------------------------------------
    // CONCURRENT UPDATE FROM SESSION SERVICE
    // --------------------------------------------------

    await joinSession(participantB);

    // Existing transaction should not see
    // the newly committed membership.

    snapshotAfter = await getSummary(
      snapshotClient,
      sessionId,
    );

    snapshotPolls = await getPolls(
      snapshotClient,
      sessionId,
    );

    await test(
      'AC05: Existing snapshot preserves participant count',
      async () => {
        assert.equal(
          Number(
            snapshotBefore.totalParticipants,
          ),
          1,
        );

        assert.equal(
          Number(
            snapshotAfter.totalParticipants,
          ),
          1,
        );
      },
    );

    await test(
      'AC06: Existing snapshot preserves opportunities',
      async () => {
        assert.equal(
          Number(
            snapshotBefore
              .eligibleResponseOpportunities,
          ),
          2,
        );

        assert.equal(
          Number(
            snapshotAfter
              .eligibleResponseOpportunities,
          ),
          2,
        );
      },
    );

    await test(
      'AC07: Summary and poll queries share the snapshot',
      async () => {
        const opportunities =
          snapshotPolls.reduce(
            (sum, poll) =>
              sum +
              Number(poll.totalParticipants),
            0,
          );

        assert.equal(
          opportunities,
          Number(
            snapshotAfter
              .eligibleResponseOpportunities,
          ),
        );
      },
    );
  } finally {
    try {
      await snapshotClient.query(
        'ROLLBACK',
      );
    } finally {
      await snapshotClient.end();
    }
  }

  // ====================================================
  // FRESH API REQUEST AFTER CONCURRENT UPDATE
  // ====================================================

  const after = await getAnalytics();

  await test(
    'AC08: Fresh request sees both participants',
    async () => {
      assert.equal(
        after.summary.totalParticipants,
        2,
      );
    },
  );

  await test(
    'AC09: Late joiner excluded from closed poll',
    async () => {
      const poll = after.polls.find(
        (item) =>
          item.pollId === firstPoll.id,
      );

      assert.ok(poll);

      assert.equal(
        poll.totalParticipants,
        1,
      );
    },
  );

  await test(
    'AC10: Late joiner included in open poll',
    async () => {
      const poll = after.polls.find(
        (item) =>
          item.pollId === secondPoll.id,
      );

      assert.ok(poll);

      assert.equal(
        poll.totalParticipants,
        2,
      );
    },
  );

  await test(
    'AC11: Total opportunities correctly updated',
    async () => {
      assert.equal(
        after.summary
          .eligibleResponseOpportunities,
        3,
      );

      assert.equal(
        after.summary.totalResponses,
        0,
      );

      assert.equal(
        after.summary
          .overallParticipationRate,
        0,
      );
    },
  );

  await test(
    'AC12: Fresh summary matches poll-wise analytics',
    async () => {
      const opportunities =
        after.polls.reduce(
          (sum, poll) =>
            sum + poll.totalParticipants,
          0,
        );

      assert.equal(
        opportunities,
        after.summary
          .eligibleResponseOpportunities,
      );

      const draft = after.polls.find(
        (item) =>
          item.pollId === draftPoll.id,
      );

      assert.ok(draft);

      assert.equal(
        draft.totalParticipants,
        0,
      );
    },
  );

  console.log('\nBEFORE LATE JOIN:');

  console.log(
    JSON.stringify(
      before.summary,
      null,
      2,
    ),
  );

  console.log('\nAFTER LATE JOIN:');

  console.log(
    JSON.stringify(
      after.summary,
      null,
      2,
    ),
  );

  // ----------------------------------------------------
  // END TEST SESSION
  // ----------------------------------------------------

  await request(
    'POST',
    `${SESSION_URL}/sessions/${sessionId}/end`,
    hostToken,
  );
}

// ======================================================
// FINAL TEST REPORT
// ======================================================

const start = Date.now();

main()
  .catch((error) => {
    setupFailed = true;

    console.error('\nFATAL ERROR');
    console.error(error.message);
  })
  .finally(() => {
    const executed = passed + failed;

    console.log(
      '\n====================================',
    );

    console.log(
      '          FINAL RESULTS',
    );

    console.log(
      '====================================',
    );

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
      console.log(
        '\nALL TESTS PASSED',
      );
    }

    console.log(
      '====================================',
    );
  });