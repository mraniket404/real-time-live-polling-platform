const assert = require('node:assert/strict');
const { randomUUID } = require('node:crypto');

const AUTH_URL = 'http://localhost:3001/api/v1';
const SESSION_URL = 'http://localhost:3002/api/v1';
const RESPONSE_URL = 'http://localhost:3003/api/v1';

const HOST_EMAIL = process.env.TEST_HOST_EMAIL;
const HOST_PASSWORD = process.env.TEST_HOST_PASSWORD;

const TOTAL_TESTS = 30;

let passed = 0;
let failed = 0;
let setupFailed = false;

const sleep = (ms) =>
  new Promise((resolve) => setTimeout(resolve, ms));

// ======================================================
// HTTP REQUEST HANDLER
// ======================================================

async function request(
  url,
  method = 'GET',
  token,
  body,
) {
  const headers = {
    'Content-Type': 'application/json',
  };

  if (token) {
    headers.Authorization = `Bearer ${token}`;
  }

  const start = Date.now();

  console.log(`[REQUEST] ${method} ${url}`);

  try {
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
      `[RESPONSE] HTTP ${response.status} | ${
        Date.now() - start
      }ms`,
    );

    if (response.status === 429) {
      console.error(
        '[RATE LIMIT] Wait for the rate-limit window.',
      );
    }

    return {
      status: response.status,
      body: text ? JSON.parse(text) : null,
    };
  } catch (error) {
    const cause =
      error.cause?.code ??
      error.name ??
      'UNKNOWN';

    throw new Error(
      `${method} ${url} failed: ${cause} - ${error.message}`,
      { cause: error },
    );
  }
}

// ======================================================
// ASSERTION HELPERS
// ======================================================

function expectStatus(result, expected) {
  assert.equal(
    result.status,
    expected,
    `Expected HTTP ${expected}, received ${
      result.status
    }: ${
      result.body?.message ?? 'No error message'
    }`,
  );

  return result.body;
}

function expectSuccess(result, action) {
  assert.ok(
    [200, 201, 204].includes(result.status),
    `${action} failed: HTTP ${
      result.status
    } - ${
      result.body?.message ?? 'Unknown error'
    }`,
  );

  return result.body;
}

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
// SERVICE HEALTH CHECKS
// ======================================================

async function checkServices() {
  console.log('\n=== SERVICE HEALTH CHECKS ===');

  const services = [
    ['Auth Service', 3001],
    ['Session Service', 3002],
    ['Response Service', 3003],
  ];

  for (const [name, port] of services) {
    const result = await request(
      `http://localhost:${port}/health/ready`,
    );

    const body = expectStatus(result, 200);

    assert.equal(
      body.status,
      'ok',
      `${name} is not ready`,
    );

    console.log(`READY: ${name}`);
  }
}

// ======================================================
// AUTHENTICATION
// ======================================================

async function login(email, password) {
  const result = await request(
    `${AUTH_URL}/auth/login`,
    'POST',
    undefined,
    { email, password },
  );

  const body = expectStatus(result, 200);

  assert.ok(body.accessToken);
  assert.ok(body.user);

  return {
    user: body.user,
    token: body.accessToken,
  };
}

// ======================================================
// PARTICIPANT CREATION
// ======================================================

async function createParticipant(label) {
  const email =
    `leaderboard-${label.toLowerCase()}-${randomUUID()}@example.com`;

  const password =
    `Test!${randomUUID()}Aa1`;

  const result = await request(
    `${AUTH_URL}/auth/register`,
    'POST',
    undefined,
    {
      name: `Leaderboard Participant ${label}`,
      email,
      password,
    },
  );

  const user = expectStatus(result, 201);

  assert.equal(
    user.role,
    'PARTICIPANT',
  );

  return login(email, password);
}

// ======================================================
// SESSION CREATION
// ======================================================

async function createSession(hostToken) {
  const result = await request(
    `${SESSION_URL}/sessions`,
    'POST',
    hostToken,
    {
      title: `Leaderboard Test ${randomUUID()}`,
      description:
        'Isolated leaderboard integration test',
    },
  );

  const session = expectStatus(result, 201);

  assert.ok(session.id);
  assert.ok(session.joinCode);

  console.log(`Session ID: ${session.id}`);

  return session;
}

