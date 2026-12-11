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

  return {
    token: result.data.accessToken,
    user: result.data.user,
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

async function getState(sessionId, token) {
  return request(
    `${SESSION_URL}/sessions/${sessionId}/state`,
    'GET',
    token,
  );
}

async function main() {
  assert.ok(
    process.env.SEED_PASSWORD,
    'SEED_PASSWORD is missing',
  );

  const host = await login(
    'host1@example.com',
    'HOST',
  );

  const participant = await login(
    'participant1@example.com',
    'PARTICIPANT',
  );

  const nonMember = await login(
    'participant2@example.com',
    'PARTICIPANT',
  );

  const marker =
    `STATE-TEST-${randomUUID().slice(0, 8)}`;

  const created = await request(
    `${SESSION_URL}/sessions`,
    'POST',
    host.token,
    {
      title: marker,
      description: 'Reconnect snapshot test',
    },
  );

  assert.equal(created.status, 201);

  const sessionId = created.data.id;
  const joinCode = created.data.joinCode;

  const sessionUrl =
    `${SESSION_URL}/sessions/${sessionId}`;

  console.log('Test session ID:', sessionId);
  console.log('Test session title:', marker);

  let joinedAt;

  try {
    await test(
      '01 - Missing JWT rejected',
      async () => {
        const result = await getState(sessionId);

        assert.equal(result.status, 401);
      },
    );

    await test(
      '02 - Invalid JWT rejected',
      async () => {
        const result = await getState(
          sessionId,
          'invalid-token',
        );

        assert.equal(result.status, 401);
      },
    );

    await test(
      '03 - Host cannot access participant snapshot',
      async () => {
        const result = await getState(
          sessionId,
          host.token,
        );

        assert.equal(result.status, 403);
      },
    );

    await test(
      '04 - Invalid session UUID rejected',
      async () => {
        const result = await getState(
          'invalid-uuid',
          participant.token,
        );

        assert.equal(result.status, 400);
      },
    );

    await test(
      '05 - Unknown session rejected',
      async () => {
        const result = await getState(
          randomUUID(),
          participant.token,
        );

        assert.equal(result.status, 404);
        assert.equal(
          result.data.message,
          'Session not found',
        );
      },
    );

    await test(
      '06 - Draft session inaccessible',
      async () => {
        const result = await getState(
          sessionId,
          participant.token,
        );

        assert.equal(result.status, 404);
      },
    );

    await test(
      '07 - Host starts session',
      async () => {
        const result = await request(
          `${sessionUrl}/start`,
          'POST',
          host.token,
        );

        assert.equal(result.status, 200);
        assert.equal(result.data.status, 'LIVE');
      },
    );

    await test(
      '08 - Non-member cannot access live session',
      async () => {
        const result = await getState(
          sessionId,
          nonMember.token,
        );

        assert.equal(result.status, 404);
        assert.equal(
          result.data.message,
          'Session not found',
        );
      },
    );

    await test(
      '09 - Participant joins session',
      async () => {
        const result = await request(
          `${SESSION_URL}/sessions/join`,
          'POST',
          participant.token,
          { joinCode },
        );

        assert.equal(result.status, 200);
        assert.equal(
          result.data.alreadyJoined,
          false,
        );

        joinedAt = result.data.joinedAt;

        assert.ok(joinedAt);
      },
    );

    await test(
      '10 - Joined participant retrieves snapshot',
      async () => {
        const result = await getState(
          sessionId,
          participant.token,
        );

        assert.equal(result.status, 200);
        assert.equal(
          result.data.session.id,
          sessionId,
        );
        assert.equal(
          result.data.session.status,
          'LIVE',
        );
        assert.equal(
          result.data.participantId,
          participant.user.id,
        );
      },
    );

    await test(
      '11 - Original membership timestamp preserved',
      async () => {
        const result = await getState(
          sessionId,
          participant.token,
        );

        assert.equal(result.status, 200);
        assert.equal(result.data.joinedAt, joinedAt);
      },
    );

    await test(
      '12 - Snapshot does not expose private fields',
      async () => {
        const result = await getState(
          sessionId,
          participant.token,
        );

        assert.equal(result.status, 200);

        assert.deepEqual(
          Object.keys(result.data.session).sort(),
          [
            'id',
            'title',
            'description',
            'status',
            'startedAt',
          ].sort(),
        );

        assert.deepEqual(
          Object.keys(result.data).sort(),
          [
            'participantId',
            'joinedAt',
            'session',
            'activePolls',
          ].sort(),
        );
      },
    );

    await test(
      '13 - No active polls returns empty array',
      async () => {
        const result = await getState(
          sessionId,
          participant.token,
        );

        assert.equal(result.status, 200);

        assert.deepEqual(
          result.data.activePolls,
          [],
        );
      },
    );

    await test(
      '14 - Five concurrent snapshot requests',
      async () => {
        const results = await Promise.all(
          Array.from({ length: 5 }, () =>
            getState(
              sessionId,
              participant.token,
            ),
          ),
        );

        for (const result of results) {
          assert.equal(result.status, 200);
          assert.equal(
            result.data.joinedAt,
            joinedAt,
          );
          assert.equal(
            result.data.session.id,
            sessionId,
          );
        }
      },
    );

    await test(
      '15 - Non-member still denied after another user joins',
      async () => {
        const result = await getState(
          sessionId,
          nonMember.token,
        );

        assert.equal(result.status, 404);
      },
    );

    await test(
      '16 - Participant cannot access host details API',
      async () => {
        const result = await request(
          sessionUrl,
          'GET',
          participant.token,
        );

        assert.equal(result.status, 403);
      },
    );

    await test(
      '17 - Host ends session',
      async () => {
        const result = await request(
          `${sessionUrl}/end`,
          'POST',
          host.token,
        );

        assert.equal(result.status, 200);
        assert.equal(result.data.status, 'ENDED');
      },
    );

    await test(
      '18 - Member can retrieve ended session',
      async () => {
        const result = await getState(
          sessionId,
          participant.token,
        );

        assert.equal(result.status, 200);
        assert.equal(
          result.data.session.status,
          'ENDED',
        );
      },
    );

    await test(
      '19 - Ended session has no active polls',
      async () => {
        const result = await getState(
          sessionId,
          participant.token,
        );

        assert.equal(result.status, 200);

        assert.deepEqual(
          result.data.activePolls,
          [],
        );
      },
    );

    await test(
      '20 - Non-member cannot access ended session',
      async () => {
        const result = await getState(
          sessionId,
          nonMember.token,
        );

        assert.equal(result.status, 404);
      },
    );
  } finally {
    console.log('\n========== TEST SUMMARY ==========');
    console.log(`Passed: ${passed}`);
    console.log(`Failed: ${failed}`);
    console.log(`Total:  ${passed + failed}`);

    console.log('\nTest session ID:', sessionId);
    console.log('Test session title:', marker);

    if (failed > 0) {
      process.exitCode = 1;
    }
  }
}

main().catch((error) => {
  console.error('[ERROR]', error.message);
  console.error(error.stack);

  if (error.cause) {
    console.dir(error.cause, { depth: 5 });
  }

  process.exitCode = 1;
});