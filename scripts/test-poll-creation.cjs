
const assert = require('node:assert/strict');
const path = require('node:path');
const { randomUUID } = require('node:crypto');
const { execFileSync } = require('node:child_process');

const authDirectory = path.resolve(
  __dirname,
  '../services/auth-service',
);

require(
  path.join(authDirectory, 'node_modules/dotenv'),
).config({
  path: path.join(authDirectory, '.env'),
  quiet: true,
});

const AUTH_URL = 'http://localhost:3001/api/v1';
const SESSION_URL = 'http://localhost:3002/api/v1';

const password = process.env.SEED_PASSWORD;

const runId = randomUUID().slice(0, 8);

let passed = 0;
let failed = 0;

let hostToken;
let secondHostToken;
let participantToken;

let sessionId;
let endedSessionId;

const createdPolls = [];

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
    data = text ? JSON.parse(text) : null;
  } catch {
    data = text;
  }

  return {
    status: response.status,
    data,
  };
}

async function test(name, callback) {
  try {
    await callback();

    passed++;

    console.log(`[PASS] ${name}`);
  } catch (error) {
    failed++;

    console.error(`[FAIL] ${name}`);
    console.error(error.message);
  }
}

function expectStatus(response, expected) {
  assert.equal(
    response.status,
    expected,
    JSON.stringify(response.data),
  );
}

async function login(email) {
  const response = await request(
    `${AUTH_URL}/auth/login`,
    'POST',
    undefined,
    {
      email,
      password,
    },
  );

  expectStatus(response, 200);

  assert.ok(response.data.accessToken);

  return response.data.accessToken;
}

async function createSession(title) {
  const response = await request(
    `${SESSION_URL}/sessions`,
    'POST',
    hostToken,
    {
      title,
      description: 'Poll creation integration testing',
    },
  );

  expectStatus(response, 201);

  return response.data.id;
}

function choicePoll(overrides = {}) {
  return {
    question: 'Which language do you prefer?',
    type: 'SINGLE_CHOICE',
    options: [
      { text: 'JavaScript' },
      { text: 'Java' },
      { text: 'Python' },
    ],
    ...overrides,
  };
}

async function createPoll(
  body,
  token = hostToken,
  targetSessionId = sessionId,
) {
  return request(
    `${SESSION_URL}/sessions/${targetSessionId}/polls`,
    'POST',
    token,
    body,
  );
}

function rememberPoll(response, expectedType) {
  expectStatus(response, 201);

  const poll = response.data;

  assert.ok(poll.id);
  assert.equal(poll.sessionId, sessionId);
  assert.equal(poll.type, expectedType);
  assert.equal(poll.status, 'DRAFT');
  assert.equal(poll.openedAt, null);
  assert.equal(poll.closedAt, null);

  createdPolls.push(poll);

  return poll;
}

function queryDatabase(sql) {
  return execFileSync(
    'docker',
    [
      'exec',
      'live-polling-postgres',
      'psql',
      '-U',
      'postgres',
      '-d',
      'live_polling_db',
      '-v',
      'ON_ERROR_STOP=1',
      '-t',
      '-A',
      '-c',
      sql,
    ],
    {
      encoding: 'utf8',
    },
  ).trim();
}