// ======================================================
// QUIZ CREATION
// ======================================================

async function createQuiz(
  hostToken,
  sessionId,
  question,
  points,
) {
  const result = await request(
    `${SESSION_URL}/sessions/${sessionId}/polls`,
    'POST',
    hostToken,
    {
      question,
      type: 'SINGLE_CHOICE',
      isQuiz: true,
      points,
      options: [
        {
          text: 'Correct Option',
          isCorrect: true,
        },
        {
          text: 'Incorrect Option',
          isCorrect: false,
        },
      ],
    },
  );

  const poll = expectStatus(result, 201);

  assert.ok(poll.id);
  assert.ok(Array.isArray(poll.options));

  const correctOption = poll.options.find(
    (option) => option.isCorrect === true,
  );

  const incorrectOption = poll.options.find(
    (option) => option.isCorrect === false,
  );

  assert.ok(correctOption);
  assert.ok(incorrectOption);

  return {
    id: poll.id,
    correctOptionId: correctOption.id,
    incorrectOptionId: incorrectOption.id,
  };
}

// ======================================================
// NORMAL POLL CREATION
// ======================================================

async function createNormalPoll(
  hostToken,
  sessionId,
) {
  const result = await request(
    `${SESSION_URL}/sessions/${sessionId}/polls`,
    'POST',
    hostToken,
    {
      question: 'Which technology do you prefer?',
      type: 'SINGLE_CHOICE',
      isQuiz: false,
      points: 0,
      options: [
        {
          text: 'React',
          isCorrect: false,
        },
        {
          text: 'NestJS',
          isCorrect: false,
        },
      ],
    },
  );

  const poll = expectStatus(result, 201);

  assert.ok(poll.id);
  assert.ok(poll.options[0].id);

  return {
    id: poll.id,
    optionId: poll.options[0].id,
  };
}

// ======================================================
// SESSION AND POLL LIFECYCLE
// ======================================================

async function changeSessionStatus(
  token,
  sessionId,
  action,
) {
  const result = await request(
    `${SESSION_URL}/sessions/${sessionId}/${action}`,
    'POST',
    token,
  );

  return expectSuccess(
    result,
    `Session ${action}`,
  );
}

async function changePollStatus(
  token,
  pollId,
  action,
) {
  const result = await request(
    `${SESSION_URL}/polls/${pollId}/${action}`,
    'POST',
    token,
  );

  return expectSuccess(
    result,
    `Poll ${action}`,
  );
}

async function joinSession(
  token,
  joinCode,
) {
  const result = await request(
    `${SESSION_URL}/sessions/join`,
    'POST',
    token,
    { joinCode },
  );

  assert.ok(
    [200, 201].includes(result.status),
    `Join session failed: ${result.status}`,
  );
}

// ======================================================
// ASYNCHRONOUS RESPONSE PROCESSING
// ======================================================

async function waitForProcessed(
  token,
  submissionId,
) {
  const timeoutMs = 30000;
  const start = Date.now();

  while (Date.now() - start < timeoutMs) {
    const result = await request(
      `${SESSION_URL}/submissions/${submissionId}/status`,
      'GET',
      token,
    );

    const body = expectStatus(result, 200);

    if (body.status === 'PROCESSED') {
      console.log(
        `Submission processed: ${submissionId}`,
      );

      return body;
    }

    if (body.status === 'FAILED') {
      throw new Error(
        `Submission failed: ${submissionId}`,
      );
    }

    await sleep(500);
  }

  throw new Error(
    `Submission processing timeout: ${submissionId}`,
  );
}

async function submitAnswer(
  participantToken,
  pollId,
  optionId,
) {
  const result = await request(
    `${SESSION_URL}/polls/${pollId}/responses`,
    'POST',
    participantToken,
    {
      optionIds: [optionId],
    },
  );

  const body = expectStatus(result, 202);

  assert.ok(body.submissionId);

  return waitForProcessed(
    participantToken,
    body.submissionId,
  );
}

// ======================================================
// LEADERBOARD API
// ======================================================

async function getLeaderboard(
  sessionId,
  token,
  query = '',
) {
  return request(
    `${RESPONSE_URL}/sessions/${sessionId}/leaderboard${query}`,
    'GET',
    token,
  );
}

