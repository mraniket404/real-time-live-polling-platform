
const assert = require('node:assert/strict');

const SWAGGER_URL =
  'http://localhost:3002/docs-json';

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
  console.log('\n=== POLL SWAGGER TESTS ===\n');

  const response = await fetch(SWAGGER_URL, {
    signal: AbortSignal.timeout(15000),
  });

  assert.equal(response.status, 200);

  const document = await response.json();

  const paths = document.paths;
  const schemas = document.components.schemas;

  const listPath =
    '/api/v1/sessions/{id}/polls';

  const detailPath =
    '/api/v1/polls/{id}';

  const openPath =
    '/api/v1/polls/{id}/open';

  const closePath =
    '/api/v1/polls/{id}/close';

  await test('PS-01: Valid OpenAPI document', () => {
    assert.ok(document.openapi);
    assert.ok(document.paths);
    assert.ok(document.components);
  });

  await test('PS-02: Correct API title', () => {
    assert.equal(
      document.info.title,
      'Session Service API',
    );
  });

  await test('PS-03: Create poll endpoint', () => {
    assert.ok(paths[listPath].post);
  });

  await test('PS-04: List polls endpoint', () => {
    assert.ok(paths[listPath].get);
  });

  await test('PS-05: Retrieve poll endpoint', () => {
    assert.ok(paths[detailPath].get);
  });

  await test('PS-06: Update poll endpoint', () => {
    assert.ok(paths[detailPath].patch);
  });

  await test('PS-07: Delete poll endpoint', () => {
    assert.ok(paths[detailPath].delete);
  });

  await test('PS-08: Open poll endpoint', () => {
    assert.ok(paths[openPath].post);
  });

  await test('PS-09: Close poll endpoint', () => {
    assert.ok(paths[closePath].post);
  });

  await test('PS-10: CreatePollDto schema', () => {
    assert.ok(schemas.CreatePollDto);
    assert.ok(schemas.CreatePollDto.properties.question);
    assert.ok(schemas.CreatePollDto.properties.type);
  });

  await test('PS-11: UpdatePollDto schema', () => {
    assert.ok(schemas.UpdatePollDto);
  });

  await test('PS-12: PollResponseDto schema', () => {
    assert.ok(schemas.PollResponseDto);
    assert.ok(schemas.PollResponseDto.properties.options);
  });

  await test('PS-13: Paginated response schema', () => {
    const schema = schemas.PaginatedPollResponseDto;

    assert.ok(schema);
    assert.ok(schema.properties.data);
    assert.ok(schema.properties.meta);
  });

  await test('PS-14: Pagination metadata schema', () => {
    const properties =
      schemas.PollPaginationMetaDto.properties;

    for (const field of [
      'page',
      'limit',
      'total',
      'totalPages',
      'hasNextPage',
      'hasPreviousPage',
    ]) {
      assert.ok(
        properties[field],
        `Missing metadata field: ${field}`,
      );
    }
  });

  await test('PS-15: All six query parameters documented', () => {
    const parameters = paths[listPath].get.parameters;

    const names = parameters
      .filter((parameter) => parameter.in === 'query')
      .map((parameter) => parameter.name);

    for (const name of [
      'search',
      'type',
      'status',
      'isQuiz',
      'page',
      'limit',
    ]) {
      assert.ok(
        names.includes(name),
        `Missing query parameter: ${name}`,
      );
    }
  });

  await test('PS-16: Create response status 201', () => {
    assert.ok(paths[listPath].post.responses['201']);
  });

  await test('PS-17: Delete response status 204', () => {
    assert.ok(paths[detailPath].delete.responses['204']);
  });

  await test('PS-18: Open and close response status 200', () => {
    assert.ok(paths[openPath].post.responses['200']);
    assert.ok(paths[closePath].post.responses['200']);
  });

  await test('PS-19: Bearer authentication documented', () => {
    const bearer =
      document.components.securitySchemes.bearer;

    assert.ok(bearer);
    assert.equal(bearer.type, 'http');
    assert.equal(bearer.scheme, 'bearer');
  });

  await test('PS-20: Security and error responses', () => {
    const operations = [
      paths[listPath].post,
      paths[listPath].get,
      paths[detailPath].get,
      paths[detailPath].patch,
      paths[detailPath].delete,
      paths[openPath].post,
      paths[closePath].post,
    ];

    for (const operation of operations) {
      assert.ok(
        operation.security?.some(
          (security) => Object.hasOwn(security, 'bearer'),
        ),
        'Bearer security missing',
      );

      for (const status of [
        '400',
        '401',
        '403',
        '404',
        '429',
      ]) {
        assert.ok(
          operation.responses[status],
          `Missing response status: ${status}`,
        );
      }
    }
  });

  console.log('\n=== TEST SUMMARY ===');
  console.log(`Passed: ${passed}`);
  console.log(`Failed: ${failed}`);
  console.log(`Total:  ${passed + failed}`);

  if (failed > 0) {
    process.exitCode = 1;
  }
}

main().catch((error) => {
  console.error('\nSwagger testing failed:');
  console.error(error.message);
  process.exitCode = 1;
});
