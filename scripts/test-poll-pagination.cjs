
const assert = require('node:assert/strict');
const path = require('node:path');
const { randomUUID } = require('node:crypto');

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
let emptySessionId;

const polls = [];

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

async function createSession(title) {
  const response = await request(
    `${SESSION_URL}/sessions`,
    'POST',
    host,
    { title },
  );

  expectStatus(response, 201);

  return response.data;
}

async function createPoll(body) {
  const response = await request(
    `${SESSION_URL}/sessions/${sessionId}/polls`,
    'POST',
    host,
    body,
  );

  expectStatus(response, 201);

  polls.push(response.data);

  return response.data;
}

function listPolls(
  query = {},
  token = host,
  targetSessionId = sessionId,
) {
  const params = new URLSearchParams(query);

  const queryString = params.toString();

  return request(
    `${SESSION_URL}/sessions/${targetSessionId}/polls` +
      (queryString ? `?${queryString}` : ''),
    'GET',
    token,
  );
}

async function getList(query = {}) {
  const response = await listPolls(query);

  expectStatus(response, 200);

  assert.ok(Array.isArray(response.data.data));
  assert.ok(response.data.meta);

  return response.data;
}

function choiceOptions() {
  return [
    { text: 'Option A' },
    { text: 'Option B' },
    { text: 'Option C' },
  ];
}

function quizOptions() {
  return [
    {
      text: 'Correct answer',
      isCorrect: true,
    },
    {
      text: 'Incorrect answer',
      isCorrect: false,
    },
  ];
}

