const path = require('node:path');
const assert = require('node:assert/strict');
const { randomUUID } = require('node:crypto');

const dotenv = require(
  '../services/auth-service/node_modules/dotenv',
);

dotenv.config({
  path: path.resolve(
    __dirname,
    '../services/auth-service/.env',
  ),
});

const AUTH_URL = 'http://localhost:3001/api/v1';
const SESSION_URL = 'http://localhost:3002/api/v1';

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
  });

  const text = await response.text();

  return {
    status: response.status,
    data: text ? JSON.parse(text) : null,
  };
}

async function login(email) {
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
  assert.equal(result.data.user.role, 'HOST');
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
  }
}

async function main() {
  if (
    process.env.NODE_ENV !== 'development' ||
    process.env.DB_NAME !== 'live_polling_db' ||
    !process.env.SEED_PASSWORD
  ) {
    throw new Error(
      'Development database and seed password required',
    );
  }

  const hostOne = await login('host1@example.com');
  const hostTwo = await login('host2@example.com');

  const marker = `CRUD-${randomUUID().slice(0, 8)}`;

  let sessionId;

  try {
    const created = await request(
      `${SESSION_URL}/sessions`,
      'POST',
      hostOne,
      {
        title: marker,
        description: 'Automated CRUD smoke test',
      },
    );

    assert.equal(created.status, 201);
    assert.equal(created.data.status, 'DRAFT');

    sessionId = created.data.id;

    await test('01 - Create session', async () => {
      assert.ok(sessionId);
      assert.match(
        created.data.joinCode,
        /^[ABCDEFGHJKLMNPQRSTUVWXYZ23456789]{6}$/,
      );
    });

    await test('02 - List sessions', async () => {
      const result = await request(
        `${SESSION_URL}/sessions`,
        'GET',
        hostOne,
      );

      assert.equal(result.status, 200);
      assert.ok(Array.isArray(result.data.data));
      assert.ok(result.data.meta);
    });

    await test('03 - Get session details', async () => {
      const result = await request(
        `${SESSION_URL}/sessions/${sessionId}`,
        'GET',
        hostOne,
      );

      assert.equal(result.status, 200);
      assert.equal(result.data.id, sessionId);
    });

    await test('04 - Search by title', async () => {
      const result = await request(
        `${SESSION_URL}/sessions?search=${marker}`,
        'GET',
        hostOne,
      );

      assert.equal(result.status, 200);
      assert.equal(result.data.meta.total, 1);
      assert.equal(result.data.data[0].id, sessionId);
    });

    await test('05 - Filter draft sessions', async () => {
      const result = await request(
        `${SESSION_URL}/sessions?status=DRAFT`,
        'GET',
        hostOne,
      );

      assert.equal(result.status, 200);

      assert.ok(
        result.data.data.every(
          (session) => session.status === 'DRAFT',
        ),
      );
    });

    await test('06 - Pagination', async () => {
      const result = await request(
        `${SESSION_URL}/sessions?page=1&limit=1`,
        'GET',
        hostOne,
      );

      assert.equal(result.status, 200);
      assert.equal(result.data.meta.page, 1);
      assert.equal(result.data.meta.limit, 1);
      assert.equal(result.data.data.length, 1);
    });

    await test('07 - Update session', async () => {
      const result = await request(
        `${SESSION_URL}/sessions/${sessionId}`,
        'PATCH',
        hostOne,
        {
          title: `${marker}-Updated`,
          description: 'Updated successfully',
        },
      );

      assert.equal(result.status, 200);
      assert.equal(
        result.data.title,
        `${marker}-Updated`,
      );
    });

    await test('08 - Clear description', async () => {
      const result = await request(
        `${SESSION_URL}/sessions/${sessionId}`,
        'PATCH',
        hostOne,
        { description: null },
      );

      assert.equal(result.status, 200);
      assert.equal(result.data.description, null);
    });

    await test('09 - Other host cannot view', async () => {
      const result = await request(
        `${SESSION_URL}/sessions/${sessionId}`,
        'GET',
        hostTwo,
      );

      assert.equal(result.status, 404);
    });

    await test('10 - Other host cannot update', async () => {
      const result = await request(
        `${SESSION_URL}/sessions/${sessionId}`,
        'PATCH',
        hostTwo,
        { title: 'Unauthorized update' },
      );

      assert.equal(result.status, 404);
    });

    await test('11 - Other host cannot delete', async () => {
      const result = await request(
        `${SESSION_URL}/sessions/${sessionId}`,
        'DELETE',
        hostTwo,
      );

      assert.equal(result.status, 404);
    });

    await test('12 - Other host list isolation', async () => {
      const result = await request(
        `${SESSION_URL}/sessions?search=${marker}`,
        'GET',
        hostTwo,
      );

      assert.equal(result.status, 200);
      assert.equal(result.data.meta.total, 0);
    });

    await test('13 - Invalid UUID', async () => {
      const result = await request(
        `${SESSION_URL}/sessions/invalid-id`,
        'GET',
        hostOne,
      );

      assert.equal(result.status, 400);
    });

    await test('14 - Invalid pagination', async () => {
      const result = await request(
        `${SESSION_URL}/sessions?page=0&limit=101`,
        'GET',
        hostOne,
      );

      assert.equal(result.status, 400);
    });

    await test('15 - Invalid status filter', async () => {
      const result = await request(
        `${SESSION_URL}/sessions?status=INVALID`,
        'GET',
        hostOne,
      );

      assert.equal(result.status, 400);
    });

    await test('16 - Empty update rejected', async () => {
      const result = await request(
        `${SESSION_URL}/sessions/${sessionId}`,
        'PATCH',
        hostOne,
        {},
      );

      assert.equal(result.status, 400);
    });

    await test('17 - Status injection rejected', async () => {
      const result = await request(
        `${SESSION_URL}/sessions/${sessionId}`,
        'PATCH',
        hostOne,
        { status: 'LIVE' },
      );

      assert.equal(result.status, 400);
    });

    await test('18 - Missing JWT rejected', async () => {
      const result = await request(
        `${SESSION_URL}/sessions`,
      );

      assert.equal(result.status, 401);
    });

    await test('19 - Delete draft session', async () => {
      const result = await request(
        `${SESSION_URL}/sessions/${sessionId}`,
        'DELETE',
        hostOne,
      );

      assert.equal(result.status, 204);
    });

    await test('20 - Deleted session not found', async () => {
      const result = await request(
        `${SESSION_URL}/sessions/${sessionId}`,
        'GET',
        hostOne,
      );

      assert.equal(result.status, 404);
    });
  } finally {
    if (sessionId) {
      try {
        const cleanup = await request(
          `${SESSION_URL}/sessions/${sessionId}`,
          'DELETE',
          hostOne,
        );

        if (![204, 404].includes(cleanup.status)) {
          throw new Error(
            `Cleanup returned HTTP ${cleanup.status}`,
          );
        }

        console.log('[PASS] Test record cleanup');
      } catch (error) {
        failed++;
        console.error('[FAIL] Cleanup:', error.message);
      }
    }

    console.log('\n========== TEST SUMMARY ==========');
    console.log(`Passed: ${passed}`);
    console.log(`Failed: ${failed}`);
    console.log(`Total:  ${passed + failed}`);

    if (failed > 0) {
      process.exitCode = 1;
    }
  }
}

main().catch((error) => {
  console.error(error.message);
  process.exitCode = 1;
});
