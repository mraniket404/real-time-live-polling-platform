const path = require('node:path');
const assert = require('node:assert/strict');
const { randomUUID } = require('node:crypto');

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
const SESSION_URL = 'http://127.0.0.1:3002/api/v1';

let passed = 0;
let failed = 0;

async function request(url, method, token, body) {
  const headers = {
    'Content-Type': 'application/json',
  };

  if (token) {
    headers.Authorization = `Bearer ${token}`;
  }

  const response = await fetch(url, {
    method,
    headers,
    body: body === undefined
      ? undefined
      : JSON.stringify(body),
    signal: AbortSignal.timeout(15000),
  });

  const text = await response.text();

  return {
    status: response.status,
    data: text ? JSON.parse(text) : null,
  };
}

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

  assert.equal(result.status, 200);
  assert.equal(result.data.user.role, expectedRole);
  assert.ok(result.data.accessToken);

  return result.data.accessToken;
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

    if (error.cause) {
      console.dir(error.cause, { depth: 5 });
    }
  }
}

async function join(token, joinCode) {
  return request(
    `${SESSION_URL}/sessions/join`,
    'POST',
    token,
    { joinCode },
  );
}

async function main() {
  assert.ok(
    process.env.SEED_PASSWORD,
    'SEED_PASSWORD is missing',
  );

  const hostToken = await login(
    'host1@example.com',
    'HOST',
  );

  const participantToken = await login(
    'participant1@example.com',
    'PARTICIPANT',
  );

  const participant2Token = await login(
    'participant2@example.com',
    'PARTICIPANT',
  );

  // Create a dedicated test session.

  const marker =
    `JOIN-TEST-${randomUUID().slice(0, 8)}`;

  const created = await request(
    `${SESSION_URL}/sessions`,
    'POST',
    hostToken,
    {
      title: marker,
      description: 'Participant joining test',
    },
  );

  assert.equal(created.status, 201);

  const sessionId = created.data.id;
  const joinCode = created.data.joinCode;

  const sessionUrl =
    `${SESSION_URL}/sessions/${sessionId}`;

  console.log('Test session ID:', sessionId);
  console.log('Test session title:', marker);
  console.log('Test join code:', joinCode);

  try {
    await test(
      '01 - Missing JWT rejected',
      async () => {
        const result = await join(
          undefined,
          joinCode,
        );

        assert.equal(result.status, 401);
      },
    );

    await test(
      '02 - Host cannot join as participant',
      async () => {
        const result = await join(
          hostToken,
          joinCode,
        );

        assert.equal(result.status, 403);
      },
    );

    await test(
      '03 - Invalid join code format',
      async () => {
        const result = await join(
          participantToken,
          'ABC',
        );

        assert.equal(result.status, 400);
      },
    );

    await test(
      '04 - Unknown join code',
      async () => {
        const result = await join(
          participantToken,
          'ZZZZZZ',
        );

        assert.equal(result.status, 404);
        assert.equal(
          result.data.message,
          'Session not found',
        );
      },
    );

    await test(
      '05 - Cannot join draft session',
      async () => {
        const result = await join(
          participantToken,
          joinCode,
        );

        assert.equal(result.status, 409);
      },
    );

    await test(
      '06 - Start test session',
      async () => {
        const result = await request(
          `${sessionUrl}/start`,
          'POST',
          hostToken,
        );

        assert.equal(result.status, 200);
        assert.equal(result.data.status, 'LIVE');
      },
    );

    let firstJoinedAt;

    await test(
      '07 - Join live session',
      async () => {
        const result = await join(
          participantToken,
          joinCode,
        );

        assert.equal(result.status, 200);
        assert.equal(
          result.data.alreadyJoined,
          false,
        );
        assert.equal(
          result.data.session.id,
          sessionId,
        );
        assert.equal(
          result.data.session.status,
          'LIVE',
        );

        assert.ok(result.data.joinedAt);

        firstJoinedAt = result.data.joinedAt;
      },
    );

    await test(
      '08 - Duplicate join is idempotent',
      async () => {
        const result = await join(
          participantToken,
          joinCode,
        );

        assert.equal(result.status, 200);
        assert.equal(
          result.data.alreadyJoined,
          true,
        );
        assert.equal(
          result.data.joinedAt,
          firstJoinedAt,
        );
      },
    );

    await test(
      '09 - Lowercase join code accepted',
      async () => {
        const result = await join(
          participantToken,
          joinCode.toLowerCase(),
        );

        assert.equal(result.status, 200);
        assert.equal(
          result.data.alreadyJoined,
          true,
        );
      },
    );

    await test(
      '10 - Whitespace normalization',
      async () => {
        const result = await join(
          participantToken,
          `  ${joinCode}  `,
        );

        assert.equal(result.status, 200);
      },
    );

    await test(
      '11 - Five concurrent join requests',
      async () => {
        const results = await Promise.all(
          Array.from({ length: 5 }, () =>
            join(participant2Token, joinCode),
          ),
        );

        for (const result of results) {
          assert.equal(result.status, 200);
        }

        const newMemberships = results.filter(
          (result) =>
            result.data.alreadyJoined === false,
        );

        const existingMemberships = results.filter(
          (result) =>
            result.data.alreadyJoined === true,
        );

        assert.equal(newMemberships.length, 1);
        assert.equal(existingMemberships.length, 4);

        const timestamps = new Set(
          results.map(
            (result) => result.data.joinedAt,
          ),
        );

        assert.equal(timestamps.size, 1);
      },
    );

    await test(
      '12 - Participant ID injection rejected',
      async () => {
        const result = await request(
          `${SESSION_URL}/sessions/join`,
          'POST',
          participantToken,
          {
            joinCode,
            participantId: randomUUID(),
          },
        );

        assert.equal(result.status, 400);
      },
    );

    await test(
      '13 - Participant-safe response',
      async () => {
        const result = await join(
          participantToken,
          joinCode,
        );

        assert.equal(result.status, 200);

        assert.equal(
          'hostId' in result.data.session,
          false,
        );

        assert.equal(
          'joinCode' in result.data.session,
          false,
        );

        assert.ok(
          Array.isArray(result.data.activePolls),
        );
      },
    );

    await test(
      '14 - No active polls returns empty array',
      async () => {
        const result = await join(
          participantToken,
          joinCode,
        );

        assert.equal(result.status, 200);

        assert.deepEqual(
          result.data.activePolls,
          [],
        );
      },
    );

    await test(
      '15 - Participant cannot create session',
      async () => {
        const result = await request(
          `${SESSION_URL}/sessions`,
          'POST',
          participantToken,
          {
            title: 'Unauthorized session',
          },
        );

        assert.equal(result.status, 403);
      },
    );

    await test(
      '16 - Participant cannot end session',
      async () => {
        const result = await request(
          `${sessionUrl}/end`,
          'POST',
          participantToken,
        );

        assert.equal(result.status, 403);
      },
    );

    await test(
      '17 - End test session',
      async () => {
        const result = await request(
          `${sessionUrl}/end`,
          'POST',
          hostToken,
        );

        assert.equal(result.status, 200);
        assert.equal(result.data.status, 'ENDED');
      },
    );

    await test(
      '18 - Cannot join ended session',
      async () => {
        const result = await join(
          participantToken,
          joinCode,
        );

        assert.equal(result.status, 409);
      },
    );
  } finally {
    console.log('\n========== TEST SUMMARY ==========');
    console.log(`Passed: ${passed}`);
    console.log(`Failed: ${failed}`);
    console.log(`Total:  ${passed + failed}`);

    console.log('\nTest session ID:', sessionId);
    console.log('Test session title:', marker);
    console.log('Database verification required.');

    if (failed > 0) {
      process.exitCode = 1;
    }
  }
}

main().catch((error) => {
  console.error('[ERROR]', error.message);
  console.dir(error.cause, { depth: 5 });
  console.error(error.stack);
  process.exitCode = 1;
});