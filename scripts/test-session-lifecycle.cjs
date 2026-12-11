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

async function request(url, method = 'GET', token, body) {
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
    if (error.cause) {
      console.dir(error.cause, { depth: 5 });
    }
  }
}

async function main() {
  assert.ok(
    process.env.SEED_PASSWORD,
    'SEED_PASSWORD is missing',
  );

  const hostToken = await login('host1@example.com');
  const otherHostToken = await login('host2@example.com');

  const marker = `LIFECYCLE-${randomUUID().slice(0, 8)}`;

  const created = await request(
    `${SESSION_URL}/sessions`,
    'POST',
    hostToken,
    {
      title: marker,
      description: 'Session lifecycle integration test',
    },
  );

  assert.equal(created.status, 201);
  assert.equal(created.data.status, 'DRAFT');

  const sessionId = created.data.id;
  const url = `${SESSION_URL}/sessions/${sessionId}`;

  console.log('Test session ID:', sessionId);
  console.log('Test session title:', marker);

  await test('01 - Initial session is DRAFT', async () => {
    const result = await request(url, 'GET', hostToken);

    assert.equal(result.status, 200);
    assert.equal(result.data.status, 'DRAFT');
    assert.equal(result.data.startedAt, null);
    assert.equal(result.data.endedAt, null);
  });

  await test('02 - Cannot end draft session', async () => {
    const result = await request(
      `${url}/end`,
      'POST',
      hostToken,
    );

    assert.equal(result.status, 409);
  });

  await test('03 - Other host cannot start session', async () => {
    const result = await request(
      `${url}/start`,
      'POST',
      otherHostToken,
    );

    assert.equal(result.status, 404);
    assert.equal(result.data.message, 'Session not found');
  });

  await test('04 - Missing JWT rejected', async () => {
    const result = await request(
      `${url}/start`,
      'POST',
    );

    assert.equal(result.status, 401);
  });

  await test('05 - Invalid UUID rejected', async () => {
    const result = await request(
      `${SESSION_URL}/sessions/invalid-id/start`,
      'POST',
      hostToken,
    );

    assert.equal(result.status, 400);
  });

  await test('06 - Concurrent start requests', async () => {
    const results = await Promise.all(
      Array.from({ length: 5 }, () =>
        request(`${url}/start`, 'POST', hostToken),
      ),
    );

    const statuses = results
      .map((result) => result.status)
      .sort((a, b) => a - b);

    assert.deepEqual(
      statuses,
      [200, 409, 409, 409, 409],
    );

    const successful = results.find(
      (result) => result.status === 200,
    );

    assert.equal(successful.data.status, 'LIVE');
    assert.ok(successful.data.startedAt);
    assert.equal(successful.data.endedAt, null);
  });

  await test('07 - Session is now LIVE', async () => {
    const result = await request(url, 'GET', hostToken);

    assert.equal(result.status, 200);
    assert.equal(result.data.status, 'LIVE');
    assert.ok(result.data.startedAt);
  });

  await test('08 - Duplicate start rejected', async () => {
    const result = await request(
      `${url}/start`,
      'POST',
      hostToken,
    );

    assert.equal(result.status, 409);
  });

  await test('09 - Cannot update live session', async () => {
    const result = await request(
      url,
      'PATCH',
      hostToken,
      { title: 'Updated live session' },
    );

    assert.equal(result.status, 409);
  });

  await test('10 - Cannot delete live session', async () => {
    const result = await request(
      url,
      'DELETE',
      hostToken,
    );

    assert.equal(result.status, 409);
  });

  await test('11 - Other host cannot end session', async () => {
    const result = await request(
      `${url}/end`,
      'POST',
      otherHostToken,
    );

    assert.equal(result.status, 404);
    assert.equal(result.data.message, 'Session not found');
  });

  await test('12 - Concurrent end requests', async () => {
    const results = await Promise.all(
      Array.from({ length: 5 }, () =>
        request(`${url}/end`, 'POST', hostToken),
      ),
    );

    const statuses = results
      .map((result) => result.status)
      .sort((a, b) => a - b);

    assert.deepEqual(
      statuses,
      [200, 409, 409, 409, 409],
    );

    const successful = results.find(
      (result) => result.status === 200,
    );

    assert.equal(successful.data.status, 'ENDED');
    assert.ok(successful.data.endedAt);
  });

  await test('13 - Session is now ENDED', async () => {
    const result = await request(url, 'GET', hostToken);

    assert.equal(result.status, 200);
    assert.equal(result.data.status, 'ENDED');
    assert.ok(result.data.startedAt);
    assert.ok(result.data.endedAt);
  });

  await test('14 - End timestamp is valid', async () => {
    const result = await request(url, 'GET', hostToken);

    assert.equal(result.status, 200);

    const startedAt = new Date(result.data.startedAt);
    const endedAt = new Date(result.data.endedAt);

    assert.ok(Number.isFinite(startedAt.getTime()));
    assert.ok(Number.isFinite(endedAt.getTime()));
    assert.ok(endedAt >= startedAt);
  });

  await test('15 - Cannot restart ended session', async () => {
    const result = await request(
      `${url}/start`,
      'POST',
      hostToken,
    );

    assert.equal(result.status, 409);
  });

  await test('16 - Duplicate end rejected', async () => {
    const result = await request(
      `${url}/end`,
      'POST',
      hostToken,
    );

    assert.equal(result.status, 409);
  });

  await test('17 - Cannot update ended session', async () => {
    const result = await request(
      url,
      'PATCH',
      hostToken,
      { title: 'Updated ended session' },
    );

    assert.equal(result.status, 409);
  });

  await test('18 - Cannot delete ended session', async () => {
    const result = await request(
      url,
      'DELETE',
      hostToken,
    );

    assert.equal(result.status, 409);
  });

  console.log('\n========== TEST SUMMARY ==========');
  console.log(`Passed: ${passed}`);
  console.log(`Failed: ${failed}`);
  console.log(`Total:  ${passed + failed}`);

  console.log('\nTest session ID:', sessionId);
  console.log('Test session title:', marker);
  console.log('Database cleanup required.');

  if (failed > 0) {
    process.exitCode = 1;
  }
}

main().catch((error) => {
  console.error('[ERROR]', error.message);
  console.dir(error.cause, { depth: 5 });
  console.error(error.stack);
  process.exitCode = 1;
});