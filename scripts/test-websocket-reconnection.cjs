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

  const email =
    `ws-reconnect-${id}@example.com`;

  const password = `WsTest@${id}`;

  await expectHttp(
    `${AUTH}/register`,
    'POST',
    undefined,
    {
      name: 'Reconnection Test Participant',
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

async function joinRoom(socket, sessionId) {
  const result = await emitRequest(
    socket,
    'session:join',
    { sessionId },
  );

  assert.equal(
    result.success,
    true,
    JSON.stringify(result),
  );
}

async function test(name, execute) {
  try {
    await execute();

    passed++;

    console.log(`PASS | ${name}`);

    return true;
  } catch (error) {
    failed++;

    console.error(`FAIL | ${name}`);

    console.error(
      `       ${error.message}`,
    );

    return false;
  }
}

async function main() {
  console.log(
    '\n=== WebSocket Reconnection Tests ===\n',
  );

  assert.ok(
    process.env.TEST_HOST_EMAIL,
    'TEST_HOST_EMAIL is required',
  );

  assert.ok(
    process.env.TEST_HOST_PASSWORD,
    'TEST_HOST_PASSWORD is required',
  );

  // Authenticate host and participant.

  const hostToken = await login(
    process.env.TEST_HOST_EMAIL,
    process.env.TEST_HOST_PASSWORD,
  );

  const participantToken =
    await createParticipant();

  // Create a fresh session.

  const session = await expectHttp(
    `${SESSION}/sessions`,
    'POST',
    hostToken,
    {
      title: `Reconnection Test ${randomUUID()}`,
      description: 'WebSocket state recovery test',
    },
    201,
  );

  const sessionId = session.id;

  assert.ok(sessionId);
  assert.ok(session.joinCode);

  // Create a draft poll.

  const poll = await expectHttp(
    `${SESSION}/sessions/${sessionId}/polls`,
    'POST',
    hostToken,
    {
      question: 'Which framework uses WebSockets?',
      type: 'SINGLE_CHOICE',
      isQuiz: false,

      options: [
        { text: 'Socket.IO' },
        { text: 'HTML' },
      ],
    },
    201,
  );

  const pollId = poll.id;

  assert.ok(pollId);

  // Start the session.

  await expectHttp(
    `${SESSION}/sessions/${sessionId}/start`,
    'POST',
    hostToken,
    undefined,
    200,
  );

  // Register participant membership.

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

  // Connect both users.

  const hostSocket = await connect(hostToken);

  let participantSocket =
    await connect(participantToken);

  await joinRoom(hostSocket, sessionId);

  await joinRoom(
    participantSocket,
    sessionId,
  );

  const oldSocketId = participantSocket.id;

  let offlineNotifications = 0;

  participantSocket.on(
    'poll:opened',
    (data) => {
      if (data.pollId === pollId) {
        offlineNotifications++;
      }
    },
  );

  // WS-27: Disconnect participant.

  await test(
    'WS-27 Participant disconnects',
    async () => {
      assert.equal(
        participantSocket.connected,
        true,
      );

      participantSocket.disconnect();

      assert.equal(
        participantSocket.connected,
        false,
      );
    },
  );

  // WS-28: Host opens poll while participant is offline.

  await test(
    'WS-28 Poll opened while participant offline',
    async () => {
      assert.equal(
        participantSocket.connected,
        false,
      );

      await Promise.all([
        waitForEvent(
          hostSocket,
          'poll:opened',
          (data) => data.pollId === pollId,
        ),

        expectHttp(
          `${SESSION}/polls/${pollId}/open`,
          'POST',
          hostToken,
          undefined,
          200,
        ),
      ]);

      assert.equal(
        offlineNotifications,
        0,
      );
    },
  );

  // WS-29: Establish a new connection.

  const reconnected = await test(
    'WS-29 Participant reconnects with valid JWT',
    async () => {
      participantSocket =
        await connect(participantToken);

      assert.equal(
        participantSocket.connected,
        true,
      );

      assert.notEqual(
        participantSocket.id,
        oldSocketId,
      );
    },
  );

  // WS-30: Restore room membership.

  const roomRestored = await test(
    'WS-30 Participant rejoins session room',
    async () => {
      assert.equal(
        reconnected,
        true,
        'Reconnection must succeed first',
      );

      await joinRoom(
        participantSocket,
        sessionId,
      );
    },
  );

  // WS-31: Recover current state using REST.

  await test(
    'WS-31 Latest session state recovered',
    async () => {
      assert.equal(
        roomRestored,
        true,
        'Room restoration must succeed first',
      );

      const state = await expectHttp(
        `${SESSION}/sessions/${sessionId}/state`,
        'GET',
        participantToken,
        undefined,
        200,
      );

      assert.ok(
        Array.isArray(state.activePolls),
        'Expected activePolls array in session state',
      );

      const recoveredPoll =
        state.activePolls.find(
          (item) => item.id === pollId,
        );

      assert.ok(
        recoveredPoll,
        'Opened poll missing from recovered state',
      );

      assert.equal(
        recoveredPoll.status,
        'OPEN',
      );

      console.log(
        '       Missed poll recovered through REST',
      );
    },
  );

  // WS-32: Verify live events resume.

  await test(
    'WS-32 Live notifications resume after reconnection',
    async () => {
      assert.equal(
        roomRestored,
        true,
        'Room restoration must succeed first',
      );

      const [notification] = await Promise.all([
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

      assert.equal(
        notification.pollId,
        pollId,
      );
    },
  );

  // End test session.

  await expectHttp(
    `${SESSION}/sessions/${sessionId}/end`,
    'POST',
    hostToken,
    undefined,
    200,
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
      'Reconnection test setup failed:',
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