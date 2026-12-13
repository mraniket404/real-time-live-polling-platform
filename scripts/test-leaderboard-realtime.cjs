const assert = require('node:assert/strict');
const { randomUUID } = require('node:crypto');

const { io } = require(
  '../services/response-service/node_modules/socket.io-client',
);

const AUTH_URL = 'http://localhost:3001/api/v1';
const SESSION_URL = 'http://localhost:3002/api/v1';
const RESPONSE_URL = 'http://localhost:3003/api/v1';
const SOCKET_URL = 'http://localhost:3003';

const HOST_EMAIL = process.env.TEST_HOST_EMAIL;
const HOST_PASSWORD = process.env.TEST_HOST_PASSWORD;

const TOTAL_TESTS = 10;

const sockets = [];

let passed = 0;
let failed = 0;
let setupFailed = false;

const sleep = (ms) =>
  new Promise((resolve) => setTimeout(resolve, ms));

// ======================================================
// HTTP REQUEST
// ======================================================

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

  console.log(
    `[HTTP] ${method} ${url} -> ${response.status}`,
  );

  return {
    status: response.status,
    body: text ? JSON.parse(text) : null,
  };
}

function expectStatus(result, expected) {
  assert.equal(
    result.status,
    expected,
    `Expected HTTP ${expected}, received ${
      result.status
    }: ${result.body?.message ?? ''}`,
  );

  return result.body;
}

function expectSuccess(result) {
  assert.ok(
    [200, 201, 204].includes(result.status),
    `Unexpected HTTP ${result.status}`,
  );

  return result.body;
}

// ======================================================
// TEST RUNNER
// ======================================================

async function test(name, callback) {
  console.log(`\n[TEST] ${name}`);

  try {
    await callback();

    passed++;

    console.log(`PASS: ${name}`);
  } catch (error) {
    failed++;

    console.error(`FAIL: ${name}`);
    console.error(error.message);
  }
}

// ======================================================
// AUTHENTICATION
// ======================================================

async function login(email, password) {
  const body = expectStatus(
    await request(
      `${AUTH_URL}/auth/login`,
      'POST',
      undefined,
      { email, password },
    ),
    200,
  );

  assert.ok(body.accessToken);

  return {
    token: body.accessToken,
    user: body.user,
  };
}

async function createParticipant(label) {
  const email =
    `leaderboard-ws-${randomUUID()}@example.com`;

  const password =
    `Test!${randomUUID()}Aa1`;

  expectStatus(
    await request(
      `${AUTH_URL}/auth/register`,
      'POST',
      undefined,
      {
        name: `Leaderboard WS ${label}`,
        email,
        password,
      },
    ),
    201,
  );

  return login(email, password);
}

// ======================================================
// SOCKET CONNECTION
// ======================================================

async function connectSocket(token) {
  const socket = io(SOCKET_URL, {
    transports: ['websocket'],

    auth: {
      token,
    },

    extraHeaders: {
      Origin: 'http://localhost:5173',
    },

    autoConnect: false,
    reconnection: false,
    timeout: 10000,
  });

  sockets.push(socket);

  await new Promise((resolve, reject) => {
    const timer = setTimeout(() => {
      cleanup();
      reject(new Error('Socket connection timeout'));
    }, 10000);

    function cleanup() {
      clearTimeout(timer);
      socket.off('connect', onConnect);
      socket.off('connect_error', onError);
    }

    function onConnect() {
      cleanup();
      resolve();
    }

    function onError(error) {
      cleanup();
      reject(error);
    }

    socket.once('connect', onConnect);
    socket.once('connect_error', onError);

    socket.connect();
  });

  console.log(`[SOCKET] Connected: ${socket.id}`);

  return socket;
}

// ======================================================
// JOIN SESSION ROOM
// ======================================================

async function joinRoom(socket, sessionId) {
  return new Promise((resolve, reject) => {
    socket.timeout(5000).emit(
      'session:join',
      { sessionId },
      (error, acknowledgement) => {
        if (error) {
          reject(error);
          return;
        }

        resolve(acknowledgement);
      },
    );
  });
}

// ======================================================
// EVENT CAPTURE
// ======================================================

function captureEvents(socket, eventName) {
  const events = [];

  socket.on(eventName, (payload) => {
    events.push(payload);

    console.log(
      `[EVENT] ${eventName}`,
      JSON.stringify(payload),
    );
  });

  return events;
}

async function waitForEvent(
  events,
  predicate,
  timeoutMs = 15000,
) {
  const start = Date.now();

  while (Date.now() - start < timeoutMs) {
    const event = events.find(predicate);

    if (event) {
      return event;
    }

    await sleep(100);
  }

  throw new Error('Expected WebSocket event not received');
}

// ======================================================
// SUBMISSION STATUS
// ======================================================

async function waitForProcessed(
  token,
  submissionId,
) {
  const start = Date.now();

  while (Date.now() - start < 30000) {
    const body = expectStatus(
      await request(
        `${SESSION_URL}/submissions/${submissionId}/status`,
        'GET',
        token,
      ),
      200,
    );

    if (body.status === 'PROCESSED') {
      return body;
    }

    if (body.status === 'FAILED') {
      throw new Error('Response processing failed');
    }

    await sleep(500);
  }

  throw new Error('Response processing timeout');
}