function findParticipant(
  leaderboard,
  participantId,
) {
  const entry = leaderboard.data.find(
    (item) =>
      item.participantId === participantId,
  );

  assert.ok(
    entry,
    `Participant not found: ${participantId}`,
  );

  return entry;
}

// ======================================================
// MAIN INTEGRATION TEST
// ======================================================

async function main() {
  console.log(
    '\n=== LEADERBOARD INTEGRATION TESTS ===',
  );

  if (!HOST_EMAIL || !HOST_PASSWORD) {
    throw new Error(
      'TEST_HOST_EMAIL and TEST_HOST_PASSWORD are required',
    );
  }

  await checkServices();

  // ----------------------------------------------------
  // PHASE 1: CREATE TEST FIXTURES
  // ----------------------------------------------------

  console.log('\n=== TEST FIXTURE SETUP ===');

  const host = await login(
    HOST_EMAIL,
    HOST_PASSWORD,
  );

  assert.equal(host.user.role, 'HOST');

  const participantA =
    await createParticipant('A');

  const participantB =
    await createParticipant('B');

  const participantC =
    await createParticipant('C');

  const participantD =
    await createParticipant('D');

  const outsider =
    await createParticipant('Outsider');

  const session =
    await createSession(host.token);

  const quiz1 = await createQuiz(
    host.token,
    session.id,
    'Leaderboard Quiz One',
    10,
  );

  const quiz2 = await createQuiz(
    host.token,
    session.id,
    'Leaderboard Quiz Two',
    20,
  );

  const draftQuiz = await createQuiz(
    host.token,
    session.id,
    'Leaderboard Draft Quiz',
    100,
  );

  const normalPoll = await createNormalPoll(
    host.token,
    session.id,
  );

  await changeSessionStatus(
    host.token,
    session.id,
    'start',
  );

  for (const participant of [
    participantA,
    participantB,
    participantC,
    participantD,
  ]) {
    await joinSession(
      participant.token,
      session.joinCode,
    );
  }

  // ----------------------------------------------------
  // PHASE 2: PROCESS QUIZ ONE RESPONSES
  // ----------------------------------------------------

  console.log('\n=== QUIZ ONE RESPONSES ===');

  await changePollStatus(
    host.token,
    quiz1.id,
    'open',
  );

  await submitAnswer(
    participantA.token,
    quiz1.id,
    quiz1.correctOptionId,
  );

  await submitAnswer(
    participantB.token,
    quiz1.id,
    quiz1.correctOptionId,
  );

  await submitAnswer(
    participantC.token,
    quiz1.id,
    quiz1.correctOptionId,
  );

  await changePollStatus(
    host.token,
    quiz1.id,
    'close',
  );

  // ----------------------------------------------------
  // PHASE 3: PROCESS QUIZ TWO RESPONSES
  // ----------------------------------------------------

  console.log('\n=== QUIZ TWO RESPONSES ===');

  await changePollStatus(
    host.token,
    quiz2.id,
    'open',
  );

  await submitAnswer(
    participantA.token,
    quiz2.id,
    quiz2.correctOptionId,
  );

  await submitAnswer(
    participantB.token,
    quiz2.id,
    quiz2.incorrectOptionId,
  );

  await submitAnswer(
    participantC.token,
    quiz2.id,
    quiz2.incorrectOptionId,
  );

  // Quiz two intentionally remains OPEN.

  // ----------------------------------------------------
  // PHASE 4: NORMAL POLL RESPONSE
  // ----------------------------------------------------

  await changePollStatus(
    host.token,
    normalPoll.id,
    'open',
  );

  await submitAnswer(
    participantD.token,
    normalPoll.id,
    normalPoll.optionId,
  );

  await changePollStatus(
    host.token,
    normalPoll.id,
    'close',
  );

  console.log('\nAll test fixtures are ready.');

  // ----------------------------------------------------
  // PHASE 5: AUTHENTICATION AND AUTHORIZATION
  // ----------------------------------------------------

  await test(
    'LI01: Missing JWT returns 401',
    async () => {
      expectStatus(
        await getLeaderboard(session.id),
        401,
      );
    },
  );

  await test(
    'LI02: Invalid JWT returns 401',
    async () => {
      expectStatus(
        await getLeaderboard(
          session.id,
          'invalid-token',
        ),
        401,
      );
    },
  );

  await test(
    'LI03: Invalid session UUID returns 400',
    async () => {
      expectStatus(
        await getLeaderboard(
          'invalid-uuid',
          host.token,
        ),
        400,
      );
    },
  );

  await test(
    'LI04: Missing session returns 404',
    async () => {
      expectStatus(
        await getLeaderboard(
          randomUUID(),
          host.token,
        ),
        404,
      );
    },
  );

  await test(
    'LI05: Non-member participant returns 403',
    async () => {
      expectStatus(
        await getLeaderboard(
          session.id,
          outsider.token,
        ),
        403,
      );
    },
  );

  // ----------------------------------------------------
  // PHASE 6: HOST LEADERBOARD
  // ----------------------------------------------------

  const hostLeaderboard = expectStatus(
    await getLeaderboard(
      session.id,
      host.token,
    ),
    200,
  );

  await test(
    'LI06: Host receives session leaderboard',
    async () => {
      assert.equal(
        hostLeaderboard.sessionId,
        session.id,
      );

      assert.equal(
        hostLeaderboard.sessionStatus,
        'LIVE',
      );
    },
  );

  await test(
    'LI07: All four joined participants included',
    async () => {
      assert.equal(
        hostLeaderboard.totalParticipants,
        4,
      );

      assert.equal(
        hostLeaderboard.data.length,
        4,
      );
    },
  );

  await test(
    'LI08: Open and closed quizzes included',
    async () => {
      assert.equal(
        hostLeaderboard.totalQuizPolls,
        2,
      );

      assert.equal(
        hostLeaderboard.maximumScore,
        30,
      );
    },
  );

  await test(
    'LI09: Participant A has 30 points and rank 1',
    async () => {
      const entry = findParticipant(
        hostLeaderboard,
        participantA.user.id,
      );

      assert.equal(entry.totalScore, 30);
      assert.equal(entry.rank, 1);
      assert.equal(entry.correctAnswers, 2);
      assert.equal(entry.attemptedQuestions, 2);
    },
  );

  await test(
    'LI10: Participant B has 10 points and rank 2',
    async () => {
      const entry = findParticipant(
        hostLeaderboard,
        participantB.user.id,
      );

      assert.equal(entry.totalScore, 10);
      assert.equal(entry.rank, 2);
      assert.equal(entry.correctAnswers, 1);
      assert.equal(entry.attemptedQuestions, 2);
    },
  );

  await test(
    'LI11: Participant C has 10 points and rank 2',
    async () => {
      const entry = findParticipant(
        hostLeaderboard,
        participantC.user.id,
      );

      assert.equal(entry.totalScore, 10);
      assert.equal(entry.rank, 2);
      assert.equal(entry.correctAnswers, 1);
    },
  );

  await test(
    'LI12: Zero-score participant has rank 3',
    async () => {
      const entry = findParticipant(
        hostLeaderboard,
        participantD.user.id,
      );

      assert.equal(entry.totalScore, 0);
      assert.equal(entry.rank, 3);
      assert.equal(entry.attemptedQuestions, 0);
      assert.equal(entry.correctAnswers, 0);
      assert.equal(entry.averageResponseTimeMs, null);
    },
  );

  await test(
    'LI13: Draft quiz and normal poll excluded',
    async () => {
      assert.equal(
        hostLeaderboard.totalQuizPolls,
        2,
      );

      assert.equal(
        hostLeaderboard.maximumScore,
        30,
      );

      const entry = findParticipant(
        hostLeaderboard,
        participantD.user.id,
      );

      assert.equal(entry.attemptedQuestions, 0);
    },
  );

  await test(
    'LI14: Response times are valid numbers',
    async () => {
      for (const participant of [
        participantA,
        participantB,
        participantC,
      ]) {
        const entry = findParticipant(
          hostLeaderboard,
          participant.user.id,
        );

        assert.equal(
          typeof entry.averageResponseTimeMs,
          'number',
        );

        assert.ok(
          Number.isFinite(
            entry.averageResponseTimeMs,
          ),
        );

        assert.ok(
          entry.averageResponseTimeMs >= 0,
        );
      }
    },
  );

  // ----------------------------------------------------
  // PHASE 7: PARTICIPANT QUIZ VISIBILITY
  // ----------------------------------------------------

  const participantLeaderboard = expectStatus(
    await getLeaderboard(
      session.id,
      participantA.token,
    ),
    200,
  );

  await test(
    'LI15: Joined participant receives leaderboard',
    async () => {
      assert.equal(
        participantLeaderboard.sessionId,
        session.id,
      );

      assert.equal(
        participantLeaderboard.totalParticipants,
        4,
      );
    },
  );

  await test(
    'LI16: Participant sees only closed quizzes',
    async () => {
      assert.equal(
        participantLeaderboard.totalQuizPolls,
        1,
      );

      assert.equal(
        participantLeaderboard.maximumScore,
        10,
      );
    },
  );

  await test(
    'LI17: Open quiz score is not exposed',
    async () => {
      const entry = findParticipant(
        participantLeaderboard,
        participantA.user.id,
      );

      assert.equal(entry.totalScore, 10);
      assert.equal(entry.attemptedQuestions, 1);
      assert.equal(entry.correctAnswers, 1);
    },
  );

  await test(
    'LI18: Participant leaderboard preserves tied ranks',
    async () => {
      for (const participant of [
        participantA,
        participantB,
        participantC,
      ]) {
        const entry = findParticipant(
          participantLeaderboard,
          participant.user.id,
        );

        assert.equal(entry.totalScore, 10);
        assert.equal(entry.rank, 1);
      }

      const zeroScore = findParticipant(
        participantLeaderboard,
        participantD.user.id,
      );

      assert.equal(zeroScore.rank, 2);
    },
  );

  // ----------------------------------------------------
  // PHASE 8: PAGINATION
  // ----------------------------------------------------

  await test(
    'LI19: Default pagination is correct',
    async () => {
      assert.deepEqual(
        hostLeaderboard.meta,
        {
          page: 1,
          limit: 10,
          total: 4,
          totalPages: 1,
        },
      );
    },
  );

  await test(
    'LI20: Page one contains two participants',
    async () => {
      const body = expectStatus(
        await getLeaderboard(
          session.id,
          host.token,
          '?page=1&limit=2',
        ),
        200,
      );

      assert.equal(body.data.length, 2);
      assert.equal(body.meta.totalPages, 2);
      assert.equal(body.data[0].rank, 1);

      assert.deepEqual(
        body.data,
        hostLeaderboard.data.slice(0, 2),
      );
    },
  );

  await test(
    'LI21: Page two preserves global ranks',
    async () => {
      const body = expectStatus(
        await getLeaderboard(
          session.id,
          host.token,
          '?page=2&limit=2',
        ),
        200,
      );

      assert.equal(body.data.length, 2);
      assert.equal(body.data[0].rank, 2);
      assert.equal(body.data[1].rank, 3);

      assert.deepEqual(
        body.data,
        hostLeaderboard.data.slice(2, 4),
      );
    },
  );

  await test(
    'LI22: Out-of-range page returns empty data',
    async () => {
      const body = expectStatus(
        await getLeaderboard(
          session.id,
          host.token,
          '?page=100&limit=10',
        ),
        200,
      );

      assert.deepEqual(body.data, []);
      assert.equal(body.meta.total, 4);
    },
  );

  // ----------------------------------------------------
  // PHASE 9: QUERY VALIDATION
  // ----------------------------------------------------

  await test(
    'LI23: Zero page returns 400',
    async () => {
      expectStatus(
        await getLeaderboard(
          session.id,
          host.token,
          '?page=0',
        ),
        400,
      );
    },
  );

  await test(
    'LI24: Invalid page returns 400',
    async () => {
      expectStatus(
        await getLeaderboard(
          session.id,
          host.token,
          '?page=abc',
        ),
        400,
      );
    },
  );

  await test(
    'LI25: Limit above maximum returns 400',
    async () => {
      expectStatus(
        await getLeaderboard(
          session.id,
          host.token,
          '?limit=101',
        ),
        400,
      );
    },
  );

  await test(
    'LI26: Unknown query parameter returns 400',
    async () => {
      expectStatus(
        await getLeaderboard(
          session.id,
          host.token,
          '?includeOpenQuizzes=true',
        ),
        400,
      );
    },
  );

  // ----------------------------------------------------
  // PHASE 10: CLOSED QUIZ VISIBILITY
  // ----------------------------------------------------

  await changePollStatus(
    host.token,
    quiz2.id,
    'close',
  );

  await test(
    'LI27: Closed quiz scores become visible',
    async () => {
      const body = expectStatus(
        await getLeaderboard(
          session.id,
          participantA.token,
        ),
        200,
      );

      assert.equal(body.totalQuizPolls, 2);
      assert.equal(body.maximumScore, 30);

      const entry = findParticipant(
        body,
        participantA.user.id,
      );

      assert.equal(entry.totalScore, 30);
      assert.equal(entry.rank, 1);
    },
  );

  await test(
    'LI28: Host and participant scores match after quiz closes',
    async () => {
      const hostResult = expectStatus(
        await getLeaderboard(
          session.id,
          host.token,
        ),
        200,
      );

      const participantResult = expectStatus(
        await getLeaderboard(
          session.id,
          participantA.token,
        ),
        200,
      );

      assert.deepEqual(
        hostResult.data,
        participantResult.data,
      );
    },
  );

  // ----------------------------------------------------
  // PHASE 11: ENDED SESSION
  // ----------------------------------------------------

  await changeSessionStatus(
    host.token,
    session.id,
    'end',
  );

  await test(
    'LI29: Joined participant can view ended session leaderboard',
    async () => {
      const body = expectStatus(
        await getLeaderboard(
          session.id,
          participantA.token,
        ),
        200,
      );

      assert.equal(
        body.sessionStatus,
        'ENDED',
      );

      assert.equal(body.maximumScore, 30);
      assert.equal(body.totalQuizPolls, 2);
    },
  );

  await test(
    'LI30: Outsider cannot view ended session leaderboard',
    async () => {
      expectStatus(
        await getLeaderboard(
          session.id,
          outsider.token,
        ),
        403,
      );
    },
  );

  // ----------------------------------------------------
  // FINAL FIXTURE INFORMATION
  // ----------------------------------------------------

  console.log('\n=== RETAINED TEST FIXTURES ===');

  console.log(`Session ID     : ${session.id}`);
  console.log(`Quiz One ID    : ${quiz1.id}`);
  console.log(`Quiz Two ID    : ${quiz2.id}`);
  console.log(`Draft Quiz ID  : ${draftQuiz.id}`);
  console.log(`Normal Poll ID : ${normalPoll.id}`);

  console.log('\nExpected final leaderboard:');

  console.table([
    {
      participant: 'A',
      score: 30,
      rank: 1,
    },
    {
      participant: 'B',
      score: 10,
      rank: 2,
    },
    {
      participant: 'C',
      score: 10,
      rank: 2,
    },
    {
      participant: 'D',
      score: 0,
      rank: 3,
    },
  ]);
}

// ======================================================
// EXECUTION AND FINAL REPORT
// ======================================================

const executionStart = Date.now();

main()
  .catch((error) => {
    setupFailed = true;

    console.error(
      '\nFATAL SETUP OR LIFECYCLE ERROR',
    );

    console.error(error.message);
  })
  .finally(() => {
    const executed = passed + failed;

    const notExecuted = Math.max(
      0,
      TOTAL_TESTS - executed,
    );

    const duration = (
      (Date.now() - executionStart) / 1000
    ).toFixed(2);

    console.log(
      '\n==============================================',
    );

    console.log('              FINAL RESULTS');

    console.log(
      '==============================================',
    );

    console.log(`Passed       : ${passed}`);
    console.log(`Failed       : ${failed}`);
    console.log(`Not Executed : ${notExecuted}`);
    console.log(`Executed     : ${executed}`);
    console.log(`Total Planned: ${TOTAL_TESTS}`);
    console.log(
      `Setup Error  : ${setupFailed ? 'YES' : 'NO'}`,
    );
    console.log(`Duration     : ${duration}s`);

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

    console.log(
      '==============================================',
    );
  });