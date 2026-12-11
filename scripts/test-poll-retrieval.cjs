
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

function expectPagination(
  response,
  expectedTotal,
) {
  assert.ok(
    Array.isArray(response.data.data),
    'Expected paginated data array',
  );

  assert.deepEqual(response.data.meta, {
    page: 1,
    limit: 10,
    total: expectedTotal,
    totalPages: Math.ceil(expectedTotal / 10),
    hasNextPage: expectedTotal > 10,
    hasPreviousPage: false,
  });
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

  const host = await login(
    'host1@example.com',
  );

  const secondHost = await login(
    'host2@example.com',
  );

  const participant = await login(
    'participant1@example.com',
  );

  const runId = randomUUID().slice(0, 8);

  const session = await request(
    `${SESSION_URL}/sessions`,
    'POST',
    host,
    {
      title: `POLL-RETRIEVAL-${runId}`,
    },
  );

  expectStatus(session, 201);

  const sessionId = session.data.id;

  const listUrl =
    `${SESSION_URL}/sessions/${sessionId}/polls`;

  const createdPolls = [];

  console.log(
    '\n=== POLL RETRIEVAL TESTS ===\n',
  );

  console.log(
    `Test session: ${sessionId}\n`,
  );

  // ==========================================
  // EMPTY LIST AND PAGINATION
  // ==========================================

  await test(
    'PR-01: Empty poll list',
    async () => {
      const response = await request(
        listUrl,
        'GET',
        host,
      );

      expectStatus(response, 200);

      assert.deepEqual(
        response.data.data,
        [],
      );

      expectPagination(response, 0);
    },
  );

  // ==========================================
  // CREATE CONTROLLED TEST FIXTURES
  // ==========================================

  const fixtures = [
    {
      question: 'What is typeof []?',
      type: 'SINGLE_CHOICE',
      isQuiz: true,
      points: 10,
      options: [
        {
          text: 'array',
          isCorrect: false,
        },
        {
          text: 'object',
          isCorrect: true,
        },
        {
          text: 'string',
          isCorrect: false,
        },
      ],
    },
    {
      question: 'Rate the session',
      type: 'RATING',
      ratingMin: 1,
      ratingMax: 5,
    },
    {
      question: 'What did you learn?',
      type: 'SHORT_TEXT',
    },
  ];

  for (const fixture of fixtures) {
    const response = await request(
      listUrl,
      'POST',
      host,
      fixture,
    );

    expectStatus(response, 201);

    createdPolls.push(response.data);
  }

  const quiz = createdPolls[0];

  const detailUrl =
    `${SESSION_URL}/polls/${quiz.id}`;

  // ==========================================
  // POLL LIST AND DETAILS
  // ==========================================

  await test(
    'PR-02: List session polls',
    async () => {
      const response = await request(
        listUrl,
        'GET',
        host,
      );

      expectStatus(response, 200);

      assert.equal(
        response.data.data.length,
        3,
      );

      expectPagination(response, 3);
    },
  );

  await test(
    'PR-03: Poll ordering',
    async () => {
      const response = await request(
        listUrl,
        'GET',
        host,
      );

      expectStatus(response, 200);

      assert.deepEqual(
        response.data.data.map(
          (poll) => poll.position,
        ),
        [1, 2, 3],
      );
    },
  );

  await test(
    'PR-04: Option ordering',
    async () => {
      const response = await request(
        detailUrl,
        'GET',
        host,
      );

      expectStatus(response, 200);

      assert.deepEqual(
        response.data.options.map(
          (option) => option.position,
        ),
        [1, 2, 3],
      );
    },
  );

  await test(
    'PR-05: Retrieve one poll',
    async () => {
      const response = await request(
        detailUrl,
        'GET',
        host,
      );

      expectStatus(response, 200);

      assert.equal(
        response.data.id,
        quiz.id,
      );

      assert.equal(
        response.data.sessionId,
        sessionId,
      );
    },
  );

  await test(
    'PR-06: Host sees correct answer',
    async () => {
      const response = await request(
        detailUrl,
        'GET',
        host,
      );

      expectStatus(response, 200);

      const correctOptions =
        response.data.options.filter(
          (option) => option.isCorrect,
        );

      assert.equal(
        correctOptions.length,
        1,
      );

      assert.equal(
        correctOptions[0].text,
        'object',
      );
    },
  );

  await test(
    'PR-07: Quiz points preserved',
    async () => {
      const response = await request(
        detailUrl,
        'GET',
        host,
      );

      expectStatus(response, 200);

      assert.equal(
        response.data.isQuiz,
        true,
      );

      assert.equal(
        response.data.points,
        10,
      );
    },
  );

  await test(
    'PR-08: Rating poll details',
    async () => {
      const response = await request(
        `${SESSION_URL}/polls/${createdPolls[1].id}`,
        'GET',
        host,
      );

      expectStatus(response, 200);

      assert.equal(
        response.data.ratingMin,
        1,
      );

      assert.equal(
        response.data.ratingMax,
        5,
      );

      assert.deepEqual(
        response.data.options,
        [],
      );
    },
  );

  await test(
    'PR-09: Short-text poll details',
    async () => {
      const response = await request(
        `${SESSION_URL}/polls/${createdPolls[2].id}`,
        'GET',
        host,
      );

      expectStatus(response, 200);

      assert.equal(
        response.data.type,
        'SHORT_TEXT',
      );

      assert.deepEqual(
        response.data.options,
        [],
      );
    },
  );

  // ==========================================
  // AUTHENTICATION AND AUTHORIZATION
  // ==========================================

  await test(
    'PR-10: Missing JWT for list',
    async () => {
      expectStatus(
        await request(listUrl),
        401,
      );
    },
  );

  await test(
    'PR-11: Missing JWT for details',
    async () => {
      expectStatus(
        await request(detailUrl),
        401,
      );
    },
  );

  await test(
    'PR-12: Participant cannot list host polls',
    async () => {
      expectStatus(
        await request(
          listUrl,
          'GET',
          participant,
        ),
        403,
      );
    },
  );

  await test(
    'PR-13: Participant cannot see quiz answers',
    async () => {
      expectStatus(
        await request(
          detailUrl,
          'GET',
          participant,
        ),
        403,
      );
    },
  );

  await test(
    'PR-14: Another host cannot list polls',
    async () => {
      expectStatus(
        await request(
          listUrl,
          'GET',
          secondHost,
        ),
        404,
      );
    },
  );

  await test(
    'PR-15: Another host cannot retrieve poll',
    async () => {
      expectStatus(
        await request(
          detailUrl,
          'GET',
          secondHost,
        ),
        404,
      );
    },
  );

  // ==========================================
  // RESOURCE AND UUID VALIDATION
  // ==========================================

  await test(
    'PR-16: Unknown session',
    async () => {
      expectStatus(
        await request(
          `${SESSION_URL}/sessions/${randomUUID()}/polls`,
          'GET',
          host,
        ),
        404,
      );
    },
  );

  await test(
    'PR-17: Unknown poll',
    async () => {
      expectStatus(
        await request(
          `${SESSION_URL}/polls/${randomUUID()}`,
          'GET',
          host,
        ),
        404,
      );
    },
  );

  await test(
    'PR-18: Invalid session UUID',
    async () => {
      expectStatus(
        await request(
          `${SESSION_URL}/sessions/invalid/polls`,
          'GET',
          host,
        ),
        400,
      );
    },
  );

  await test(
    'PR-19: Invalid poll UUID',
    async () => {
      expectStatus(
        await request(
          `${SESSION_URL}/polls/invalid`,
          'GET',
          host,
        ),
        400,
      );
    },
  );

  // ==========================================
  // CONCURRENT RETRIEVAL CONSISTENCY
  // ==========================================

  await test(
    'PR-20: Concurrent retrieval consistency',
    async () => {
      const responses = await Promise.all(
        Array.from({ length: 5 }, () =>
          request(
            listUrl,
            'GET',
            host,
          ),
        ),
      );

      for (const response of responses) {
        expectStatus(response, 200);

        expectPagination(response, 3);

        assert.deepEqual(
          response.data,
          responses[0].data,
        );
      }
    },
  );

  // ==========================================
  // LIST AND DETAIL CONSISTENCY
  // ==========================================

  await test(
    'PR-21: List and detail responses match',
    async () => {
      const list = await request(
        listUrl,
        'GET',
        host,
      );

      const detail = await request(
        detailUrl,
        'GET',
        host,
      );

      expectStatus(list, 200);
      expectStatus(detail, 200);

      const listedPoll =
        list.data.data.find(
          (poll) => poll.id === quiz.id,
        );

      assert.ok(
        listedPoll,
        'Quiz missing from poll list',
      );

      assert.deepEqual(
        listedPoll,
        detail.data,
      );
    },
  );

  // ==========================================
  // HISTORICAL POLL RETRIEVAL
  // ==========================================

  await test(
    'PR-22: Retrieve polls after session ends',
    async () => {
      const startResponse =
        await request(
          `${SESSION_URL}/sessions/${sessionId}/start`,
          'POST',
          host,
        );

      expectStatus(startResponse, 200);

      assert.equal(
        startResponse.data.status,
        'LIVE',
      );

      const endResponse =
        await request(
          `${SESSION_URL}/sessions/${sessionId}/end`,
          'POST',
          host,
        );

      expectStatus(endResponse, 200);

      assert.equal(
        endResponse.data.status,
        'ENDED',
      );

      const response = await request(
        listUrl,
        'GET',
        host,
      );

      expectStatus(response, 200);

      assert.equal(
        response.data.data.length,
        3,
      );

      expectPagination(response, 3);

      assert.deepEqual(
        response.data.data.map(
          (poll) => poll.id,
        ),
        createdPolls.map(
          (poll) => poll.id,
        ),
      );
    },
  );

  // ==========================================
  // FINAL TEST SUMMARY
  // ==========================================

  console.log('\n=== TEST SUMMARY ===');

  console.log(`Passed: ${passed}`);
  console.log(`Failed: ${failed}`);
  console.log(`Total:  ${passed + failed}`);

  console.log(
    `\nRetained session: ${sessionId}`,
  );

  if (failed > 0) {
    process.exitCode = 1;
  }
}

main().catch((error) => {
  console.error('\nTest execution failed:');
  console.error(error.message);

  process.exitCode = 1;
});