// ======================================================
// LEADERBOARD API
// ======================================================

async function getLeaderboard(
  sessionId,
  token,
) {
  return expectStatus(
    await request(
      `${RESPONSE_URL}/sessions/${sessionId}/leaderboard`,
      'GET',
      token,
    ),
    200,
  );
}

function findParticipant(
  leaderboard,
  participantId,
) {
  const entry = leaderboard.data.find(
    (item) =>
      item.participantId === participantId,
  );

  assert.ok(entry, 'Participant entry missing');

  return entry;
}

// ======================================================
// MAIN
// ======================================================

async function main() {
  console.log(
    '\n=== REAL-TIME LEADERBOARD TESTS ===',
  );

  assert.ok(HOST_EMAIL, 'Host email missing');
  assert.ok(HOST_PASSWORD, 'Host password missing');

  // ----------------------------------------------------
  // PHASE 1: HEALTH CHECKS
  // ----------------------------------------------------

  for (const port of [3001, 3002, 3003]) {
    const body = expectStatus(
      await request(
        `http://localhost:${port}/health/ready`,
      ),
      200,
    );

    assert.equal(body.status, 'ok');
  }

  // ----------------------------------------------------
  // PHASE 2: CREATE TEST FIXTURES
  // ----------------------------------------------------

  const host = await login(
    HOST_EMAIL,
    HOST_PASSWORD,
  );

  assert.equal(host.user.role, 'HOST');

  const participant =
    await createParticipant('Member');

  const outsider =
    await createParticipant('Outsider');

  const session = expectStatus(
    await request(
      `${SESSION_URL}/sessions`,
      'POST',
      host.token,
      {
        title: `Leaderboard WS ${randomUUID()}`,
        description:
          'Real-time leaderboard integration test',
      },
    ),
    201,
  );

  const poll = expectStatus(
    await request(
      `${SESSION_URL}/sessions/${session.id}/polls`,
      'POST',
      host.token,
      {
        question: 'Which system processes events?',
        type: 'SINGLE_CHOICE',
        isQuiz: true,
        points: 20,
        options: [
          {
            text: 'Apache Kafka',
            isCorrect: true,
          },
          {
            text: 'HTML',
            isCorrect: false,
          },
        ],
      },
    ),
    201,
  );

  const correctOption = poll.options.find(
    (option) => option.isCorrect === true,
  );

  assert.ok(correctOption);

  expectSuccess(
    await request(
      `${SESSION_URL}/sessions/${session.id}/start`,
      'POST',
      host.token,
    ),
  );

  expectSuccess(
    await request(
      `${SESSION_URL}/sessions/join`,
      'POST',
      participant.token,
      {
        joinCode: session.joinCode,
      },
    ),
  );

  expectSuccess(
    await request(
      `${SESSION_URL}/polls/${poll.id}/open`,
      'POST',
      host.token,
    ),
  );

  // ----------------------------------------------------
  // PHASE 3: CONNECT SOCKET CLIENTS
  // ----------------------------------------------------

  const hostSocket = await connectSocket(
    host.token,
  );

  const participantSocket = await connectSocket(
    participant.token,
  );

  const outsiderSocket = await connectSocket(
    outsider.token,
  );

  const hostJoin = await joinRoom(
    hostSocket,
    session.id,
  );

  const participantJoin = await joinRoom(
    participantSocket,
    session.id,
  );

  console.log('Host room acknowledgement:', hostJoin);
  console.log(
    'Participant room acknowledgement:',
    participantJoin,
  );

  const hostEvents = captureEvents(
    hostSocket,
    'leaderboard:updated',
  );

  const participantEvents = captureEvents(
    participantSocket,
    'leaderboard:updated',
  );

  const outsiderEvents = captureEvents(
    outsiderSocket,
    'leaderboard:updated',
  );

  const participantCloseEvents = captureEvents(
    participantSocket,
    'poll:closed',
  );

  const processedEvents = captureEvents(
    participantSocket,
    'submission:processed',
  );

  // ----------------------------------------------------
  // PHASE 4: INITIAL LEADERBOARD
  // ----------------------------------------------------

  await test(
    'LW01: Initial host leaderboard contains zero score',
    async () => {
      const leaderboard = await getLeaderboard(
        session.id,
        host.token,
      );

      const entry = findParticipant(
        leaderboard,
        participant.user.id,
      );

      assert.equal(entry.totalScore, 0);
      assert.equal(leaderboard.maximumScore, 20);
    },
  );

  // ----------------------------------------------------
  // PHASE 5: SUBMIT QUIZ ANSWER
  // ----------------------------------------------------

  const submission = expectStatus(
    await request(
      `${SESSION_URL}/polls/${poll.id}/responses`,
      'POST',
      participant.token,
      {
        optionIds: [correctOption.id],
      },
    ),
    202,
  );

  assert.ok(submission.submissionId);

  await waitForProcessed(
    participant.token,
    submission.submissionId,
  );

  const matchesSession = (event) =>
    event?.sessionId === session.id;

  // ----------------------------------------------------
  // PHASE 6: VERIFY REAL-TIME EVENTS
  // ----------------------------------------------------

  await test(
    'LW02: Host receives leaderboard update',
    async () => {
      await waitForEvent(
        hostEvents,
        matchesSession,
      );
    },
  );

  await test(
    'LW03: Participant receives leaderboard update',
    async () => {
      await waitForEvent(
        participantEvents,
        matchesSession,
      );
    },
  );

  await test(
    'LW04: Participant receives processed notification',
    async () => {
      await waitForEvent(
        processedEvents,
        (event) =>
          event?.sessionId === session.id &&
          event?.pollId === poll.id,
      );
    },
  );

  await test(
    'LW05: Event payload does not expose quiz scores',
    async () => {
      const event = await waitForEvent(
        participantEvents,
        matchesSession,
      );

      const allowedFields = new Set([
        'eventId',
        'sessionId',
        'updatedAt',
      ]);

      for (const field of Object.keys(event)) {
        assert.ok(
          allowedFields.has(field),
          `Unexpected event field: ${field}`,
        );
      }

      assert.equal(event.sessionId, session.id);
      assert.ok(event.eventId);
      assert.ok(event.updatedAt);
    },
  );

  await test(
    'LW06: Unsubscribed outsider receives no session update',
    async () => {
      await sleep(1500);

      assert.equal(
        outsiderEvents.filter(matchesSession).length,
        0,
      );
    },
  );

  // ----------------------------------------------------
  // PHASE 7: VERIFY UPDATED REST RESULTS
  // ----------------------------------------------------

  await test(
    'LW07: Host can retrieve updated quiz score',
    async () => {
      const leaderboard = await getLeaderboard(
        session.id,
        host.token,
      );

      const entry = findParticipant(
        leaderboard,
        participant.user.id,
      );

      assert.equal(entry.totalScore, 20);
      assert.equal(entry.rank, 1);
      assert.equal(entry.correctAnswers, 1);
    },
  );

  await test(
    'LW08: Participant cannot see open quiz score',
    async () => {
      const leaderboard = await getLeaderboard(
        session.id,
        participant.token,
      );

      const entry = findParticipant(
        leaderboard,
        participant.user.id,
      );

      assert.equal(entry.totalScore, 0);
      assert.equal(leaderboard.totalQuizPolls, 0);
      assert.equal(leaderboard.maximumScore, 0);
    },
  );

  // ----------------------------------------------------
  // PHASE 8: CLOSE QUIZ
  // ----------------------------------------------------

  expectSuccess(
    await request(
      `${SESSION_URL}/polls/${poll.id}/close`,
      'POST',
      host.token,
    ),
  );

  await test(
    'LW09: Participant receives poll closed event',
    async () => {
      await waitForEvent(
        participantCloseEvents,
        (event) =>
          event?.sessionId === session.id &&
          event?.pollId === poll.id,
      );
    },
  );

  await test(
    'LW10: Closed quiz score becomes visible',
    async () => {
      const leaderboard = await getLeaderboard(
        session.id,
        participant.token,
      );

      const entry = findParticipant(
        leaderboard,
        participant.user.id,
      );

      assert.equal(entry.totalScore, 20);
      assert.equal(entry.rank, 1);
      assert.equal(entry.correctAnswers, 1);
      assert.equal(leaderboard.totalQuizPolls, 1);
      assert.equal(leaderboard.maximumScore, 20);
    },
  );

  // ----------------------------------------------------
  // PHASE 9: END SESSION
  // ----------------------------------------------------

  expectSuccess(
    await request(
      `${SESSION_URL}/sessions/${session.id}/end`,
      'POST',
      host.token,
    ),
  );

  console.log('\nRetained test session:', session.id);
  console.log('Retained test poll:', poll.id);
}

