const { randomUUID } = require('node:crypto');
const path = require('node:path');
const assert = require('node:assert/strict');
const { execFileSync } = require('node:child_process');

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

const SESSION_ID =
  '00000001-0000-4000-8000-000000000001';

const JOIN_CODE = 'JS2026';

let passed = 0;
let failed = 0;

// HTTP REQUEST HELPER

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

// DATABASE QUERY HELPER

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

// TEST EXECUTION HELPER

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

// MAIN TEST FUNCTION

async function main() {
  assert.ok(
    process.env.SEED_PASSWORD,
    'SEED_PASSWORD is missing',
  );

  // Prevent accidental execution against
  // a non-development database configuration.

  assert.equal(
    process.env.DB_NAME,
    'live_polling_db',
    'This script requires the local development database',
  );

  // Verify seeded session exists and is LIVE.

  const sessionStatus = queryDatabase(`
    SELECT status
    FROM session.sessions
    WHERE id = '${SESSION_ID}'
      AND join_code = '${JOIN_CODE}';
  `);

  assert.equal(
    sessionStatus,
    'LIVE',
    'Seeded session must be LIVE',
  );

  // Read expected active polls from PostgreSQL.

  const expectedPolls = JSON.parse(
    queryDatabase(`
      SELECT COALESCE(
        json_agg(
          json_build_object(
            'id', p.id,
            'question', p.question,
            'type', p.type,
            'status', p.status,
            'position', p.position,
            'options', (
              SELECT COALESCE(
                json_agg(
                  json_build_object(
                    'id', o.id,
                    'text', o.text,
                    'position', o.position
                  )
                  ORDER BY o.position, o.id
                ),
                '[]'::json
              )
              FROM session.options o
              WHERE o.poll_id = p.id
            )
          )
          ORDER BY p.position, p.id
        ),
        '[]'::json
      )
      FROM session.polls p
      WHERE p.session_id = '${SESSION_ID}'
        AND p.status = 'OPEN';
    `),
  );

  assert.ok(
    expectedPolls.length > 0,
    'Seeded session has no open polls',
  );

  assert.ok(
    expectedPolls.some(
      (poll) => poll.options.length > 0,
    ),
    'No open poll contains options',
  );

  console.log('[SETUP] Seeded session verified');
  console.log(
    '[SETUP] Expected active polls:',
    expectedPolls.length,
  );

  // Create a fresh participant for every execution.

  const email =
    `late-joiner-${randomUUID().slice(0, 16)}@example.com`;

  const registration = await request(
    `${AUTH_URL}/auth/register`,
    'POST',
    undefined,
    {
      name: 'Late Joiner Test Participant',
      email,
      password: process.env.SEED_PASSWORD,
    },
  );

  assert.equal(
    registration.status,
    201,
    `Registration failed: ${
      JSON.stringify(registration.data)
    }`,
  );

  assert.equal(
    registration.data.role,
    'PARTICIPANT',
  );

  assert.ok(registration.data.id);

  console.log(
    '[SETUP] New participant registered:',
    email,
  );

  // Login newly registered participant.

  const login = await request(
    `${AUTH_URL}/auth/login`,
    'POST',
    undefined,
    {
      email,
      password: process.env.SEED_PASSWORD,
    },
  );

  assert.equal(
    login.status,
    200,
    `Login failed: ${JSON.stringify(login.data)}`,
  );

  assert.equal(
    login.data.user.role,
    'PARTICIPANT',
  );

  assert.ok(login.data.accessToken);

  const token = login.data.accessToken;
  const participantId = login.data.user.id;

  assert.equal(
    participantId,
    registration.data.id,
  );

  assert.match(
    participantId,
    /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i,
  );

  console.log('[SETUP] Participant login successful');
  console.log('Participant ID:', participantId);
  console.log('Session ID:', SESSION_ID);

  // Confirm participant has not joined before testing.

  const initialMembershipCount = queryDatabase(`
    SELECT COUNT(*)
    FROM session.session_participants
    WHERE session_id = '${SESSION_ID}'
      AND participant_id = '${participantId}';
  `);

  assert.equal(
    Number(initialMembershipCount),
    0,
    'Fresh participant already has a membership',
  );

  console.log('[SETUP] No existing membership found');

  let joined;
  let snapshot;

  try {
    // TEST 01

    await test(
      '01 - Late participant joins live session',
      async () => {
        joined = await request(
          `${SESSION_URL}/sessions/join`,
          'POST',
          token,
          {
            joinCode: JOIN_CODE,
          },
        );

        assert.equal(joined.status, 200);

        assert.equal(
          joined.data.alreadyJoined,
          false,
        );

        assert.equal(
          joined.data.session.id,
          SESSION_ID,
        );

        assert.equal(
          joined.data.session.status,
          'LIVE',
        );
      },
    );

    // TEST 02

    await test(
      '02 - Active poll count matches database',
      async () => {
        assert.equal(
          joined.data.activePolls.length,
          expectedPolls.length,
        );
      },
    );

    // TEST 03

    await test(
      '03 - Only open polls are returned',
      async () => {
        for (const poll of joined.data.activePolls) {
          assert.equal(poll.status, 'OPEN');
        }
      },
    );

    // TEST 04

    await test(
      '04 - Poll IDs and ordering match database',
      async () => {
        assert.deepEqual(
          joined.data.activePolls.map(
            (poll) => poll.id,
          ),
          expectedPolls.map(
            (poll) => poll.id,
          ),
        );
      },
    );

    // TEST 05

    await test(
      '05 - Poll questions and types are correct',
      async () => {
        for (
          let i = 0;
          i < expectedPolls.length;
          i++
        ) {
          const actual =
            joined.data.activePolls[i];

          const expected =
            expectedPolls[i];

          assert.equal(
            actual.question,
            expected.question,
          );

          assert.equal(
            actual.type,
            expected.type,
          );

          assert.equal(
            actual.position,
            expected.position,
          );
        }
      },
    );

    // TEST 06

    await test(
      '06 - Poll options match database',
      async () => {
        for (
          let i = 0;
          i < expectedPolls.length;
          i++
        ) {
          assert.deepEqual(
            joined.data.activePolls[i].options,
            expectedPolls[i].options,
          );
        }
      },
    );

    // TEST 07

    await test(
      '07 - Correct answers are not exposed',
      async () => {
        for (const poll of joined.data.activePolls) {
          for (const option of poll.options) {
            assert.equal(
              'isCorrect' in option,
              false,
            );

            assert.equal(
              'is_correct' in option,
              false,
            );

            assert.equal(
              'correctAnswer' in option,
              false,
            );

            assert.deepEqual(
              Object.keys(option).sort(),
              ['id', 'text', 'position'].sort(),
            );
          }
        }
      },
    );

    // TEST 08

    await test(
      '08 - Private session fields are not exposed',
      async () => {
        assert.equal(
          'hostId' in joined.data.session,
          false,
        );

        assert.equal(
          'joinCode' in joined.data.session,
          false,
        );
      },
    );

    // TEST 09

    await test(
      '09 - Reconnect snapshot retrieves active polls',
      async () => {
        snapshot = await request(
          `${SESSION_URL}/sessions/${SESSION_ID}/state`,
          'GET',
          token,
        );

        assert.equal(snapshot.status, 200);

        assert.deepEqual(
          snapshot.data.activePolls,
          joined.data.activePolls,
        );
      },
    );

    // TEST 10

    await test(
      '10 - Reconnect preserves participant membership',
      async () => {
        assert.equal(
          snapshot.data.participantId,
          participantId,
        );

        assert.equal(
          snapshot.data.joinedAt,
          joined.data.joinedAt,
        );
      },
    );

    // TEST 11

    await test(
      '11 - Duplicate join preserves active poll state',
      async () => {
        const result = await request(
          `${SESSION_URL}/sessions/join`,
          'POST',
          token,
          {
            joinCode: JOIN_CODE,
          },
        );

        assert.equal(result.status, 200);

        assert.equal(
          result.data.alreadyJoined,
          true,
        );

        assert.equal(
          result.data.joinedAt,
          joined.data.joinedAt,
        );

        assert.deepEqual(
          result.data.activePolls,
          joined.data.activePolls,
        );
      },
    );

    // TEST 12

    await test(
      '12 - Exactly one membership exists in database',
      async () => {
        const count = queryDatabase(`
          SELECT COUNT(*)
          FROM session.session_participants
          WHERE session_id = '${SESSION_ID}'
            AND participant_id = '${participantId}';
        `);

        assert.equal(
          Number(count),
          1,
        );
      },
    );
  } finally {
    console.log(
      '\n========== TEST SUMMARY ==========',
    );

    console.log(`Passed: ${passed}`);
    console.log(`Failed: ${failed}`);
    console.log(`Total:  ${passed + failed}`);

    console.log('\nTest participant email:', email);
    console.log('Participant ID:', participantId);
    console.log('Session ID:', SESSION_ID);

    console.log(
      'Test records retained for database verification.',
    );

    if (failed > 0) {
      process.exitCode = 1;
    }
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