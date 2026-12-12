const assert = require('node:assert/strict');
const { randomUUID } = require('node:crypto');

const { io } = require(
  '../services/response-service/node_modules/socket.io-client',
);

const AUTH = 'http://localhost:3001/api/v1/auth';
const SESSION = 'http://localhost:3002/api/v1';
const SOCKET = 'http://localhost:3003';

const sockets = new Set();

let passed = 0;
let failed = 0;

const sleep = (ms) =>
  new Promise((resolve) => setTimeout(resolve, ms));

async function request(
  url,
  method = 'GET',
  token,
  body,
) {
  const response = await fetch(url, {
    method,

    headers: {
      'Content-Type': 'application/json',

      ...(token
        ? { Authorization: `Bearer ${token}` }
        : {}),
    },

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

async function expectHttp(
  url,
  method,
  token,
  body,
  expectedStatus,
) {
  const result = await request(
    url,
    method,
    token,
    body,
  );

  assert.equal(
    result.status,
    expectedStatus,
    JSON.stringify(result.data),
  );

  return result.data;
}

async function login(email, password) {
  const data = await expectHttp(
    `${AUTH}/login`,
    'POST',
    undefined,
    { email, password },
    200,
  );

  assert.ok(data.accessToken);

  return data.accessToken;
}

async function createParticipant() {
  const id = randomUUID();

  const email = `ws-user-${id}@example.com`;
  const password = `WsTest@${id}`;

  await expectHttp(
    `${AUTH}/register`,
    'POST',
    undefined,
    {
      name: 'WebSocket Test Participant',
      email,
      password,
    },
    201,
  );

  return login(email, password);
}

function connect(token) {
  return new Promise((resolve, reject) => {
    const socket = io(SOCKET, {
      transports: ['websocket'],

      auth: { token },

      extraHeaders: {
        Origin: 'http://localhost:5173',
      },

      reconnection: false,
      forceNew: true,
      autoConnect: false,
      timeout: 5000,
    });

    sockets.add(socket);

    const timer = setTimeout(() => {
      cleanup();
      socket.disconnect();

      reject(
        new Error('Socket connection timed out'),
      );
    }, 7000);

    function cleanup() {
      clearTimeout(timer);

      socket.off('connect', onConnect);
      socket.off('connect_error', onError);
    }

    function onConnect() {
      cleanup();
      resolve(socket);
    }

    function onError(error) {
      cleanup();
      socket.disconnect();
      reject(error);
    }

    socket.once('connect', onConnect);
    socket.once('connect_error', onError);

    socket.connect();
  });
}

function emitRequest(socket, event, payload) {
  return new Promise((resolve, reject) => {
    const timer = setTimeout(() => {
      cleanup();

      reject(
        new Error(`${event} acknowledgement timed out`),
      );
    }, 5000);

    function cleanup() {
      clearTimeout(timer);
      socket.off('exception', onException);
    }

    function onException(error) {
      cleanup();

      resolve({
        success: false,
        error,
      });
    }

    socket.once('exception', onException);

    socket.emit(event, payload, (response) => {
      cleanup();
      resolve(response);
    });
  });
}

function waitForEvent(
  socket,
  event,
  predicate,
  timeout = 15000,
) {
  return new Promise((resolve, reject) => {
    const timer = setTimeout(() => {
      socket.off(event, handler);

      reject(
        new Error(`Event not received: ${event}`),
      );
    }, timeout);

    function handler(payload) {
      if (!predicate(payload)) {
        return;
      }

      clearTimeout(timer);

      socket.off(event, handler);

      resolve(payload);
    }

    socket.on(event, handler);
  });
}

async function test(name, execute) {
  try {
    await execute();

    passed++;

    console.log(`PASS | ${name}`);
  } catch (error) {
    failed++;

    console.error(`FAIL | ${name}`);

    console.error(`       ${error.message}`);
  }
}

async function main() {
  console.log(
    '\n=== WebSocket Integration Tests ===\n',
  );

  const requiredVariables = [
    'TEST_HOST_EMAIL',
    'TEST_HOST_PASSWORD',
    'TEST_SECOND_HOST_EMAIL',
    'TEST_SECOND_HOST_PASSWORD',
  ];

  for (const variable of requiredVariables) {
    assert.ok(
      process.env[variable],
      `${variable} is required`,
    );
  }

  // Create authenticated test users

  const hostToken = await login(
    process.env.TEST_HOST_EMAIL,
    process.env.TEST_HOST_PASSWORD,
  );

  const secondHostToken = await login(
    process.env.TEST_SECOND_HOST_EMAIL,
    process.env.TEST_SECOND_HOST_PASSWORD,
  );

  const participantToken =
    await createParticipant();

  const outsiderToken =
    await createParticipant();

  // Create session

  const session = await expectHttp(
    `${SESSION}/sessions`,
    'POST',
    hostToken,
    {
      title: `WebSocket Integration ${randomUUID()}`,
      description: 'Automated realtime test',
    },
    201,
  );

  const sessionId = session.id;

  assert.ok(sessionId);
  assert.ok(session.joinCode);

  // Create quiz poll

  const poll = await expectHttp(
    `${SESSION}/sessions/${sessionId}/polls`,
    'POST',
    hostToken,
    {
      question: 'Which tool supports event streaming?',

      type: 'SINGLE_CHOICE',

      isQuiz: true,

      points: 10,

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
    201,
  );

  const pollId = poll.id;

  const correctOption = poll.options.find(
    (option) => option.isCorrect,
  );

  assert.ok(correctOption);

  // Start session

  await expectHttp(
    `${SESSION}/sessions/${sessionId}/start`,
    'POST',
    hostToken,
    undefined,
    200,
  );

  // Participant joins through REST API

  const joinResult = await request(
    `${SESSION}/sessions/join`,
    'POST',
    participantToken,
    {
      joinCode: session.joinCode,
    },
  );

  assert.ok(
    [200, 201].includes(joinResult.status),
    JSON.stringify(joinResult.data),
  );

  // Connect actual Socket.IO clients

  const hostSocket = await connect(hostToken);

  const secondHostSocket =
    await connect(secondHostToken);

  const participantSocket =
    await connect(participantToken);

  const outsiderSocket =
    await connect(outsiderToken);

  // Room authorization

  await test(
    'WS-08 Host joins own session',
    async () => {
      const result = await emitRequest(
        hostSocket,
        'session:join',
        { sessionId },
      );

      assert.equal(result.success, true);
    },
  );

  await test(
    'WS-09 Another host denied',
    async () => {
      const result = await emitRequest(
        secondHostSocket,
        'session:join',
        { sessionId },
      );

      assert.equal(result.success, false);
    },
  );

  await test(
    'WS-10 Joined participant allowed',
    async () => {
      const result = await emitRequest(
        participantSocket,
        'session:join',
        { sessionId },
      );

      assert.equal(result.success, true);
    },
  );

  await test(
    'WS-11 Unjoined participant denied',
    async () => {
      const result = await emitRequest(
        outsiderSocket,
        'session:join',
        { sessionId },
      );

      assert.equal(result.success, false);
    },
  );

  await test(
    'WS-12 Invalid UUID rejected',
    async () => {
      const result = await emitRequest(
        participantSocket,
        'session:join',
        { sessionId: 'invalid-id' },
      );

      assert.equal(result.success, false);
    },
  );

  await test(
    'WS-13 Extra payload fields rejected',
    async () => {
      const result = await emitRequest(
        outsiderSocket,
        'session:join',
        {
          sessionId,
          role: 'HOST',
        },
      );

      assert.equal(result.success, false);
    },
  );

  // Open poll and verify live notification

  await test(
    'WS-14 Poll opened notification',
    async () => {
      const notifications = Promise.all([
        waitForEvent(
          hostSocket,
          'poll:opened',
          (data) => data.pollId === pollId,
        ),

        waitForEvent(
          participantSocket,
          'poll:opened',
          (data) => data.pollId === pollId,
        ),
      ]);

      await Promise.all([
        notifications,

        expectHttp(
          `${SESSION}/polls/${pollId}/open`,
          'POST',
          hostToken,
          undefined,
          200,
        ),
      ]);
    },
  );

  // Register listeners before submitting answer

  let leakedPrivateNotifications = 0;

  function detectLeak(data) {
    if (data.pollId === pollId) {
      leakedPrivateNotifications++;
    }
  }

  hostSocket.on(
    'submission:processed',
    detectLeak,
  );

  outsiderSocket.on(
    'submission:processed',
    detectLeak,
  );

  secondHostSocket.on(
    'submission:processed',
    detectLeak,
  );

  const notificationResults =
    Promise.allSettled([
      waitForEvent(
        participantSocket,
        'submission:processed',
        (data) => data.pollId === pollId,
      ),

      waitForEvent(
        hostSocket,
        'results:updated',
        (data) => data.pollId === pollId,
      ),

      waitForEvent(
        hostSocket,
        'leaderboard:updated',
        (data) => data.sessionId === sessionId,
      ),
    ]);

  const submission = await expectHttp(
    `${SESSION}/polls/${pollId}/responses`,
    'POST',
    participantToken,
    {
      optionIds: [correctOption.id],
    },
    202,
  );

  const [
    processedResult,
    resultsUpdate,
    leaderboardUpdate,
  ] = await notificationResults;

  await test(
    'WS-15 Private submission notification',
    async () => {
      assert.equal(
        processedResult.status,
        'fulfilled',
      );

      assert.ok(
        processedResult.value.responseId,
      );

      assert.equal(
        processedResult.value.eventId,
        submission.eventId,
      );
    },
  );

  await test(
    'WS-16 Results updated notification',
    async () => {
      assert.equal(
        resultsUpdate.status,
        'fulfilled',
      );

      assert.equal(
        resultsUpdate.value.pollId,
        pollId,
      );
    },
  );

  await test(
    'WS-17 Leaderboard updated notification',
    async () => {
      assert.equal(
        leaderboardUpdate.status,
        'fulfilled',
      );

      assert.equal(
        leaderboardUpdate.value.sessionId,
        sessionId,
      );
    },
  );

  await test(
    'WS-18 Private notification isolation',
    async () => {
      assert.equal(
        processedResult.status,
        'fulfilled',
        'Positive delivery must succeed first',
      );

      await sleep(1000);

      assert.equal(
        leakedPrivateNotifications,
        0,
      );
    },
  );

  // Close poll

  await test(
    'WS-19 Poll closed notification',
    async () => {
      await Promise.all([
        waitForEvent(
          participantSocket,
          'poll:closed',
          (data) => data.pollId === pollId,
        ),

        expectHttp(
          `${SESSION}/polls/${pollId}/close`,
          'POST',
          hostToken,
          undefined,
          200,
        ),
      ]);
    },
  );

  // Participant leaves room

  await test(
    'WS-20 Participant leaves room',
    async () => {
      const result = await emitRequest(
        participantSocket,
        'session:leave',
        { sessionId },
      );

      assert.equal(result.success, true);
    },
  );

  let unexpectedSessionEnded = 0;

  participantSocket.on(
    'session:ended',
    (data) => {
      if (data.sessionId === sessionId) {
        unexpectedSessionEnded++;
      }
    },
  );

  // End session

  let hostReceivedSessionEnded = false;

  await test(
    'WS-21 Session ended notification',
    async () => {
      await Promise.all([
        waitForEvent(
          hostSocket,
          'session:ended',
          (data) => data.sessionId === sessionId,
        ),

        expectHttp(
          `${SESSION}/sessions/${sessionId}/end`,
          'POST',
          hostToken,
          undefined,
          200,
        ),
      ]);

      hostReceivedSessionEnded = true;
    },
  );

  await test(
    'WS-22 No notification after room leave',
    async () => {
      assert.equal(
        hostReceivedSessionEnded,
        true,
        'Positive delivery must succeed first',
      );

      await sleep(1000);

      assert.equal(
        unexpectedSessionEnded,
        0,
      );
    },
  );

  console.log('\n=== Test Summary ===');

  console.log(`Passed: ${passed}`);
  console.log(`Failed: ${failed}`);
  console.log(`Total:  ${passed + failed}`);

  console.log(`Session ID: ${sessionId}`);
  console.log(`Poll ID: ${pollId}`);

  process.exitCode =
    failed > 0 ? 1 : 0;
}

main()
  .catch((error) => {
    console.error(
      'Integration test setup failed:',
      error.message,
    );

    process.exitCode = 1;
  })
  .finally(() => {
    for (const socket of sockets) {
      socket.disconnect();
    }

    sockets.clear();
  });