// ======================================================
// EXECUTION
// ======================================================

const start = Date.now();

main()
  .catch((error) => {
    setupFailed = true;

    console.error('\nFATAL ERROR');
    console.error(error.message);
  })
  .finally(() => {
    for (const socket of sockets) {
      socket.removeAllListeners();
      socket.disconnect();
    }

    const executed = passed + failed;

    console.log('\n====================================');
    console.log('          FINAL RESULTS');
    console.log('====================================');

    console.log(`Passed       : ${passed}`);
    console.log(`Failed       : ${failed}`);
    console.log(`Executed     : ${executed}`);

    console.log(
      `Not Executed : ${TOTAL_TESTS - executed}`,
    );

    console.log(`Total Planned: ${TOTAL_TESTS}`);

    console.log(
      `Setup Error  : ${setupFailed ? 'YES' : 'NO'}`,
    );

    console.log(
      `Duration     : ${(
        (Date.now() - start) / 1000
      ).toFixed(2)}s`,
    );

    if (
      setupFailed ||
      failed > 0 ||
      passed !== TOTAL_TESTS
    ) {
      process.exitCode = 1;

      console.log('\nTESTING INCOMPLETE OR FAILED');
    } else {
      console.log('\nALL TESTS PASSED');
    }

    console.log('====================================');
  });