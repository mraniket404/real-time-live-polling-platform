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
// HTTP REQUEST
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
    `[HTTP] ${method} ${url} -> ${
      response.status
    } | ${Date.now() - start}ms`,
  );

  let data = null;

  if (text) {
    try {
      data = JSON.parse(text);
    } catch {
      data = text;
    }
  }

  return {
    status: response.status,
    body: data,
  };
}

function expectStatus(result, expected) {
  assert.equal(
    result.status,
    expected,
    `Expected HTTP ${expected}, received ${
      result.status
    }: ${JSON.stringify(result.body)}`,
  );

  return result.body;
}

function expectSuccess(result) {
  assert.ok(
    [200, 201, 204].includes(result.status),
    `Unexpected HTTP ${result.status}: ${
      JSON.stringify(result.body)
    }`,
  );

  return result.body;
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
  const result = expectStatus(
    await request(
      `${AUTH_URL}/auth/login`,
      'POST',
      undefined,
      { email, password },
    ),
    200,
  );

  assert.ok(result.accessToken);

  return {
    token: result.accessToken,
    user: result.user,
  };
}

async function createParticipant(label) {
  const email =
    `analytics-${randomUUID()}@example.com`;

  const password =
    `Test!${randomUUID()}Aa1`;

  expectStatus(
    await request(
      `${AUTH_URL}/auth/register`,
      'POST',
      undefined,
      {
        name: `Analytics Participant ${label}`,
        email,
        password,
      },
    ),
    201,
  );

  return login(email, password);
}

// ======================================================
// SESSION AND POLL HELPERS
// ======================================================

async function createPoll(
  sessionId,
  token,
  configuration,
) {
  return expectStatus(
    await request(
      `${SESSION_URL}/sessions/${sessionId}/polls`,
      'POST',
      token,
      configuration,
    ),
    201,
  );
}

async function openPoll(pollId, token) {
  expectSuccess(
    await request(
      `${SESSION_URL}/polls/${pollId}/open`,
      'POST',
      token,
    ),
  );
}

async function closePoll(pollId, token) {
  expectSuccess(
    await request(
      `${SESSION_URL}/polls/${pollId}/close`,
      'POST',
      token,
    ),
  );
}

async function joinSession(joinCode, token) {
  expectSuccess(
    await request(
      `${SESSION_URL}/sessions/join`,
      'POST',
      token,
      { joinCode },
    ),
  );
}

// ======================================================
// SUBMISSION PROCESSING
// ======================================================

async function waitForProcessed(
  submissionId,
  token,
) {
  const start = Date.now();

  while (Date.now() - start < 30000) {
    const result = expectStatus(
      await request(
        `${SESSION_URL}/submissions/${submissionId}/status`,
        'GET',
        token,
      ),
      200,
    );

    if (result.status === 'PROCESSED') {
      return result;
    }

    if (result.status === 'FAILED') {
      throw new Error(
        'Kafka response processing failed',
      );
    }

    await sleep(500);
  }

  throw new Error(
    'Response processing timeout',
  );
}

async function submitResponse(
  pollId,
  token,
  answer,
) {
  const submission = expectStatus(
    await request(
      `${SESSION_URL}/polls/${pollId}/responses`,
      'POST',
      token,
      answer,
    ),
    202,
  );

  assert.ok(submission.submissionId);

  return waitForProcessed(
    submission.submissionId,
    token,
  );
}

// ======================================================
// ANALYTICS HELPERS
// ======================================================

async function getAnalytics(pollId, token) {
  return expectStatus(
    await request(
      `${RESPONSE_URL}/polls/${pollId}/analytics`,
      'GET',
      token,
    ),
    200,
  );
}

function verifyResponseTime(statistics) {
  assert.ok(statistics);

  assert.equal(
    typeof statistics.minimumMs,
    'number',
  );

  assert.equal(
    typeof statistics.maximumMs,
    'number',
  );

  assert.equal(
    typeof statistics.averageMs,
    'number',
  );

  assert.ok(
    Number.isFinite(statistics.minimumMs),
  );

  assert.ok(
    Number.isFinite(statistics.maximumMs),
  );

  assert.ok(
    Number.isFinite(statistics.averageMs),
  );

  assert.ok(statistics.minimumMs >= 0);

  assert.ok(
    statistics.averageMs >= statistics.minimumMs,
  );

  assert.ok(
    statistics.maximumMs >= statistics.averageMs,
  );
}