async function main() {
  assert.ok(
    password,
    'SEED_PASSWORD is missing in Auth Service .env',
  );

  assert.equal(
    process.env.DB_NAME,
    'live_polling_db',
    'Unexpected database configuration',
  );

  console.log('\n=== POLL CREATION API TESTS ===\n');

  hostToken = await login('host1@example.com');

  secondHostToken = await login(
    'host2@example.com',
  );

  participantToken = await login(
    'participant1@example.com',
  );

  sessionId = await createSession(
    `POLL-TEST-${runId}`,
  );

  console.log(`Test Session ID: ${sessionId}\n`);

  await test(
    'PC-01: Create single-choice poll',
    async () => {
      const poll = rememberPoll(
        await createPoll(choicePoll()),
        'SINGLE_CHOICE',
      );

      assert.equal(poll.options.length, 3);
      assert.equal(poll.isQuiz, false);
      assert.equal(poll.points, 0);
      assert.equal(poll.position, 1);
    },
  );

  await test(
    'PC-02: Create multiple-choice poll',
    async () => {
      const poll = rememberPoll(
        await createPoll(
          choicePoll({
            type: 'MULTIPLE_CHOICE',
          }),
        ),
        'MULTIPLE_CHOICE',
      );

      assert.equal(poll.options.length, 3);
    },
  );

  await test(
    'PC-03: Create rating poll',
    async () => {
      const poll = rememberPoll(
        await createPoll({
          question: 'Rate the session',
          type: 'RATING',
          ratingMin: 1,
          ratingMax: 5,
        }),
        'RATING',
      );

      assert.equal(poll.ratingMin, 1);
      assert.equal(poll.ratingMax, 5);
      assert.equal(poll.options.length, 0);
    },
  );

  await test(
    'PC-04: Create short-text poll',
    async () => {
      const poll = rememberPoll(
        await createPoll({
          question: 'What did you learn today?',
          type: 'SHORT_TEXT',
        }),
        'SHORT_TEXT',
      );

      assert.equal(poll.options.length, 0);
      assert.equal(poll.ratingMin, null);
      assert.equal(poll.ratingMax, null);
    },
  );

  await test(
    'PC-05: Create single-choice quiz',
    async () => {
      const poll = rememberPoll(
        await createPoll(
          choicePoll({
            isQuiz: true,
            points: 10,
            options: [
              { text: 'JavaScript', isCorrect: true },
              { text: 'Java', isCorrect: false },
            ],
          }),
        ),
        'SINGLE_CHOICE',
      );

      assert.equal(poll.isQuiz, true);
      assert.equal(poll.points, 10);

      assert.equal(
        poll.options.filter((o) => o.isCorrect).length,
        1,
      );
    },
  );

  await test(
    'PC-06: Create multiple-choice quiz',
    async () => {
      const poll = rememberPoll(
        await createPoll(
          choicePoll({
            type: 'MULTIPLE_CHOICE',
            isQuiz: true,
            points: 20,
            options: [
              { text: 'React', isCorrect: true },
              { text: 'Angular', isCorrect: true },
              { text: 'HTML', isCorrect: false },
            ],
          }),
        ),
        'MULTIPLE_CHOICE',
      );

      assert.equal(poll.points, 20);

      assert.equal(
        poll.options.filter((o) => o.isCorrect).length,
        2,
      );
    },
  );

  await test('PC-07: Missing JWT', async () => {
    expectStatus(
      await createPoll(choicePoll(), null),
      401,
    );
  });

  await test(
    'PC-08: Participant cannot create poll',
    async () => {
      expectStatus(
        await createPoll(
          choicePoll(),
          participantToken,
        ),
        403,
      );
    },
  );

  await test(
    'PC-09: Another host cannot create poll',
    async () => {
      expectStatus(
        await createPoll(
          choicePoll(),
          secondHostToken,
        ),
        404,
      );
    },
  );

  await test(
    'PC-10: Nonexistent session',
    async () => {
      expectStatus(
        await createPoll(
          choicePoll(),
          hostToken,
          randomUUID(),
        ),
        404,
      );
    },
  );

  await test(
    'PC-11: Invalid session UUID',
    async () => {
      expectStatus(
        await createPoll(
          choicePoll(),
          hostToken,
          'invalid-id',
        ),
        400,
      );
    },
  );

  await test(
    'PC-12: Invalid poll type',
    async () => {
      expectStatus(
        await createPoll(
          choicePoll({ type: 'INVALID' }),
        ),
        400,
      );
    },
  );

  await test(
    'PC-13: Insufficient options',
    async () => {
      expectStatus(
        await createPoll(
          choicePoll({
            options: [{ text: 'Java' }],
          }),
        ),
        400,
      );
    },
  );

  await test(
    'PC-14: Duplicate options',
    async () => {
      expectStatus(
        await createPoll(
          choicePoll({
            options: [
              { text: 'JavaScript' },
              { text: ' javascript ' },
            ],
          }),
        ),
        400,
      );
    },
  );

  await test(
    'PC-15: Invalid rating range',
    async () => {
      expectStatus(
        await createPoll({
          question: 'Rate the session',
          type: 'RATING',
          ratingMin: 5,
          ratingMax: 1,
        }),
        400,
      );
    },
  );

  await test(
    'PC-16: Rating poll with options',
    async () => {
      expectStatus(
        await createPoll({
          question: 'Rate the session',
          type: 'RATING',
          ratingMin: 1,
          ratingMax: 5,
          options: [{ text: 'Good' }],
        }),
        400,
      );
    },
  );

  await test(
    'PC-17: Short-text poll with options',
    async () => {
      expectStatus(
        await createPoll({
          question: 'What did you learn?',
          type: 'SHORT_TEXT',
          options: [{ text: 'JavaScript' }],
        }),
        400,
      );
    },
  );

  await test(
    'PC-18: Quiz without points',
    async () => {
      expectStatus(
        await createPoll(
          choicePoll({ isQuiz: true }),
        ),
        400,
      );
    },
  );

  await test(
    'PC-19: Quiz without correct answer',
    async () => {
      expectStatus(
        await createPoll(
          choicePoll({
            isQuiz: true,
            points: 10,
          }),
        ),
        400,
      );
    },
  );

  await test(
    'PC-20: Multiple correct answers in single-choice quiz',
    async () => {
      expectStatus(
        await createPoll(
          choicePoll({
            isQuiz: true,
            points: 10,
            options: [
              { text: 'JavaScript', isCorrect: true },
              { text: 'Java', isCorrect: true },
            ],
          }),
        ),
        400,
      );
    },
  );

  await test(
    'PC-21: Non-quiz with correct answer',
    async () => {
      expectStatus(
        await createPoll(
          choicePoll({
            options: [
              { text: 'JavaScript', isCorrect: true },
              { text: 'Java' },
            ],
          }),
        ),
        400,
      );
    },
  );

  await test(
    'PC-22: Non-quiz with points',
    async () => {
      expectStatus(
        await createPoll(
          choicePoll({ points: 10 }),
        ),
        400,
      );
    },
  );

  await test(
    'PC-23: Protected field injection',
    async () => {
      expectStatus(
        await createPoll(
          choicePoll({
            status: 'OPEN',
            position: 100,
          }),
        ),
        400,
      );
    },
  );

  await test(
    'PC-24: Explicit null field',
    async () => {
      expectStatus(
        await createPoll(
          choicePoll({ isQuiz: null }),
        ),
        400,
      );
    },
  );

  await test(
    'PC-25: Create poll in LIVE session',
    async () => {
      const startResponse = await request(
        `${SESSION_URL}/sessions/${sessionId}/start`,
        'POST',
        hostToken,
      );

      expectStatus(startResponse, 200);

      rememberPoll(
        await createPoll(choicePoll()),
        'SINGLE_CHOICE',
      );
    },
  );

  await test(
    'PC-26: Cannot create poll in ENDED session',
    async () => {
      endedSessionId = await createSession(
        `POLL-ENDED-${runId}`,
      );

      expectStatus(
        await request(
          `${SESSION_URL}/sessions/${endedSessionId}/start`,
          'POST',
          hostToken,
        ),
        200,
      );

      expectStatus(
        await request(
          `${SESSION_URL}/sessions/${endedSessionId}/end`,
          'POST',
          hostToken,
        ),
        200,
      );

      expectStatus(
        await createPoll(
          choicePoll(),
          hostToken,
          endedSessionId,
        ),
        409,
      );
    },
  );

  await test(
    'PC-27: Concurrent poll creation',
    async () => {
      const responses = await Promise.all(
        Array.from(
          { length: 5 },
          (_, index) =>
            createPoll(
              choicePoll({
                question: `Concurrent poll ${index + 1}`,
              }),
            ),
        ),
      );

      const polls = responses.map((response) =>
        rememberPoll(response, 'SINGLE_CHOICE'),
      );

      const positions = polls.map(
        (poll) => poll.position,
      );

      assert.equal(
        new Set(positions).size,
        5,
      );

      console.log(
        '  Concurrent positions:',
        positions.sort((a, b) => a - b),
      );
    },
  );

  await test(
    'PC-28: Database persistence',
    async () => {
      const count = queryDatabase(`
        SELECT COUNT(*)
        FROM session.polls
        WHERE session_id = '${sessionId}';
      `);

      assert.equal(Number(count), 12);
      assert.equal(createdPolls.length, 12);

      const quizCount = queryDatabase(`
        SELECT COUNT(*)
        FROM session.polls
        WHERE session_id = '${sessionId}'
          AND is_quiz = true;
      `);

      assert.equal(Number(quizCount), 2);
    },
  );

  await test(
    'PC-29: Option ordering',
    async () => {
      const poll = createdPolls[0];

      assert.deepEqual(
        poll.options.map((option) => option.position),
        [1, 2, 3],
      );

      const databaseOptions = queryDatabase(`
        SELECT text
        FROM session.options
        WHERE poll_id = '${poll.id}'
        ORDER BY position;
      `);

      assert.deepEqual(
        databaseOptions.split(/\r?\n/),
        ['JavaScript', 'Java', 'Python'],
      );
    },
  );

  await test(
    'PC-30: Rejected requests leave no extra polls',
    async () => {
      const result = queryDatabase(`
        SELECT COUNT(*), COUNT(DISTINCT position)
        FROM session.polls
        WHERE session_id = '${sessionId}';
      `);

      assert.equal(result, '12|12');

      assert.ok(endedSessionId);

      const endedPollCount = queryDatabase(`
        SELECT COUNT(*)
        FROM session.polls
        WHERE session_id = '${endedSessionId}';
      `);

      assert.equal(Number(endedPollCount), 0);
    },
  );

  console.log('\n=== TEST SUMMARY ===');
  console.log(`Passed: ${passed}`);
  console.log(`Failed: ${failed}`);
  console.log(`Total:  ${passed + failed}`);

  console.log('\nRetained test fixtures:');
  console.log(`Session: ${sessionId}`);
  console.log(`Ended session: ${endedSessionId}`);

  if (failed > 0) {
    process.exitCode = 1;
  }
}

main().catch((error) => {
  console.error('\nTest execution failed:');
  console.error(error.message);

  process.exitCode = 1;
});
