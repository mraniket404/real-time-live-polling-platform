const path = require('node:path');
const assert = require('node:assert/strict');

const authDirectory = path.resolve(
  __dirname,
  '../services/auth-service',
);

require(
  path.join(authDirectory, 'node_modules/dotenv'),
).config({
  path: path.join(authDirectory, '.env'),
});

const AUTH_URL = 'http://127.0.0.1:3001/api/v1';

const BASE_URL = 'http://127.0.0.1:3002';

const SESSION_URL = `${BASE_URL}/api/v1/sessions`;

const ALLOWED_ORIGIN = 'http://localhost:5173';

const BLOCKED_ORIGIN = 'https://untrusted.example.com';

let passed = 0;
let failed = 0;

// HTTP REQUEST HELPER

async function request(
  url,
  method = 'GET',
  token,
  body,
  extraHeaders = {},
) {
  const headers = {
    'Content-Type': 'application/json',
    ...extraHeaders,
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
    headers: response.headers,
    data,
  };
}

// LOGIN HELPER

async function login(email, expectedRole) {
  const result = await request(
    `${AUTH_URL}/auth/login`,
    'POST',
    undefined,
    {
      email,
      password: process.env.SEED_PASSWORD,
    },
  );

  assert.equal(
    result.status,
    200,
    `Login failed: ${JSON.stringify(result.data)}`,
  );

  assert.equal(
    result.data.user.role,
    expectedRole,
  );

  assert.ok(result.data.accessToken);

  return result.data.accessToken;
}

// TEST HELPER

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

// MAIN FUNCTION