async function setup() {
  host = await login('host1@example.com');

  secondHost = await login(
    'host2@example.com',
  );

  participant = await login(
    'participant1@example.com',
  );

  const runId = randomUUID().slice(0, 8);

  const session = await createSession(
    `POLL-PAGINATION-${runId}`,
  );

  sessionId = session.id;

  const emptySession = await createSession(
    `POLL-EMPTY-${runId}`,
  );

  emptySessionId = emptySession.id;

  // Create six single-choice polls.
  for (let i = 1; i <= 6; i++) {
    await createPoll({
      question: `JavaScript question ${i}`,
      type: 'SINGLE_CHOICE',
      options: choiceOptions(),
    });
  }

  // Create two multiple-choice polls.
  for (let i = 1; i <= 2; i++) {
    await createPoll({
      question: `React question ${i}`,
      type: 'MULTIPLE_CHOICE',
      options: choiceOptions(),
    });
  }

  // Create two rating polls.
  for (let i = 1; i <= 2; i++) {
    await createPoll({
      question: `Workshop rating ${i}`,
      type: 'RATING',
      ratingMin: 1,
      ratingMax: 5,
    });
  }

  // Create two short-text polls.
  for (let i = 1; i <= 2; i++) {
    await createPoll({
      question: `Workshop feedback ${i}`,
      type: 'SHORT_TEXT',
    });
  }

  // Create three quizzes.
  for (let i = 1; i <= 3; i++) {
    await createPoll({
      question: `JavaScript quiz ${i}`,
      type: 'SINGLE_CHOICE',
      isQuiz: true,
      points: 10,
      options: quizOptions(),
    });
  }

  assert.equal(polls.length, 15);

  // Start the session.
  expectStatus(
    await request(
      `${SESSION_URL}/sessions/${sessionId}/start`,
      'POST',
      host,
    ),
    200,
  );

  // Open first two polls.
  for (const poll of polls.slice(0, 2)) {
    expectStatus(
      await request(
        `${SESSION_URL}/polls/${poll.id}/open`,
        'POST',
        host,
      ),
      200,
    );
  }

  // Close the first poll.
  expectStatus(
    await request(
      `${SESSION_URL}/polls/${polls[0].id}/close`,
      'POST',
      host,
    ),
    200,
  );

  console.log(`Session ID: ${sessionId}`);
  console.log(`Empty Session ID: ${emptySessionId}`);
  console.log('Created 15 test polls.\n');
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
    '\n=== POLL PAGINATION TESTS ===\n',
  );

  await setup();

  // ==========================================
  // PAGINATION TESTS
  // ==========================================

  await test(
    'PP-01: Default pagination',
    async () => {
      const result = await getList();

      assert.equal(result.data.length, 10);

      assert.deepEqual(result.meta, {
        page: 1,
        limit: 10,
        total: 15,
        totalPages: 2,
        hasNextPage: true,
        hasPreviousPage: false,
      });
    },
  );

  await test(
    'PP-02: Custom page size',
    async () => {
      const result = await getList({
        page: 1,
        limit: 5,
      });

      assert.equal(result.data.length, 5);
      assert.equal(result.meta.total, 15);
      assert.equal(result.meta.totalPages, 3);
    },
  );

  await test(
    'PP-03: Second page',
    async () => {
      const result = await getList({
        page: 2,
        limit: 5,
      });

      assert.deepEqual(
        result.data.map((poll) => poll.position),
        [6, 7, 8, 9, 10],
      );

      assert.equal(
        result.meta.hasPreviousPage,
        true,
      );

      assert.equal(
        result.meta.hasNextPage,
        true,
      );
    },
  );

  await test(
    'PP-04: Last page',
    async () => {
      const result = await getList({
        page: 3,
        limit: 5,
      });

      assert.equal(result.data.length, 5);

      assert.equal(
        result.meta.hasNextPage,
        false,
      );

      assert.equal(
        result.meta.hasPreviousPage,
        true,
      );
    },
  );

  await test(
    'PP-05: Page beyond available results',
    async () => {
      const result = await getList({
        page: 10,
        limit: 5,
      });

      assert.deepEqual(result.data, []);
      assert.equal(result.meta.total, 15);
      assert.equal(result.meta.totalPages, 3);
    },
  );

  await test(
    'PP-06: No duplicate polls across pages',
    async () => {
      const ids = [];

      for (let page = 1; page <= 3; page++) {
        const result = await getList({
          page,
          limit: 5,
        });

        ids.push(
          ...result.data.map((poll) => poll.id),
        );
      }

      assert.equal(ids.length, 15);
      assert.equal(new Set(ids).size, 15);

      assert.deepEqual(
        ids,
        polls.map((poll) => poll.id),
      );
    },
  );

  await test(
    'PP-07: Empty session pagination',
    async () => {
      const response = await listPolls(
        {},
        host,
        emptySessionId,
      );

      expectStatus(response, 200);

      assert.deepEqual(response.data, {
        data: [],
        meta: {
          page: 1,
          limit: 10,
          total: 0,
          totalPages: 0,
          hasNextPage: false,
          hasPreviousPage: false,
        },
      });
    },
  );

  // ==========================================
  // SEARCH TESTS
  // ==========================================

  await test(
    'PP-08: Search by question',
    async () => {
      const result = await getList({
        search: 'JavaScript',
      });

      assert.equal(result.meta.total, 9);

      assert.ok(
        result.data.every((poll) =>
          poll.question.includes('JavaScript'),
        ),
      );
    },
  );

  await test(
    'PP-09: Case-insensitive search',
    async () => {
      const result = await getList({
        search: 'jAvAsCrIpT',
      });

      assert.equal(result.meta.total, 9);
    },
  );

  await test(
    'PP-10: Partial substring search',
    async () => {
      const result = await getList({
        search: 'script',
      });

      assert.equal(result.meta.total, 9);
    },
  );

  await test(
    'PP-11: Search with surrounding whitespace',
    async () => {
      const result = await getList({
        search: '  React  ',
      });

      assert.equal(result.meta.total, 2);
    },
  );

  await test(
    'PP-12: Literal search and SQL injection protection',
    async () => {
      for (const search of [
        'nonexistent-question',
        "' OR 1=1 --",
        '%',
        '_',
      ]) {
        const result = await getList({
          search,
        });

        assert.deepEqual(result.data, []);
        assert.equal(result.meta.total, 0);
      }
    },
  );

  // ==========================================
  // FILTER TESTS
  // ==========================================

  await test(
    'PP-13: Single-choice filter',
    async () => {
      const result = await getList({
        type: 'SINGLE_CHOICE',
      });

      assert.equal(result.meta.total, 9);

      assert.ok(
        result.data.every(
          (poll) => poll.type === 'SINGLE_CHOICE',
        ),
      );
    },
  );

  await test(
    'PP-14: Multiple-choice filter',
    async () => {
      const result = await getList({
        type: 'MULTIPLE_CHOICE',
      });

      assert.equal(result.meta.total, 2);

      assert.ok(
        result.data.every(
          (poll) =>
            poll.type === 'MULTIPLE_CHOICE',
        ),
      );
    },
  );

  await test(
    'PP-15: Rating and short-text filters',
    async () => {
      for (const type of [
        'RATING',
        'SHORT_TEXT',
      ]) {
        const result = await getList({ type });

        assert.equal(result.meta.total, 2);

        assert.ok(
          result.data.every(
            (poll) =>
              poll.type === type &&
              poll.options.length === 0,
          ),
        );
      }
    },
  );

  await test(
    'PP-16: Lifecycle status filters',
    async () => {
      const expected = {
        DRAFT: 13,
        OPEN: 1,
        CLOSED: 1,
      };

      for (const [status, count] of
        Object.entries(expected)) {
        const result = await getList({
          status,
          limit: 100,
        });

        assert.equal(result.meta.total, count);

        assert.ok(
          result.data.every(
            (poll) => poll.status === status,
          ),
        );
      }
    },
  );

  await test(
    'PP-17: Quiz filter true',
    async () => {
      const result = await getList({
        isQuiz: 'true',
      });

      assert.equal(result.meta.total, 3);

      assert.ok(
        result.data.every(
          (poll) => poll.isQuiz === true,
        ),
      );
    },
  );

  await test(
    'PP-18: Quiz filter false',
    async () => {
      const result = await getList({
        isQuiz: 'false',
        limit: 100,
      });

      assert.equal(result.meta.total, 12);

      assert.ok(
        result.data.every(
          (poll) => poll.isQuiz === false,
        ),
      );
    },
  );

  // ==========================================
  // COMBINED FILTER TESTS
  // ==========================================

  await test(
    'PP-19: Combined search and filters',
    async () => {
      const result = await getList({
        search: 'JavaScript',
        type: 'SINGLE_CHOICE',
        status: 'DRAFT',
        isQuiz: 'true',
      });

      assert.equal(result.meta.total, 3);

      assert.ok(
        result.data.every(
          (poll) =>
            poll.type === 'SINGLE_CHOICE' &&
            poll.status === 'DRAFT' &&
            poll.isQuiz === true,
        ),
      );
    },
  );

  await test(
    'PP-20: Filtered pagination metadata',
    async () => {
      const result = await getList({
        search: 'JavaScript',
        isQuiz: 'true',
        page: 2,
        limit: 2,
      });

      assert.equal(result.data.length, 1);

      assert.deepEqual(result.meta, {
        page: 2,
        limit: 2,
        total: 3,
        totalPages: 2,
        hasNextPage: false,
        hasPreviousPage: true,
      });

      assert.equal(
        result.data[0].id,
        polls[14].id,
      );

      assert.equal(
        result.data[0].options.length,
        2,
      );
    },
  );

  // ==========================================
  // QUERY VALIDATION TESTS
  // ==========================================

  await test(
    'PP-21: Invalid page number',
    async () => {
      expectStatus(
        await listPolls({ page: 0 }),
        400,
      );
    },
  );

  await test(
    'PP-22: Negative page number',
    async () => {
      expectStatus(
        await listPolls({ page: -1 }),
        400,
      );
    },
  );

  await test(
    'PP-23: Invalid decimal page',
    async () => {
      expectStatus(
        await listPolls({ page: 1.5 }),
        400,
      );
    },
  );

  await test(
    'PP-24: Limit exceeds maximum',
    async () => {
      expectStatus(
        await listPolls({ limit: 101 }),
        400,
      );
    },
  );

  await test(
    'PP-25: Invalid zero limit',
    async () => {
      expectStatus(
        await listPolls({ limit: 0 }),
        400,
      );
    },
  );

  await test(
    'PP-26: Invalid poll type',
    async () => {
      expectStatus(
        await listPolls({
          type: 'INVALID',
        }),
        400,
      );
    },
  );

  await test(
    'PP-27: Invalid poll status',
    async () => {
      expectStatus(
        await listPolls({
          status: 'INVALID',
        }),
        400,
      );
    },
  );

  await test(
    'PP-28: Invalid boolean and unknown query fields',
    async () => {
      for (const query of [
        { isQuiz: 'abc' },
        { isQuiz: '1' },
        { unknownField: 'value' },
        { search: 'a'.repeat(201) },
        { page: 100001 },
        { limit: 'abc' },
      ]) {
        expectStatus(
          await listPolls(query),
          400,
        );
      }
    },
  );

  // ==========================================
  // SECURITY TESTS
  // ==========================================

  await test(
    'PP-29: Missing JWT',
    async () => {
      expectStatus(
        await listPolls({}, null),
        401,
      );
    },
  );

  await test(
    'PP-30: Participant cannot list host polls',
    async () => {
      expectStatus(
        await listPolls({}, participant),
        403,
      );
    },
  );

  await test(
    'PP-31: Another host cannot list polls',
    async () => {
      expectStatus(
        await listPolls({}, secondHost),
        404,
      );
    },
  );

  await test(
    'PP-32: Nonexistent session and invalid UUID',
    async () => {
      expectStatus(
        await listPolls(
          {},
          host,
          randomUUID(),
        ),
        404,
      );

      expectStatus(
        await listPolls(
          {},
          host,
          'invalid-uuid',
        ),
        400,
      );
    },
  );

  console.log('\n=== TEST SUMMARY ===');

  console.log(`Passed: ${passed}`);
  console.log(`Failed: ${failed}`);
  console.log(`Total:  ${passed + failed}`);

  console.log('\nRetained test fixtures:');
  console.log(`Session: ${sessionId}`);
  console.log(`Empty session: ${emptySessionId}`);

  if (failed > 0) {
    process.exitCode = 1;
  }
}

main().catch((error) => {
  console.error('\nTest execution failed:');
  console.error(error.message);

  process.exitCode = 1;
});
