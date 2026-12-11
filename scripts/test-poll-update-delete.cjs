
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

let passed = 0;
let failed = 0;

let host;
let secondHost;
let participant;

let sessionId;
let pollId;
let deletePollId;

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

function expectStatus(response, expected) {
  assert.equal(
    response.status,
    expected,
    JSON.stringify(response.data),
  );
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

async function login(email) {
  const response = await request(
    `${AUTH_URL}/auth/login`,
    'POST',
    undefined,
    { email, password },
  );

  expectStatus(response, 200);

  assert.ok(response.data.accessToken);

  return response.data.accessToken;
}

function choicePoll() {
  return {
    question: 'Which language do you prefer?',
    type: 'SINGLE_CHOICE',
    options: [
      { text: 'JavaScript' },
      { text: 'Java' },
      { text: 'Python' },
    ],
  };
}

async function createPoll(body) {
  const response = await request(
    `${SESSION_URL}/sessions/${sessionId}/polls`,
    'POST',
    host,
    body,
  );

  expectStatus(response, 201);

  return response.data;
}

async function updatePoll(
  body,
  token = host,
  targetId = pollId,
) {
  return request(
    `${SESSION_URL}/polls/${targetId}`,
    'PATCH',
    token,
    body,
  );
}

async function getPoll(targetId = pollId) {
  return request(
    `${SESSION_URL}/polls/${targetId}`,
    'GET',
    host,
  );
}

async function deletePoll(
  targetId,
  token = host,
) {
  return request(
    `${SESSION_URL}/polls/${targetId}`,
    'DELETE',
    token,
  );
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
    'SEED_PASSWORD missing',
  );

  assert.equal(
    process.env.DB_NAME,
    'live_polling_db',
    'Unexpected database configuration',
  );

  console.log(
    '\n=== POLL UPDATE & DELETE TESTS ===\n',
  );

  host = await login('host1@example.com');

  secondHost = await login(
    'host2@example.com',
  );

  participant = await login(
    'participant1@example.com',
  );

  const session = await request(
    `${SESSION_URL}/sessions`,
    'POST',
    host,
    {
      title: `POLL-UPDATE-${randomUUID().slice(0, 8)}`,
    },
  );

  expectStatus(session, 201);

  sessionId = session.data.id;

  const originalPoll =
    await createPoll(choicePoll());

  pollId = originalPoll.id;

  const removablePoll =
    await createPoll(choicePoll());

  deletePollId = removablePoll.id;

  console.log(`Session ID: ${sessionId}`);
  console.log(`Poll ID: ${pollId}\n`);

  await test(
    'PU-01: Update poll question',
    async () => {
      const response = await updatePoll({
        question: 'Which backend language do you prefer?',
      });

      expectStatus(response, 200);

      assert.equal(
        response.data.question,
        'Which backend language do you prefer?',
      );

      assert.equal(response.data.id, pollId);
      assert.equal(response.data.status, 'DRAFT');
    },
  );

  await test(
    'PU-02: Preserve existing options',
    async () => {
      const response = await getPoll();

      expectStatus(response, 200);

      assert.deepEqual(
        response.data.options,
        originalPoll.options,
      );
    },
  );

  await test(
    'PU-03: Replace poll options',
    async () => {
      const response = await updatePoll({
        options: [
          { text: 'React' },
          { text: 'Angular' },
          { text: 'Vue' },
        ],
      });

      expectStatus(response, 200);

      assert.deepEqual(
        response.data.options.map(
          (option) => option.text,
        ),
        ['React', 'Angular', 'Vue'],
      );

      assert.deepEqual(
        response.data.options.map(
          (option) => option.position,
        ),
        [1, 2, 3],
      );
    },
  );

  await test(
    'PU-04: Convert to multiple choice',
    async () => {
      const response = await updatePoll({
        type: 'MULTIPLE_CHOICE',
      });

      expectStatus(response, 200);

      assert.equal(
        response.data.type,
        'MULTIPLE_CHOICE',
      );

      assert.equal(
        response.data.options.length,
        3,
      );
    },
  );

  await test(
    'PU-05: Enable quiz mode',
    async () => {
      const response = await updatePoll({
        isQuiz: true,
        points: 10,
        options: [
          { text: 'React', isCorrect: true },
          { text: 'Angular', isCorrect: true },
          { text: 'HTML', isCorrect: false },
        ],
      });

      expectStatus(response, 200);

      assert.equal(response.data.isQuiz, true);
      assert.equal(response.data.points, 10);

      assert.equal(
        response.data.options.filter(
          (option) => option.isCorrect,
        ).length,
        2,
      );
    },
  );

  await test(
    'PU-06: Update quiz points',
    async () => {
      const response = await updatePoll({
        points: 25,
      });

      expectStatus(response, 200);

      assert.equal(response.data.points, 25);
      assert.equal(response.data.isQuiz, true);
    },
  );

  await test(
    'PU-07: Disable quiz mode',
    async () => {
      const response = await updatePoll({
        isQuiz: false,
      });

      expectStatus(response, 200);

      assert.equal(response.data.isQuiz, false);
      assert.equal(response.data.points, 0);
    },
  );

  await test(
    'PU-08: Reset correct answer flags',
    async () => {
      const response = await getPoll();

      expectStatus(response, 200);

      assert.ok(
        response.data.options.every(
          (option) => !option.isCorrect,
        ),
      );

      const count = queryDatabase(`
        SELECT COUNT(*)
        FROM session.options
        WHERE poll_id = '${pollId}'
          AND is_correct = true;
      `);

      assert.equal(Number(count), 0);
    },
  );

  await test(
    'PU-09: Convert choice poll to rating',
    async () => {
      const response = await updatePoll({
        type: 'RATING',
        ratingMin: 1,
        ratingMax: 5,
      });

      expectStatus(response, 200);

      assert.equal(response.data.type, 'RATING');
      assert.equal(response.data.ratingMin, 1);
      assert.equal(response.data.ratingMax, 5);
      assert.deepEqual(response.data.options, []);

      const count = queryDatabase(`
        SELECT COUNT(*)
        FROM session.options
        WHERE poll_id = '${pollId}';
      `);

      assert.equal(Number(count), 0);
    },
  );

  await test(
    'PU-10: Update rating range',
    async () => {
      const response = await updatePoll({
        ratingMax: 10,
      });

      expectStatus(response, 200);

      assert.equal(response.data.ratingMin, 1);
      assert.equal(response.data.ratingMax, 10);
    },
  );

  await test(
    'PU-11: Convert rating to short text',
    async () => {
      const response = await updatePoll({
        type: 'SHORT_TEXT',
      });

      expectStatus(response, 200);

      assert.equal(
        response.data.type,
        'SHORT_TEXT',
      );

      assert.equal(response.data.ratingMin, null);
      assert.equal(response.data.ratingMax, null);
      assert.deepEqual(response.data.options, []);
    },
  );

  await test(
    'PU-12: Convert short text to choice',
    async () => {
      const response = await updatePoll({
        type: 'SINGLE_CHOICE',
        options: [
          { text: 'Node.js' },
          { text: 'NestJS' },
        ],
      });

      expectStatus(response, 200);

      assert.equal(
        response.data.type,
        'SINGLE_CHOICE',
      );

      assert.equal(
        response.data.options.length,
        2,
      );
    },
  );

  await test(
    'PU-13: Reject empty update',
    async () => {
      expectStatus(
        await updatePoll({}),
        400,
      );
    },
  );

  await test(
    'PU-14: Reject explicit null values',
    async () => {
      const fields = [
        'question',
        'type',
        'isQuiz',
        'points',
        'ratingMin',
        'ratingMax',
        'options',
      ];

      for (const field of fields) {
        const response = await updatePoll({
          [field]: null,
        });

        assert.equal(
          response.status,
          400,
          `Null field accepted: ${field}`,
        );
      }
    },
  );

  await test(
    'PU-15: Reject invalid options',
    async () => {
      expectStatus(
        await updatePoll({
          options: [{ text: 'Only one option' }],
        }),
        400,
      );

      expectStatus(
        await updatePoll({
          options: [
            { text: 'Node.js' },
            { text: ' node.js ' },
          ],
        }),
        400,
      );
    },
  );

  await test(
    'PU-16: Reject invalid rating configuration',
    async () => {
      expectStatus(
        await updatePoll({
          type: 'RATING',
          ratingMin: 8,
          ratingMax: 2,
        }),
        400,
      );
    },
  );

  await test(
    'PU-17: Reject protected field injection',
    async () => {
      expectStatus(
        await updatePoll({
          status: 'OPEN',
          position: 999,
        }),
        400,
      );
    },
  );

  await test(
    'PU-18: Another host cannot update',
    async () => {
      expectStatus(
        await updatePoll(
          { question: 'Unauthorized change' },
          secondHost,
        ),
        404,
      );
    },
  );

  await test(
    'PU-19: Participant cannot update',
    async () => {
      expectStatus(
        await updatePoll(
          { question: 'Unauthorized change' },
          participant,
        ),
        403,
      );
    },
  );

  await test(
    'PU-20: Missing JWT',
    async () => {
      expectStatus(
        await updatePoll(
          { question: 'Unauthorized change' },
          null,
        ),
        401,
      );
    },
  );

  await test(
    'PU-21: Unknown poll',
    async () => {
      expectStatus(
        await updatePoll(
          { question: 'Updated question' },
          host,
          randomUUID(),
        ),
        404,
      );
    },
  );

  await test(
    'PU-22: Invalid UUID',
    async () => {
      expectStatus(
        await updatePoll(
          { question: 'Updated question' },
          host,
          'invalid-uuid',
        ),
        400,
      );
    },
  );

  await test(
    'PU-23: Invalid update preserves existing data',
    async () => {
      const before = await getPoll();

      expectStatus(before, 200);

      const invalid = await updatePoll({
        question: 'This change must not persist',
        options: [{ text: 'Invalid option' }],
      });

      expectStatus(invalid, 400);

      const after = await getPoll();

      expectStatus(after, 200);

      assert.deepEqual(
        before.data,
        after.data,
      );
    },
  );

  await test(
    'PU-24: Delete draft poll',
    async () => {
      const response = await deletePoll(
        deletePollId,
      );

      expectStatus(response, 204);

      assert.equal(response.data, null);
    },
  );

  await test(
    'PU-25: Deleted poll returns 404',
    async () => {
      expectStatus(
        await getPoll(deletePollId),
        404,
      );
    },
  );

  await test(
    'PU-26: Deleted poll and options removed from database',
    async () => {
      const pollCount = queryDatabase(`
        SELECT COUNT(*)
        FROM session.polls
        WHERE id = '${deletePollId}';
      `);

      const optionCount = queryDatabase(`
        SELECT COUNT(*)
        FROM session.options
        WHERE poll_id = '${deletePollId}';
      `);

      assert.equal(Number(pollCount), 0);
      assert.equal(Number(optionCount), 0);
    },
  );

  await test(
    'PU-27: Another host cannot delete',
    async () => {
      expectStatus(
        await deletePoll(
          pollId,
          secondHost,
        ),
        404,
      );

      expectStatus(await getPoll(), 200);
    },
  );

  await test(
    'PU-28: Participant cannot delete',
    async () => {
      expectStatus(
        await deletePoll(
          pollId,
          participant,
        ),
        403,
      );

      expectStatus(await getPoll(), 200);
    },
  );

  // Move the session to ENDED status.
  expectStatus(
    await request(
      `${SESSION_URL}/sessions/${sessionId}/start`,
      'POST',
      host,
    ),
    200,
  );

  expectStatus(
    await request(
      `${SESSION_URL}/sessions/${sessionId}/end`,
      'POST',
      host,
    ),
    200,
  );

  await test(
    'PU-29: Cannot update poll in ended session',
    async () => {
      expectStatus(
        await updatePoll({
          question: 'Change after session ended',
        }),
        409,
      );
    },
  );

  await test(
    'PU-30: Cannot delete poll in ended session',
    async () => {
      expectStatus(
        await deletePoll(pollId),
        409,
      );

      expectStatus(await getPoll(), 200);
    },
  );

  console.log('\n=== TEST SUMMARY ===');
  console.log(`Passed: ${passed}`);
  console.log(`Failed: ${failed}`);
  console.log(`Total:  ${passed + failed}`);

  console.log('\nRetained test fixtures:');
  console.log(`Session: ${sessionId}`);
  console.log(`Poll: ${pollId}`);

  if (failed > 0) {
    process.exitCode = 1;
  }
}

main().catch((error) => {
  console.error('\nTest execution failed:');
  console.error(error.message);

  process.exitCode = 1;
});