function verifyEmptyResponseTime(statistics) {
  assert.deepEqual(statistics, {
    minimumMs: null,
    maximumMs: null,
    averageMs: null,
  });
}

// ======================================================
// MAIN TEST EXECUTION
// ======================================================

async function main() {
  console.log(
    '\n=== POLL ANALYTICS INTEGRATION TESTS ===',
  );

  assert.ok(
    HOST_EMAIL,
    'TEST_HOST_EMAIL is missing',
  );

  assert.ok(
    HOST_PASSWORD,
    'TEST_HOST_PASSWORD is missing',
  );

  // ----------------------------------------------------
  // PHASE 1: SERVICE HEALTH
  // ----------------------------------------------------

  for (const port of [3001, 3002, 3003]) {
    const health = expectStatus(
      await request(
        `http://localhost:${port}/health/ready`,
      ),
      200,
    );

    assert.equal(health.status, 'ok');
  }

  // ----------------------------------------------------
  // PHASE 2: AUTHENTICATION
  // ----------------------------------------------------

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

  const outsider =
    await createParticipant('Outsider');

  // ----------------------------------------------------
  // PHASE 3: CREATE SESSION
  // ----------------------------------------------------

  const session = expectStatus(
    await request(
      `${SESSION_URL}/sessions`,
      'POST',
      host.token,
      {
        title: `Poll Analytics ${randomUUID()}`,

        description:
          'Poll analytics integration test',
      },
    ),
    201,
  );

  // ----------------------------------------------------
  // PHASE 4: CREATE QUIZ
  // ----------------------------------------------------

  const quiz = await createPoll(
    session.id,
    host.token,
    {
      question:
        'Which technology processes events?',

      type: 'SINGLE_CHOICE',

      isQuiz: true,

      points: 10,

      options: [
        {
          text: 'Apache Kafka',
          isCorrect: true,
        },
        {
          text: 'HTML',
          isCorrect: false,
        },
      ],
    },
  );

  // ----------------------------------------------------
  // CREATE MULTIPLE-CHOICE POLL
  // ----------------------------------------------------

  const multiple = await createPoll(
    session.id,
    host.token,
    {
      question:
        'Which technologies do you use?',

      type: 'MULTIPLE_CHOICE',

      isQuiz: false,

      options: [
        { text: 'React' },
        { text: 'NestJS' },
        { text: 'PostgreSQL' },
      ],
    },
  );

  // ----------------------------------------------------
  // CREATE RATING POLL
  // ----------------------------------------------------

  const rating = await createPoll(
    session.id,
    host.token,
    {
      question: 'Rate this session',

      type: 'RATING',

      isQuiz: false,

      ratingMin: 1,

      ratingMax: 5,
    },
  );

  // ----------------------------------------------------
  // CREATE SHORT-TEXT POLL
  // ----------------------------------------------------

  const shortText = await createPoll(
    session.id,
    host.token,
    {
      question: 'Share your feedback',

      type: 'SHORT_TEXT',

      isQuiz: false,
    },
  );

  // ----------------------------------------------------
  // CREATE EMPTY POLL
  // ----------------------------------------------------

  const empty = await createPoll(
    session.id,
    host.token,
    {
      question: 'Empty quiz analytics test',

      type: 'SINGLE_CHOICE',

      isQuiz: true,

      points: 5,

      options: [
        {
          text: 'Correct',
          isCorrect: true,
        },
        {
          text: 'Incorrect',
          isCorrect: false,
        },
      ],
    },
  );

  // ----------------------------------------------------
  // PHASE 5: AUTHORIZATION TESTS
  // ----------------------------------------------------

  await test(
    'AI01: Missing JWT returns 401',
    async () => {
      expectStatus(
        await request(
          `${RESPONSE_URL}/polls/${quiz.id}/analytics`,
        ),
        401,
      );
    },
  );

  await test(
    'AI02: Invalid JWT returns 401',
    async () => {
      expectStatus(
        await request(
          `${RESPONSE_URL}/polls/${quiz.id}/analytics`,
          'GET',
          'invalid-token',
        ),
        401,
      );
    },
  );

  await test(
    'AI03: Participant access returns 403',
    async () => {
      expectStatus(
        await request(
          `${RESPONSE_URL}/polls/${quiz.id}/analytics`,
          'GET',
          participantA.token,
        ),
        403,
      );
    },
  );

  await test(
    'AI04: Outsider access returns 403',
    async () => {
      expectStatus(
        await request(
          `${RESPONSE_URL}/polls/${quiz.id}/analytics`,
          'GET',
          outsider.token,
        ),
        403,
      );
    },
  );

  await test(
    'AI05: Invalid UUID returns 400',
    async () => {
      expectStatus(
        await request(
          `${RESPONSE_URL}/polls/invalid-id/analytics`,
          'GET',
          host.token,
        ),
        400,
      );
    },
  );

  await test(
    'AI06: Missing poll returns 404',
    async () => {
      expectStatus(
        await request(
          `${RESPONSE_URL}/polls/${randomUUID()}/analytics`,
          'GET',
          host.token,
        ),
        404,
      );
    },
  );

  await test(
    'AI07: Host can retrieve draft analytics',
    async () => {
      const analytics = await getAnalytics(
        quiz.id,
        host.token,
      );

      assert.equal(analytics.status, 'DRAFT');

      assert.equal(analytics.totalResponses, 0);

      assert.equal(analytics.totalParticipants, 0);
    },
  );

  // ----------------------------------------------------
  // PHASE 6: START SESSION
  // ----------------------------------------------------

  expectSuccess(
    await request(
      `${SESSION_URL}/sessions/${session.id}/start`,
      'POST',
      host.token,
    ),
  );

  for (const participant of [
    participantA,
    participantB,
    participantC,
  ]) {
    await joinSession(
      session.joinCode,
      participant.token,
    );
  }

  // ----------------------------------------------------
  // PHASE 7: QUIZ RESPONSES
  // ----------------------------------------------------

  await openPoll(
    quiz.id,
    host.token,
  );

  const correctOption = quiz.options.find(
    (option) => option.isCorrect,
  );

  const incorrectOption = quiz.options.find(
    (option) => !option.isCorrect,
  );

  assert.ok(correctOption);
  assert.ok(incorrectOption);

  await submitResponse(
    quiz.id,
    participantA.token,
    {
      optionIds: [correctOption.id],
    },
  );

  await submitResponse(
    quiz.id,
    participantB.token,
    {
      optionIds: [incorrectOption.id],
    },
  );

  await closePoll(
    quiz.id,
    host.token,
  );

  const quizAnalytics = await getAnalytics(
    quiz.id,
    host.token,
  );

  await test(
    'AI08: Quiz total responses',
    async () => {
      assert.equal(
        quizAnalytics.totalResponses,
        2,
      );
    },
  );

  await test(
    'AI09: Quiz total participants',
    async () => {
      assert.equal(
        quizAnalytics.totalParticipants,
        3,
      );
    },
  );

  await test(
    'AI10: Participation rate is 66.67%',
    async () => {
      assert.equal(
        quizAnalytics.participationRate,
        66.67,
      );
    },
  );

  await test(
    'AI11: One participant unanswered',
    async () => {
      assert.equal(
        quizAnalytics.unansweredParticipants,
        1,
      );
    },
  );

  await test(
    'AI12: Correct and incorrect counts',
    async () => {
      assert.equal(
        quizAnalytics.quiz.correctResponses,
        1,
      );

      assert.equal(
        quizAnalytics.quiz.incorrectResponses,
        1,
      );
    },
  );

  await test(
    'AI13: Quiz accuracy is 50%',
    async () => {
      assert.equal(
        quizAnalytics.quiz.accuracyRate,
        50,
      );
    },
  );

  await test(
    'AI14: Quiz score statistics',
    async () => {
      assert.deepEqual(
        quizAnalytics.quiz,
        {
          maximumPoints: 10,

          correctResponses: 1,

          incorrectResponses: 1,

          accuracyRate: 50,

          averageScore: 5,

          minimumScore: 0,

          maximumScore: 10,

          totalScore: 10,
        },
      );
    },
  );

  await test(
    'AI15: Quiz response time statistics',
    async () => {
      verifyResponseTime(
        quizAnalytics.responseTime,
      );
    },
  );

  await test(
    'AI16: Quiz option distribution',
    async () => {
      assert.equal(
        quizAnalytics.options.length,
        2,
      );

      for (const option of quizAnalytics.options) {
        assert.equal(option.votes, 1);

        assert.equal(option.percentage, 50);

        assert.equal(
          Object.hasOwn(option, 'isCorrect'),
          false,
        );
      }
    },
  );

  await test(
    'AI17: Joined participant cannot access analytics',
    async () => {
      expectStatus(
        await request(
          `${RESPONSE_URL}/polls/${quiz.id}/analytics`,
          'GET',
          participantA.token,
        ),
        403,
      );
    },
  );

  // ----------------------------------------------------
  // PHASE 8: MULTIPLE-CHOICE RESPONSES
  // ----------------------------------------------------

  await openPoll(
    multiple.id,
    host.token,
  );

  const optionA = multiple.options[0].id;
  const optionB = multiple.options[1].id;
  const optionC = multiple.options[2].id;

  await submitResponse(
    multiple.id,
    participantA.token,
    {
      optionIds: [optionA, optionB],
    },
  );

  await submitResponse(
    multiple.id,
    participantB.token,
    {
      optionIds: [optionA, optionC],
    },
  );

  await closePoll(
    multiple.id,
    host.token,
  );

  const multipleAnalytics =
    await getAnalytics(
      multiple.id,
      host.token,
    );

  await test(
    'AI18: Multiple-choice response count',
    async () => {
      assert.equal(
        multipleAnalytics.totalResponses,
        2,
      );
    },
  );

  await test(
    'AI19: Multiple-choice option distribution',
    async () => {
      const distribution = new Map(
        multipleAnalytics.options.map(
          (option) => [
            option.optionId,
            option,
          ],
        ),
      );

      assert.equal(
        distribution.get(optionA).votes,
        2,
      );

      assert.equal(
        distribution.get(optionA).percentage,
        100,
      );

      assert.equal(
        distribution.get(optionB).votes,
        1,
      );

      assert.equal(
        distribution.get(optionB).percentage,
        50,
      );

      assert.equal(
        distribution.get(optionC).votes,
        1,
      );

      assert.equal(
        distribution.get(optionC).percentage,
        50,
      );
    },
  );

  await test(
    'AI20: Non-quiz statistics remain null',
    async () => {
      assert.equal(
        multipleAnalytics.quiz,
        null,
      );

      assert.equal(
        multipleAnalytics.shortText,
        null,
      );

      assert.equal(
        multipleAnalytics.rating,
        null,
      );
    },
  );

  // ----------------------------------------------------
  // PHASE 9: RATING RESPONSES
  // ----------------------------------------------------

  await openPoll(
    rating.id,
    host.token,
  );

  await submitResponse(
    rating.id,
    participantA.token,
    {
      ratingValue: 5,
    },
  );

  await submitResponse(
    rating.id,
    participantB.token,
    {
      ratingValue: 3,
    },
  );

  await closePoll(
    rating.id,
    host.token,
  );

  const ratingAnalytics =
    await getAnalytics(
      rating.id,
      host.token,
    );

  await test(
    'AI21: Average rating is 4',
    async () => {
      assert.equal(
        ratingAnalytics.rating.average,
        4,
      );
    },
  );

  await test(
    'AI22: Rating distribution includes zero counts',
    async () => {
      assert.deepEqual(
        ratingAnalytics.rating.distribution,
        [
          {
            rating: 1,
            count: 0,
            percentage: 0,
          },
          {
            rating: 2,
            count: 0,
            percentage: 0,
          },
          {
            rating: 3,
            count: 1,
            percentage: 50,
          },
          {
            rating: 4,
            count: 0,
            percentage: 0,
          },
          {
            rating: 5,
            count: 1,
            percentage: 50,
          },
        ],
      );
    },
  );

  await test(
    'AI23: Rating response time and null fields',
    async () => {
      verifyResponseTime(
        ratingAnalytics.responseTime,
      );

      assert.equal(
        ratingAnalytics.options,
        null,
      );

      assert.equal(
        ratingAnalytics.quiz,
        null,
      );

      assert.equal(
        ratingAnalytics.shortText,
        null,
      );
    },
  );

  // ----------------------------------------------------
  // PHASE 10: SHORT-TEXT RESPONSES
  // ----------------------------------------------------

  await openPoll(
    shortText.id,
    host.token,
  );

  const answerA = 'Great';

  const answerB = 'Very useful session';

  await submitResponse(
    shortText.id,
    participantA.token,
    {
      textAnswer: answerA,
    },
  );

  await submitResponse(
    shortText.id,
    participantB.token,
    {
      textAnswer: answerB,
    },
  );

  await closePoll(
    shortText.id,
    host.token,
  );

  const textAnalytics =
    await getAnalytics(
      shortText.id,
      host.token,
    );

  await test(
    'AI24: Short-text total answers',
    async () => {
      assert.equal(
        textAnalytics.shortText.totalAnswers,
        2,
      );
    },
  );

  await test(
    'AI25: Short-text length statistics',
    async () => {
      assert.deepEqual(
        textAnalytics.shortText,
        {
          totalAnswers: 2,

          minimumLength: 5,

          maximumLength: 19,

          averageLength: 12,
        },
      );
    },
  );

  await test(
    'AI26: Raw text answers are not exposed',
    async () => {
      const serialized =
        JSON.stringify(textAnalytics);

      assert.equal(
        serialized.includes(answerA),
        false,
      );

      assert.equal(
        serialized.includes(answerB),
        false,
      );

      assert.equal(
        textAnalytics.options,
        null,
      );

      assert.equal(
        textAnalytics.rating,
        null,
      );

      assert.equal(
        textAnalytics.quiz,
        null,
      );
    },
  );

  // ----------------------------------------------------
  // PHASE 11: EMPTY QUIZ
  // ----------------------------------------------------

  await openPoll(
    empty.id,
    host.token,
  );

  await closePoll(
    empty.id,
    host.token,
  );

  const emptyAnalytics =
    await getAnalytics(
      empty.id,
      host.token,
    );

  await test(
    'AI27: Empty quiz participation statistics',
    async () => {
      assert.equal(
        emptyAnalytics.totalResponses,
        0,
      );

      assert.equal(
        emptyAnalytics.totalParticipants,
        3,
      );

      assert.equal(
        emptyAnalytics.participationRate,
        0,
      );

      assert.equal(
        emptyAnalytics.unansweredParticipants,
        3,
      );
    },
  );

  await test(
    'AI28: Empty quiz response time is null',
    async () => {
      verifyEmptyResponseTime(
        emptyAnalytics.responseTime,
      );
    },
  );

  await test(
    'AI29: Empty quiz score statistics',
    async () => {
      assert.deepEqual(
        emptyAnalytics.quiz,
        {
          maximumPoints: 5,

          correctResponses: 0,

          incorrectResponses: 0,

          accuracyRate: 0,

          averageScore: null,

          minimumScore: null,

          maximumScore: null,

          totalScore: 0,
        },
      );
    },
  );

  // ----------------------------------------------------
  // PHASE 12: END SESSION
  // ----------------------------------------------------

  expectSuccess(
    await request(
      `${SESSION_URL}/sessions/${session.id}/end`,
      'POST',
      host.token,
    ),
  );

  await test(
    'AI30: Analytics remains accessible after session ends',
    async () => {
      const analytics = await getAnalytics(
        quiz.id,
        host.token,
      );

      assert.equal(
        analytics.totalResponses,
        2,
      );

      assert.equal(
        analytics.quiz.totalScore,
        10,
      );

      assert.equal(
        analytics.status,
        'CLOSED',
      );

      assert.ok(
        !Number.isNaN(
          Date.parse(analytics.generatedAt),
        ),
      );
    },
  );

  console.log(
    '\nRetained test session:',
    session.id,
  );
}

// ======================================================
// FINAL EXECUTION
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