async function main() {
  assert.ok(
    process.env.SEED_PASSWORD,
    'SEED_PASSWORD is missing',
  );

  const hostToken = await login(
    'host1@example.com',
    'HOST',
  );

  const participantOne = await login(
    'participant1@example.com',
    'PARTICIPANT',
  );

  const participantTwo = await login(
    'participant2@example.com',
    'PARTICIPANT',
  );

  console.log('[SETUP] Host authenticated');

  console.log('[SETUP] Two participants authenticated');

  // TEST 01

  await test(
    '01 - Health liveness endpoint accessible',
    async () => {
      const result = await request(
        `${BASE_URL}/health/live`,
      );

      assert.equal(result.status, 200);
    },
  );

  // TEST 02

  await test(
    '02 - Database readiness endpoint accessible',
    async () => {
      const result = await request(
        `${BASE_URL}/health/ready`,
      );

      assert.equal(result.status, 200);
    },
  );

  // TEST 03

  await test(
    '03 - Helmet X-Content-Type-Options header',
    async () => {
      const result = await request(
        `${BASE_URL}/health/live`,
      );

      assert.equal(
        result.headers.get('x-content-type-options'),
        'nosniff',
      );
    },
  );

  // TEST 04

  await test(
    '04 - Helmet X-Frame-Options header',
    async () => {
      const result = await request(
        `${BASE_URL}/health/live`,
      );

      assert.ok(
        result.headers.get('x-frame-options'),
      );
    },
  );

  // TEST 05

  await test(
    '05 - Content Security Policy configured',
    async () => {
      const result = await request(
        `${BASE_URL}/health/live`,
      );

      assert.ok(
        result.headers.get(
          'content-security-policy',
        ),
      );
    },
  );

  // TEST 06

  await test(
    '06 - X-Powered-By header removed',
    async () => {
      const result = await request(
        `${BASE_URL}/health/live`,
      );

      assert.equal(
        result.headers.get('x-powered-by'),
        null,
      );
    },
  );

  // TEST 07

  await test(
    '07 - Allowed frontend origin accepted',
    async () => {
      const result = await request(
        SESSION_URL,
        'GET',
        hostToken,
        undefined,
        {
          Origin: ALLOWED_ORIGIN,
        },
      );

      assert.equal(result.status, 200);

      assert.equal(
        result.headers.get(
          'access-control-allow-origin',
        ),
        ALLOWED_ORIGIN,
      );
    },
  );

  // TEST 08

  await test(
    '08 - Untrusted origin receives no CORS permission',
    async () => {
      const result = await request(
        SESSION_URL,
        'GET',
        hostToken,
        undefined,
        {
          Origin: BLOCKED_ORIGIN,
        },
      );

      assert.equal(
        result.headers.get(
          'access-control-allow-origin',
        ),
        null,
      );
    },
  );

  // TEST 09

  await test(
    '09 - CORS preflight request succeeds',
    async () => {
      const result = await request(
        `${SESSION_URL}/join`,
        'OPTIONS',
        undefined,
        undefined,
        {
          Origin: ALLOWED_ORIGIN,

          'Access-Control-Request-Method': 'POST',

          'Access-Control-Request-Headers':
            'authorization,content-type',
        },
      );

      assert.ok(
        [200, 204].includes(result.status),
      );

      assert.equal(
        result.headers.get(
          'access-control-allow-origin',
        ),
        ALLOWED_ORIGIN,
      );

      const methods =
        result.headers.get(
          'access-control-allow-methods',
        ) || '';

      assert.ok(methods.includes('POST'));

      const headers =
        result.headers.get(
          'access-control-allow-headers',
        ) || '';

      assert.ok(
        headers.toLowerCase().includes(
          'authorization',
        ),
      );

      assert.ok(
        headers.toLowerCase().includes(
          'content-type',
        ),
      );
    },
  );

  // TEST 10

  await test(
    '10 - Missing JWT rejected',
    async () => {
      const result = await request(
        SESSION_URL,
      );

      assert.equal(result.status, 401);
    },
  );

  // TEST 11

  await test(
    '11 - Invalid JWT rejected',
    async () => {
      const result = await request(
        SESSION_URL,
        'GET',
        'invalid-token',
      );

      assert.equal(result.status, 401);
    },
  );

  // TEST 12

  await test(
    '12 - Participant cannot access host endpoint',
    async () => {
      const result = await request(
        SESSION_URL,
        'GET',
        participantOne,
      );

      assert.equal(result.status, 403);
    },
  );

  // TEST 13

  await test(
    '13 - First ten join attempts allowed by limiter',
    async () => {
      for (let i = 1; i <= 10; i++) {
        const result = await request(
          `${SESSION_URL}/join`,
          'POST',
          participantOne,
          {
            joinCode: 'INVALID!',
          },
        );

        assert.equal(
          result.status,
          400,
          `Unexpected status on attempt ${i}`,
        );

        console.log(
          `  Attempt ${i}: HTTP ${result.status}`,
        );
      }
    },
  );

  // TEST 14

  await test(
    '14 - Eleventh join attempt returns HTTP 429',
    async () => {
      const result = await request(
        `${SESSION_URL}/join`,
        'POST',
        participantOne,
        {
          joinCode: 'INVALID!',
        },
      );

      assert.equal(result.status, 429);
    },
  );

  // TEST 15

  await test(
    '15 - Rate limit error uses standard response',
    async () => {
      const result = await request(
        `${SESSION_URL}/join`,
        'POST',
        participantOne,
        {
          joinCode: 'INVALID!',
        },
      );

      assert.equal(result.status, 429);

      assert.equal(
        result.data.statusCode,
        429,
      );

      assert.equal(
        result.data.errorCode,
        'TOO_MANY_REQUESTS',
      );

      assert.ok(result.data.message);
      assert.ok(result.data.timestamp);
      assert.ok(result.data.path);
      assert.ok(result.data.requestId);
    },
  );

  // TEST 16

  await test(
    '16 - Second participant has independent rate limit',
    async () => {
      const result = await request(
        `${SESSION_URL}/join`,
        'POST',
        participantTwo,
        {
          joinCode: 'INVALID!',
        },
      );

      assert.equal(result.status, 400);
    },
  );

  // TEST 17

  await test(
    '17 - Host APIs unaffected by participant rate limit',
    async () => {
      const result = await request(
        SESSION_URL,
        'GET',
        hostToken,
      );

      assert.equal(result.status, 200);
    },
  );

  // TEST 18

  await test(
    '18 - Health endpoint unaffected by rate limit',
    async () => {
      const result = await request(
        `${BASE_URL}/health/live`,
      );

      assert.equal(result.status, 200);
    },
  );

  // TEST SUMMARY

  console.log(
    '\n========== TEST SUMMARY ==========',
  );

  console.log(`Passed: ${passed}`);
  console.log(`Failed: ${failed}`);
  console.log(`Total:  ${passed + failed}`);

  if (failed > 0) {
    process.exitCode = 1;
  }
}

main().catch((error) => {
  console.error('[ERROR]', error.message);
  console.error(error.stack);

  if (error.cause) {
    console.dir(error.cause, {
      depth: 5,
    });
  }

  process.exitCode = 1;
});