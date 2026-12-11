const assert = require('node:assert/strict');

const BASE_URL = 'http://127.0.0.1:3002';

let passed = 0;
let failed = 0;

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
  const response = await fetch(
    `${BASE_URL}/docs-json`,
    {
      signal: AbortSignal.timeout(15000),
    },
  );

  assert.equal(response.status, 200);

  const document = await response.json();

  // TEST 01

  await test('01 - Swagger JSON available', () => {
    assert.equal(response.status, 200);
    assert.ok(document.openapi);
  });

  // TEST 02

  await test('02 - Swagger UI available', async () => {
    const ui = await fetch(`${BASE_URL}/docs`, {
      signal: AbortSignal.timeout(15000),
    });

    assert.equal(ui.status, 200);

    const html = await ui.text();

    assert.ok(html.includes('Swagger UI'));
  });

  // TEST 03

  await test('03 - Correct API title', () => {
    assert.equal(
      document.info.title,
      'Session Service API',
    );
  });

  // TEST 04

  await test('04 - Correct API version', () => {
    assert.equal(
      document.info.version,
      '1.0.0',
    );
  });

  // TEST 05

  await test('05 - JWT bearer security defined', () => {
    const bearer =
      document.components.securitySchemes.bearer;

    assert.equal(bearer.type, 'http');

    assert.equal(bearer.scheme, 'bearer');

    assert.equal(bearer.bearerFormat, 'JWT');
  });

  // SESSION ENDPOINTS

  const endpoints = [
    ['post', '/api/v1/sessions', '201'],
    ['get', '/api/v1/sessions', '200'],
    ['post', '/api/v1/sessions/join', '200'],
    ['get', '/api/v1/sessions/{id}/state', '200'],
    ['get', '/api/v1/sessions/{id}', '200'],
    ['patch', '/api/v1/sessions/{id}', '200'],
    ['delete', '/api/v1/sessions/{id}', '204'],
    ['post', '/api/v1/sessions/{id}/start', '200'],
    ['post', '/api/v1/sessions/{id}/end', '200'],
  ];

  // TEST 06-14

  for (const [index, endpoint] of endpoints.entries()) {
    const [method, route, status] = endpoint;

    await test(
      `${String(index + 6).padStart(2, '0')} - ${method.toUpperCase()} ${route}`,
      () => {
        const operation =
          document.paths[route]?.[method];

        assert.ok(operation);

        assert.ok(operation.responses[status]);
      },
    );
  }

  // TEST 15

  await test('15 - All session APIs require JWT', () => {
    for (const [method, route] of endpoints) {
      const operation =
        document.paths[route][method];

      assert.ok(
        operation.security?.some(
          (security) =>
            Object.hasOwn(security, 'bearer'),
        ),
        `Missing JWT security: ${method} ${route}`,
      );
    }
  });

  // TEST 16

  await test('16 - HTTP 401 documented', () => {
    for (const [method, route] of endpoints) {
      assert.ok(
        document.paths[route][method]
          .responses['401'],
      );
    }
  });

  // TEST 17

  await test('17 - HTTP 403 documented', () => {
    for (const [method, route] of endpoints) {
      assert.ok(
        document.paths[route][method]
          .responses['403'],
      );
    }
  });

  // TEST 18

  await test('18 - HTTP 429 documented', () => {
    for (const [method, route] of endpoints) {
      assert.ok(
        document.paths[route][method]
          .responses['429'],
      );
    }
  });

  // TEST 19

  await test('19 - CreateSessionDto excludes protected fields', () => {
    const properties =
      document.components.schemas
        .CreateSessionDto.properties;

    assert.ok(properties.title);

    for (const field of [
      'hostId',
      'status',
      'joinCode',
    ]) {
      assert.equal(
        Object.hasOwn(properties, field),
        false,
      );
    }
  });

  // TEST 20

  await test('20 - Participant options exclude correct answers', () => {
    const properties =
      document.components.schemas
        .ParticipantOptionDto.properties;

    assert.ok(properties.id);
    assert.ok(properties.text);
    assert.ok(properties.position);

    assert.equal(
      Object.hasOwn(properties, 'isCorrect'),
      false,
    );

    assert.equal(
      Object.hasOwn(properties, 'correctAnswer'),
      false,
    );
  });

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

  process.exitCode = 1;
});