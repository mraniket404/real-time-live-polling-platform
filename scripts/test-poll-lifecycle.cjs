
const assert = require('node:assert/strict');
const path = require('node:path');
const { randomUUID } = require('node:crypto');
const { execFileSync } = require('node:child_process');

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
let joinCode;

let mainPoll;
let concurrentPoll;
let autoClosePoll;
let draftPoll;
let racePoll;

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

async function createPoll(question) {
  const response = await request(
    `${SESSION_URL}/sessions/${sessionId}/polls`,
    'POST',
    host,
    {
      question,
      type: 'SINGLE_CHOICE',
      isQuiz: true,
      points: 10,
      options: [
        {
          text: 'JavaScript',
          isCorrect: true,
        },
        {
          text: 'HTML',
          isCorrect: false,
        },
        {
          text: 'CSS',
          isCorrect: false,
        },
      ],
    },
  );

  expectStatus(response, 201);

  return response.data;
}

function openPoll(pollId, token = host) {
  return request(
    `${SESSION_URL}/polls/${pollId}/open`,
    'POST',
    token,
  );
}

function closePoll(pollId, token = host) {
  return request(
    `${SESSION_URL}/polls/${pollId}/close`,
    'POST',
    token,
  );
}

function getPoll(pollId) {
  return request(
    `${SESSION_URL}/polls/${pollId}`,
    'GET',
    host,
  );
}

function updatePoll(pollId) {
  return request(
    `${SESSION_URL}/polls/${pollId}`,
    'PATCH',
    host,
    {
      question: 'Modified question',
    },
  );
}

function deletePoll(pollId) {
  return request(
    `${SESSION_URL}/polls/${pollId}`,
    'DELETE',
    host,
  );
}

