const assert = require('node:assert/strict');
const { randomUUID } = require('node:crypto');
const { execFileSync } = require('node:child_process');

const AUTH_URL = 'http://localhost:3001/api/v1';
const SESSION_URL = 'http://localhost:3002/api/v1';
const RESPONSE_URL = 'http://localhost:3003/api/v1';

const TOTAL_TESTS = 40;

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

  const start = Date.now();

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

  let data;

  try {
    data = JSON.parse(text);
  } catch {
    data = text;
  }

  console.log(
    `[HTTP] ${method} ${url} -> ` +
      `${response.status} | ${Date.now() - start}ms`,
  );

  assert.equal(
    response.status,
    expectedStatus,
    `Expected HTTP ${expectedStatus}, received ` +
      `${response.status}: ${text}`,
  );

  return data;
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
// DATABASE READ HELPER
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
    ],
    {
      input: sql,
      encoding: 'utf8',
      timeout: 30000,
    },
  ).trim();
}

// ======================================================
// AUTHENTICATION HELPERS
// ======================================================

async function login(email, password) {
  const result = await request(
    'POST',
    `${AUTH_URL}/auth/login`,
    null,
    { email, password },
    200,
  );

  assert.ok(result.accessToken);

  return result;
}

async function createParticipant(name) {
  const email =
    `session-analytics-${randomUUID()}@example.com`;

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
// MAIN INTEGRATION TESTS
// ======================================================

async function main() {
  console.log(
    '\n=== SESSION ANALYTICS INTEGRATION TESTS ===',
  );

  // ----------------------------------------------------
  // 1. VERIFY ENVIRONMENT
  // ----------------------------------------------------

  const hostEmail =
    process.env.TEST_HOST_EMAIL ||
    'host1@example.com';

  const hostPassword =
    process.env.TEST_HOST_PASSWORD;

  const otherHostEmail =
    process.env.TEST_OTHER_HOST_EMAIL ||
    'host2@example.com';

  const otherHostPassword =
    process.env.TEST_OTHER_HOST_PASSWORD ||
    hostPassword;

  assert.ok(
    hostPassword,
    'TEST_HOST_PASSWORD is required',
  );

  // ----------------------------------------------------
  // 2. HEALTH CHECKS
  // ----------------------------------------------------

  for (const port of [3001, 3002, 3003]) {
    await request(
      'GET',
      `http://localhost:${port}/health/ready`,
      null,
      undefined,
      200,
    );
  }

  // ----------------------------------------------------
  // 3. VERIFY SWAGGER ROUTE REGISTRATION
  // ----------------------------------------------------

  const swagger = await request(
    'GET',
    'http://localhost:3003/docs-json',
    null,
    undefined,
    200,
  );

  assert.ok(
    swagger.paths[
      '/api/v1/sessions/{sessionId}/analytics'
    ]?.get,

    'Session Analytics GET route is not registered',
  );

  // ----------------------------------------------------
  // 4. FIND EXISTING TEST FIXTURE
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
          host_id AS "hostId",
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
    'Completed Poll Analytics fixture not found',
  );

  const sessionId = fixture[0].id;

  const baseUrl =
    `${RESPONSE_URL}/sessions/${sessionId}/analytics`;

  console.log('Fixture session:', fixture[0].title);
  console.log('Session ID:', sessionId);

  // ----------------------------------------------------
  // 5. AUTHENTICATE TEST USERS
  // ----------------------------------------------------

  const host = await login(
    hostEmail,
    hostPassword,
  );

  assert.equal(host.user.role, 'HOST');

  assert.equal(
    host.user.id,
    fixture[0].hostId,
    'Configured host does not own the test fixture',
  );

  const otherHost = await login(
    otherHostEmail,
    otherHostPassword,
  );

  assert.equal(otherHost.user.role, 'HOST');

  assert.notEqual(
    otherHost.user.id,
    host.user.id,
  );

  const participant = await createParticipant(
    'Session Analytics Participant',
  );

  const outsider = await createParticipant(
    'Session Analytics Outsider',
  );

  // Create a separate empty draft session.
  const emptySession = await request(
    'POST',
    `${SESSION_URL}/sessions`,
    host.accessToken,
    {
      title: `Session Analytics Empty ${randomUUID()}`,
      description: 'Integration testing fixture',
    },
    201,
  );

  assert.ok(emptySession.id);

  const emptyUrl =
    `${RESPONSE_URL}/sessions/` +
    `${emptySession.id}/analytics`;

  // Make participant an actual member of a separate
  // live session for role-based access testing.
  const membershipSession = await request(
    'POST',
    `${SESSION_URL}/sessions`,
    host.accessToken,
    {
      title: `Session Analytics Membership ${randomUUID()}`,
    },
    201,
  );

  await request(
    'POST',
    `${SESSION_URL}/sessions/${membershipSession.id}/start`,
    host.accessToken,
    undefined,
    200,
  );

  await request(
    'POST',
    `${SESSION_URL}/sessions/join`,
    participant.accessToken,
    {
      joinCode: membershipSession.joinCode,
    },
    200,
  );

  const membershipUrl =
    `${RESPONSE_URL}/sessions/` +
    `${membershipSession.id}/analytics`;

  async function getAnalytics(
    query = '',
    token = host.accessToken,
    expectedStatus = 200,
  ) {
    return request(
      'GET',
      `${baseUrl}${query}`,
      token,
      undefined,
      expectedStatus,
    );
  }

  // ====================================================
  // AUTHENTICATION & AUTHORIZATION: 8 TESTS
  // ====================================================

  await test('SAI01: Missing JWT returns 401', async () => {
    await getAnalytics('', null, 401);
  });

  await test('SAI02: Invalid JWT returns 401', async () => {
    await getAnalytics(
      '',
      'invalid-token',
      401,
    );
  });

  await test('SAI03: Joined participant returns 403', async () => {
    await request(
      'GET',
      membershipUrl,
      participant.accessToken,
      undefined,
      403,
    );
  });

  await test('SAI04: Outsider participant returns 403', async () => {
    await getAnalytics(
      '',
      outsider.accessToken,
      403,
    );
  });

  await test('SAI05: Other host returns 403', async () => {
    await getAnalytics(
      '',
      otherHost.accessToken,
      403,
    );
  });

  await test('SAI06: Session owner returns 200', async () => {
    const result = await getAnalytics();

    assert.equal(result.sessionId, sessionId);
  });

  await test('SAI07: Missing session returns 404', async () => {
    await request(
      'GET',
      `${RESPONSE_URL}/sessions/${randomUUID()}/analytics`,
      host.accessToken,
      undefined,
      404,
    );
  });

  await test('SAI08: Invalid session UUID returns 400', async () => {
    await request(
      'GET',
      `${RESPONSE_URL}/sessions/invalid-id/analytics`,
      host.accessToken,
      undefined,
      400,
    );
  });

  // ====================================================
  // LOAD COMPLETE ANALYTICS
  // ====================================================

  const analytics = await getAnalytics();

  console.log('\nActual analytics summary:');

  console.log(
    JSON.stringify(
      analytics.summary,
      null,
      2,
    ),
  );

  // ====================================================
  // SUMMARY & ANALYTICS: 10 TESTS
  // ====================================================

  await test('SAI09: Session metadata is correct', async () => {
    assert.equal(
      analytics.sessionId,
      sessionId,
    );

    assert.equal(
      analytics.sessionTitle,
      fixture[0].title,
    );

    assert.equal(
      analytics.sessionStatus,
      'ENDED',
    );

    assert.ok(
      Number.isFinite(
        Date.parse(analytics.generatedAt),
      ),
    );
  });

  await test('SAI10: Participant statistics are correct', async () => {
    assert.equal(
      analytics.summary.totalParticipants,
      3,
    );

    assert.equal(
      analytics.summary.activeParticipants,
      2,
    );

    assert.equal(
      analytics.summary.inactiveParticipants,
      1,
    );
  });

  await test('SAI11: Poll and response totals are correct', async () => {
    assert.equal(
      analytics.summary.totalPolls,
      5,
    );

    assert.equal(
      analytics.summary.totalResponses,
      8,
    );
  });

  await test('SAI12: Participation calculation is correct', async () => {
    assert.equal(
      analytics.summary.eligibleResponseOpportunities,
      15,
    );

    assert.equal(
      analytics.summary.overallParticipationRate,
      53.33,
    );
  });

  await test('SAI13: Poll type distribution is correct', async () => {
    assert.deepEqual(
      analytics.pollTypeDistribution,
      {
        singleChoice: 2,
        multipleChoice: 1,
        rating: 1,
        shortText: 1,
      },
    );
  });

  await test('SAI14: Poll status distribution is correct', async () => {
    assert.deepEqual(
      analytics.pollStatusDistribution,
      {
        draft: 0,
        open: 0,
        closed: 5,
      },
    );
  });

  await test('SAI15: Response time statistics are valid', async () => {
    const {
      minimumMs,
      maximumMs,
      averageMs,
    } = analytics.responseTime;

    assert.equal(typeof minimumMs, 'number');
    assert.equal(typeof maximumMs, 'number');
    assert.equal(typeof averageMs, 'number');

    assert.ok(minimumMs >= 0);
    assert.ok(averageMs >= minimumMs);
    assert.ok(maximumMs >= averageMs);
  });

  await test('SAI16: Quiz statistics are correct', async () => {
    assert.deepEqual(
      analytics.quiz,
      {
        totalQuizPolls: 2,
        totalQuizResponses: 2,
        correctResponses: 1,
        incorrectResponses: 1,
        accuracyRate: 50,
        maximumPossibleScore: 15,
        totalAwardedScore: 10,
        averageScorePerResponse: 5,
      },
    );
  });

  await test('SAI17: Poll totals match session summary', async () => {
    const responses = analytics.polls.reduce(
      (sum, poll) =>
        sum + poll.totalResponses,
      0,
    );

    const opportunities = analytics.polls.reduce(
      (sum, poll) =>
        sum + poll.totalParticipants,
      0,
    );

    assert.equal(
      responses,
      analytics.summary.totalResponses,
    );

    assert.equal(
      opportunities,
      analytics.summary.eligibleResponseOpportunities,
    );
  });

  await test('SAI18: Empty quiz analytics are correct', async () => {
    const emptyQuiz = analytics.polls.find(
      (poll) =>
        poll.isQuiz &&
        poll.totalResponses === 0,
    );

    assert.ok(emptyQuiz);

    assert.equal(
      emptyQuiz.totalParticipants,
      3,
    );

    assert.equal(
      emptyQuiz.unansweredParticipants,
      3,
    );

    assert.equal(
      emptyQuiz.participationRate,
      0,
    );

    assert.equal(
      emptyQuiz.quizAccuracyRate,
      0,
    );

    assert.equal(
      emptyQuiz.averageResponseTimeMs,
      null,
    );
  });

  // ====================================================
  // PAGINATION & RANKING: 6 TESTS
  // ====================================================

  await test('SAI19: Default pagination is correct', async () => {
    assert.equal(analytics.meta.page, 1);
    assert.equal(analytics.meta.limit, 10);
    assert.equal(analytics.meta.total, 5);
    assert.equal(analytics.meta.totalPages, 1);

    assert.equal(analytics.polls.length, 5);
  });

  await test('SAI20: Custom pagination is correct', async () => {
    const result = await getAnalytics(
      '?page=1&limit=2',
    );

    assert.deepEqual(
      result.meta,
      {
        page: 1,
        limit: 2,
        total: 5,
        totalPages: 3,
      },
    );

    assert.equal(result.polls.length, 2);

    assert.deepEqual(
      result.summary,
      analytics.summary,
    );
  });

  await test('SAI21: Pagination has no duplicate polls', async () => {
    const pages = [];

    for (const page of [1, 2, 3]) {
      pages.push(
        await getAnalytics(
          `?page=${page}&limit=2`,
        ),
      );
    }

    const ids = pages.flatMap(
      (page) =>
        page.polls.map(
          (poll) => poll.pollId,
        ),
    );

    assert.equal(ids.length, 5);

    assert.equal(
      new Set(ids).size,
      5,
    );

    assert.deepEqual(
      ids,
      analytics.polls.map(
        (poll) => poll.pollId,
      ),
    );
  });

  await test('SAI22: Out-of-range page returns empty polls', async () => {
    const result = await getAnalytics(
      '?page=100&limit=2',
    );

    assert.deepEqual(result.polls, []);

    assert.equal(result.meta.total, 5);

    assert.deepEqual(
      result.summary,
      analytics.summary,
    );
  });

  await test('SAI23: Top scorers ranking is correct', async () => {
    assert.deepEqual(
      analytics.topScorers.map(
        (participant) =>
          participant.totalScore,
      ),
      [10, 0, 0],
    );

    assert.deepEqual(
      analytics.topScorers.map(
        (participant) =>
          participant.rank,
      ),
      [1, 2, 2],
    );
  });

  await test('SAI24: Top scorers limit is respected', async () => {
    const result = await getAnalytics(
      '?topLimit=1',
    );

    assert.equal(
      result.topScorers.length,
      1,
    );

    assert.equal(
      result.topScorers[0].totalScore,
      10,
    );

    assert.equal(
      result.topScorers[0].rank,
      1,
    );
  });

  // ====================================================
  // FILTERS: 6 TESTS
  // ====================================================

  await test('SAI25: Rating filter works', async () => {
    const result = await getAnalytics(
      '?pollType=RATING',
    );

    assert.equal(
      result.summary.totalPolls,
      1,
    );

    assert.equal(
      result.summary.totalResponses,
      2,
    );

    assert.equal(
      result.summary.overallParticipationRate,
      66.67,
    );

    assert.equal(
      result.polls[0].type,
      'RATING',
    );

    assert.deepEqual(result.topScorers, []);
  });

  await test('SAI26: Single-choice filter works', async () => {
    const result = await getAnalytics(
      '?pollType=SINGLE_CHOICE',
    );

    assert.equal(
      result.summary.totalPolls,
      2,
    );

    assert.ok(
      result.polls.every(
        (poll) =>
          poll.type === 'SINGLE_CHOICE',
      ),
    );
  });

  await test('SAI27: Closed status filter works', async () => {
    const result = await getAnalytics(
      '?pollStatus=CLOSED',
    );

    assert.equal(
      result.summary.totalPolls,
      5,
    );

    assert.ok(
      result.polls.every(
        (poll) =>
          poll.status === 'CLOSED',
      ),
    );
  });

  await test('SAI28: Draft filter returns empty analytics', async () => {
    const result = await getAnalytics(
      '?pollStatus=DRAFT',
    );

    assert.equal(
      result.summary.totalPolls,
      0,
    );

    assert.equal(
      result.summary.totalParticipants,
      3,
    );

    assert.equal(
      result.summary.totalResponses,
      0,
    );

    assert.deepEqual(result.polls, []);
    assert.deepEqual(result.topScorers, []);
  });

  await test('SAI29: Future date range returns empty analytics', async () => {
    const result = await getAnalytics(
      '?from=2099-01-01T00:00:00Z' +
      '&to=2099-12-31T23:59:59Z',
    );

    assert.equal(
      result.summary.totalPolls,
      0,
    );

    assert.equal(
      result.summary.totalResponses,
      0,
    );

    assert.equal(
      result.summary.overallParticipationRate,
      0,
    );

    assert.equal(
      result.responseTime.averageMs,
      null,
    );
  });

  await test('SAI30: Combined filters work', async () => {
    const result = await getAnalytics(
      '?pollType=RATING' +
      '&pollStatus=CLOSED' +
      '&from=2000-01-01T00:00:00Z' +
      '&to=2099-12-31T23:59:59Z',
    );

    assert.equal(
      result.summary.totalPolls,
      1,
    );

    assert.equal(
      result.summary.totalResponses,
      2,
    );

    assert.equal(
      result.filters.pollType,
      'RATING',
    );

    assert.equal(
      result.filters.pollStatus,
      'CLOSED',
    );
  });

  // ====================================================
  // INPUT VALIDATION: 8 TESTS
  // ====================================================

  await test('SAI31: Invalid page returns 400', async () => {
    await getAnalytics(
      '?page=0',
      host.accessToken,
      400,
    );
  });

  await test('SAI32: Invalid limit returns 400', async () => {
    await getAnalytics(
      '?limit=101',
      host.accessToken,
      400,
    );
  });

  await test('SAI33: Invalid topLimit returns 400', async () => {
    await getAnalytics(
      '?topLimit=21',
      host.accessToken,
      400,
    );
  });

  await test('SAI34: Invalid poll type returns 400', async () => {
    await getAnalytics(
      '?pollType=INVALID',
      host.accessToken,
      400,
    );
  });

  await test('SAI35: Invalid poll status returns 400', async () => {
    await getAnalytics(
      '?pollStatus=INVALID',
      host.accessToken,
      400,
    );
  });

  await test('SAI36: Invalid timestamp returns 400', async () => {
    await getAnalytics(
      '?from=invalid-date',
      host.accessToken,
      400,
    );
  });

  await test('SAI37: Reversed date range returns 400', async () => {
    await getAnalytics(
      '?from=2026-12-31T00:00:00Z' +
      '&to=2026-12-01T00:00:00Z',
      host.accessToken,
      400,
    );
  });

  await test('SAI38: Unknown query parameter returns 400', async () => {
    await getAnalytics(
      '?unknownParameter=true',
      host.accessToken,
      400,
    );
  });

  // ====================================================
  // EMPTY SESSION: 2 TESTS
  // ====================================================

  await test('SAI39: Empty draft session returns zero counts', async () => {
    const result = await request(
      'GET',
      emptyUrl,
      host.accessToken,
      undefined,
      200,
    );

    assert.equal(
      result.sessionStatus,
      'DRAFT',
    );

    assert.deepEqual(
      result.summary,
      {
        totalParticipants: 0,
        activeParticipants: 0,
        inactiveParticipants: 0,
        totalPolls: 0,
        totalResponses: 0,
        eligibleResponseOpportunities: 0,
        overallParticipationRate: 0,
      },
    );
  });

  await test('SAI40: Empty session returns null and empty values', async () => {
    const result = await request(
      'GET',
      emptyUrl,
      host.accessToken,
      undefined,
      200,
    );

    assert.deepEqual(result.polls, []);
    assert.deepEqual(result.topScorers, []);

    assert.deepEqual(
      result.responseTime,
      {
        minimumMs: null,
        maximumMs: null,
        averageMs: null,
      },
    );

    assert.equal(
      result.quiz.averageScorePerResponse,
      null,
    );

    assert.equal(result.quiz.accuracyRate, 0);

    assert.equal(result.meta.total, 0);
    assert.equal(result.meta.totalPages, 0);
  });

  // ====================================================
  // CLOSE TEMPORARY LIVE SESSION
  // ====================================================

  await request(
    'POST',
    `${SESSION_URL}/sessions/${membershipSession.id}/end`,
    host.accessToken,
    undefined,
    200,
  );
}

// ======================================================
// FINAL TEST EXECUTION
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
  });