function getParticipantState() {
  return request(
    `${SESSION_URL}/sessions/${sessionId}/state`,
    'GET',
    participant,
  );
}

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
    '\n=== POLL LIFECYCLE TESTS ===\n',
  );

  host = await login('host1@example.com');

  secondHost = await login(
    'host2@example.com',
  );

  participant = await login(
    'participant1@example.com',
  );

  const session = await request(
    `${SESSION_URL}/sessions`,
    'POST',
    host,
    {
      title:
        `POLL-LIFECYCLE-${randomUUID().slice(0, 8)}`,
    },
  );

  expectStatus(session, 201);

  sessionId = session.data.id;
  joinCode = session.data.joinCode;

  mainPoll = await createPoll(
    'Which is a programming language?',
  );

  concurrentPoll = await createPoll(
    'Which language supports functions?',
  );

  autoClosePoll = await createPoll(
    'Which language runs in browsers?',
  );

  draftPoll = await createPoll(
    'Which language is dynamically typed?',
  );

  racePoll = await createPoll(
    'Which language supports closures?',
  );

  console.log(`Session ID: ${sessionId}`);
  console.log(`Main Poll: ${mainPoll.id}\n`);

  // ==========================================
  // LIFECYCLE TESTS
  // ==========================================

  await test(
    'PL-01: Cannot open poll in DRAFT session',
    async () => {
      expectStatus(
        await openPoll(mainPoll.id),
        409,
      );
    },
  );

  await test(
    'PL-02: Cannot close DRAFT poll',
    async () => {
      expectStatus(
        await closePoll(mainPoll.id),
        409,
      );
    },
  );

  await test(
    'PL-03: Start session',
    async () => {
      const response = await request(
        `${SESSION_URL}/sessions/${sessionId}/start`,
        'POST',
        host,
      );

      expectStatus(response, 200);

      assert.equal(
        response.data.status,
        'LIVE',
      );
    },
  );

  await test(
    'PL-04: Open DRAFT poll',
    async () => {
      const response =
        await openPoll(mainPoll.id);

      expectStatus(response, 200);

      assert.equal(
        response.data.status,
        'OPEN',
      );

      assert.ok(response.data.openedAt);

      assert.ok(
        Number.isFinite(
          Date.parse(response.data.openedAt),
        ),
      );

      assert.equal(
        response.data.closedAt,
        null,
      );
    },
  );

  await test(
    'PL-05: Cannot open already OPEN poll',
    async () => {
      expectStatus(
        await openPoll(mainPoll.id),
        409,
      );
    },
  );

  // ==========================================
  // AUTHORIZATION TESTS
  // ==========================================

  await test(
    'PL-06: Missing JWT cannot open poll',
    async () => {
      expectStatus(
        await openPoll(draftPoll.id, null),
        401,
      );
    },
  );

  await test(
    'PL-07: Missing JWT cannot close poll',
    async () => {
      expectStatus(
        await closePoll(mainPoll.id, null),
        401,
      );
    },
  );

  await test(
    'PL-08: Participant cannot open poll',
    async () => {
      expectStatus(
        await openPoll(
          draftPoll.id,
          participant,
        ),
        403,
      );
    },
  );

  await test(
    'PL-09: Participant cannot close poll',
    async () => {
      expectStatus(
        await closePoll(
          mainPoll.id,
          participant,
        ),
        403,
      );
    },
  );

  await test(
    'PL-10: Another host cannot open poll',
    async () => {
      expectStatus(
        await openPoll(
          draftPoll.id,
          secondHost,
        ),
        404,
      );
    },
  );

  await test(
    'PL-11: Another host cannot close poll',
    async () => {
      expectStatus(
        await closePoll(
          mainPoll.id,
          secondHost,
        ),
        404,
      );
    },
  );

  // ==========================================
  // OPEN POLL PROTECTION
  // ==========================================

  await test(
    'PL-12: Cannot update OPEN poll',
    async () => {
      expectStatus(
        await updatePoll(mainPoll.id),
        409,
      );
    },
  );

  await test(
    'PL-13: Cannot delete OPEN poll',
    async () => {
      expectStatus(
        await deletePoll(mainPoll.id),
        409,
      );
    },
  );

  // ==========================================
  // PARTICIPANT VISIBILITY
  // ==========================================

  await test(
    'PL-14: Late participant sees OPEN poll',
    async () => {
      const response = await request(
        `${SESSION_URL}/sessions/join`,
        'POST',
        participant,
        { joinCode },
      );

      expectStatus(response, 200);

      assert.ok(
        response.data.activePolls.some(
          (poll) => poll.id === mainPoll.id,
        ),
      );
    },
  );

  await test(
    'PL-15: Correct answers are not exposed',
    async () => {
      const response =
        await getParticipantState();

      expectStatus(response, 200);

      const poll =
        response.data.activePolls.find(
          (item) => item.id === mainPoll.id,
        );

      assert.ok(poll);

      assert.equal(poll.options.length, 3);

      for (const option of poll.options) {
        assert.equal(
          Object.hasOwn(option, 'isCorrect'),
          false,
        );

        assert.deepEqual(
          Object.keys(option).sort(),
          ['id', 'position', 'text'],
        );
      }
    },
  );

  await test(
    'PL-16: DRAFT polls are not visible',
    async () => {
      const response =
        await getParticipantState();

      expectStatus(response, 200);

      assert.deepEqual(
        response.data.activePolls.map(
          (poll) => poll.id,
        ),
        [mainPoll.id],
      );
    },
  );

  // ==========================================
  // CLOSE POLL
  // ==========================================

  await test(
    'PL-17: Close OPEN poll',
    async () => {
      const before =
        await getPoll(mainPoll.id);

      expectStatus(before, 200);

      const response =
        await closePoll(mainPoll.id);

      expectStatus(response, 200);

      assert.equal(
        response.data.status,
        'CLOSED',
      );

      assert.ok(response.data.closedAt);

      assert.equal(
        response.data.openedAt,
        before.data.openedAt,
      );

      assert.ok(
        Date.parse(response.data.closedAt) >=
        Date.parse(response.data.openedAt),
      );
    },
  );

  await test(
    'PL-18: Cannot close CLOSED poll again',
    async () => {
      expectStatus(
        await closePoll(mainPoll.id),
        409,
      );
    },
  );

  await test(
    'PL-19: Cannot reopen CLOSED poll',
    async () => {
      expectStatus(
        await openPoll(mainPoll.id),
        409,
      );
    },
  );

  await test(
    'PL-20: Cannot update CLOSED poll',
    async () => {
      expectStatus(
        await updatePoll(mainPoll.id),
        409,
      );
    },
  );

  await test(
    'PL-21: Cannot delete CLOSED poll',
    async () => {
      expectStatus(
        await deletePoll(mainPoll.id),
        409,
      );
    },
  );

  await test(
    'PL-22: CLOSED poll disappears from participant state',
    async () => {
      const response =
        await getParticipantState();

      expectStatus(response, 200);

      assert.deepEqual(
        response.data.activePolls,
        [],
      );
    },
  );

  // ==========================================
  // CONCURRENCY TESTS
  // ==========================================

  await test(
    'PL-23: Five concurrent open requests',
    async () => {
      const responses = await Promise.all(
        Array.from({ length: 5 }, () =>
          openPoll(concurrentPoll.id),
        ),
      );

      const statuses = responses
        .map((response) => response.status)
        .sort((a, b) => a - b);

      console.log(
        '  Open statuses:',
        statuses,
      );

      assert.deepEqual(
        statuses,
        [200, 409, 409, 409, 409],
      );

      const poll =
        await getPoll(concurrentPoll.id);

      expectStatus(poll, 200);

      assert.equal(poll.data.status, 'OPEN');
    },
  );

  await test(
    'PL-24: Five concurrent close requests',
    async () => {
      const responses = await Promise.all(
        Array.from({ length: 5 }, () =>
          closePoll(concurrentPoll.id),
        ),
      );

      const statuses = responses
        .map((response) => response.status)
        .sort((a, b) => a - b);

      console.log(
        '  Close statuses:',
        statuses,
      );

      assert.deepEqual(
        statuses,
        [200, 409, 409, 409, 409],
      );

      const poll =
        await getPoll(concurrentPoll.id);

      expectStatus(poll, 200);

      assert.equal(
        poll.data.status,
        'CLOSED',
      );
    },
  );

  await test(
    'PL-25: Concurrent update and open',
    async () => {
      const [update, open] =
        await Promise.all([
          updatePoll(racePoll.id),
          openPoll(racePoll.id),
        ]);

      console.log(
        '  Update/Open statuses:',
        update.status,
        open.status,
      );

      expectStatus(open, 200);

      assert.ok(
        [200, 409].includes(update.status),
      );

      const poll = await getPoll(racePoll.id);

      expectStatus(poll, 200);

      assert.equal(
        poll.data.status,
        'OPEN',
      );

      assert.equal(
        poll.data.question,
        update.status === 200
          ? 'Modified question'
          : racePoll.question,
      );
    },
  );

  // ==========================================
  // SESSION END & AUTOMATIC CLOSURE
  // ==========================================

  await test(
    'PL-26: Open another poll',
    async () => {
      expectStatus(
        await openPoll(autoClosePoll.id),
        200,
      );

      const response =
        await getParticipantState();

      expectStatus(response, 200);

      assert.equal(
        response.data.activePolls.length,
        2,
      );
    },
  );

  await test(
    'PL-27: Concurrent session end and poll open',
    async () => {
      const [end, open] =
        await Promise.all([
          request(
            `${SESSION_URL}/sessions/${sessionId}/end`,
            'POST',
            host,
          ),
          openPoll(draftPoll.id),
        ]);

      console.log(
        '  End/Open statuses:',
        end.status,
        open.status,
      );

      expectStatus(end, 200);

      assert.equal(
        end.data.status,
        'ENDED',
      );

      assert.ok(
        [200, 409].includes(open.status),
      );

      const poll =
        await getPoll(draftPoll.id);

      expectStatus(poll, 200);

      assert.equal(
        poll.data.status,
        open.status === 200
          ? 'CLOSED'
          : 'DRAFT',
      );
    },
  );

  await test(
    'PL-28: Session end automatically closes OPEN polls',
    async () => {
      for (const fixture of [
        autoClosePoll,
        racePoll,
      ]) {
        const response =
          await getPoll(fixture.id);

        expectStatus(response, 200);

        assert.equal(
          response.data.status,
          'CLOSED',
        );

        assert.ok(response.data.closedAt);
      }
    },
  );

  await test(
    'PL-29: Ended session has no active polls for participant',
    async () => {
      const response =
        await getParticipantState();

      expectStatus(response, 200);

      assert.equal(
        response.data.session.status,
        'ENDED',
      );

      assert.deepEqual(
        response.data.activePolls,
        [],
      );
    },
  );

  // ==========================================
  // DATABASE INTEGRITY
  // ==========================================

  await test(
    'PL-30: No OPEN polls remain in ended session',
    async () => {
      const count = queryDatabase(`
        SELECT COUNT(*)
        FROM session.polls
        WHERE session_id = '${sessionId}'
          AND status = 'OPEN';
      `);

      assert.equal(Number(count), 0);
    },
  );

  await test(
    'PL-31: Poll timestamps are consistent',
    async () => {
      const count = queryDatabase(`
        SELECT COUNT(*)
        FROM session.polls
        WHERE session_id = '${sessionId}'
        AND (
          (
            status = 'DRAFT'
            AND (
              opened_at IS NOT NULL
              OR closed_at IS NOT NULL
            )
          )
          OR
          (
            status = 'CLOSED'
            AND (
              opened_at IS NULL
              OR closed_at IS NULL
              OR closed_at < opened_at
            )
          )
        );
      `);

      assert.equal(Number(count), 0);
    },
  );

  await test(
    'PL-32: All five polls and fifteen options remain intact',
    async () => {
      const pollCount = queryDatabase(`
        SELECT COUNT(*)
        FROM session.polls
        WHERE session_id = '${sessionId}';
      `);

      const optionCount = queryDatabase(`
        SELECT COUNT(*)
        FROM session.options AS o
        JOIN session.polls AS p
          ON p.id = o.poll_id
        WHERE p.session_id = '${sessionId}';
      `);

      assert.equal(Number(pollCount), 5);
      assert.equal(Number(optionCount), 15);
    },
  );

  console.log('\n=== TEST SUMMARY ===');

  console.log(`Passed: ${passed}`);
  console.log(`Failed: ${failed}`);
  console.log(`Total:  ${passed + failed}`);

  console.log('\nRetained test fixtures:');
  console.log(`Session: ${sessionId}`);

  if (failed > 0) {
    process.exitCode = 1;
  }
}

main().catch((error) => {
  console.error('\nTest execution failed:');
  console.error(error.message);

  process.exitCode = 1;
});
