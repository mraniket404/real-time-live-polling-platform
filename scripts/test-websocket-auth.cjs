const assert = require('node:assert/strict');

const { randomUUID } = require('node:crypto');

const { io } = require(
  '../services/response-service/node_modules/socket.io-client',
);

const AUTH_URL =
  'http://localhost:3001/api/v1/auth';

const SOCKET_URL =
  'http://localhost:3003';

const ALLOWED_ORIGIN =
  'http://localhost:5173';

let passed = 0;
let failed = 0;

const sockets = new Set();

async function request(path, body) {
  const response = await fetch(
    `${AUTH_URL}${path}`,
    {
      method: 'POST',

      headers: {
        'Content-Type': 'application/json',
      },

      body: JSON.stringify(body),

      signal: AbortSignal.timeout(15000),
    },
  );

  const data = await response.json();

  if (!response.ok) {
    throw new Error(
      `HTTP ${response.status}: ${JSON.stringify(data)}`,
    );
  }

  return data;
}

async function login(email, password) {
  const result = await request('/login', {
    email,
    password,
  });

  assert.ok(
    result.accessToken,
    'Access token missing',
  );

  return result.accessToken;
}

async function createParticipant() {
  const id = randomUUID();

  const email =
    `ws-participant-${id}@example.com`;

  const password =
    `WsTest@${id}`;

  await request('/register', {
    name: 'WebSocket Test Participant',
    email,
    password,
  });

  return login(email, password);
}

function connectSocket({
  token,
  origin = ALLOWED_ORIGIN,
  includeOrigin = true,
} = {}) {
  return new Promise((resolve, reject) => {
    const socket = io(SOCKET_URL, {
      transports: ['websocket'],

      auth:
        token === undefined
          ? {}
          : { token },

      extraHeaders:
        includeOrigin
          ? { Origin: origin }
          : {},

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
        new Error('Connection test timed out'),
      );
    }, 7000);

    function cleanup() {
      clearTimeout(timer);

      socket.off('connect', onConnect);

      socket.off(
        'connect_error',
        onError,
      );
    }

    function onConnect() {
      cleanup();

      resolve({
        connected: true,
        socket,
      });
    }

    function onError(error) {
      cleanup();

      socket.disconnect();

      resolve({
        connected: false,
        error: error.message,
        socket,
      });
    }

    socket.once('connect', onConnect);

    socket.once(
      'connect_error',
      onError,
    );

    socket.connect();
  });
}

async function expectConnected(options) {
  const result =
    await connectSocket(options);

  try {
    assert.equal(
      result.connected,
      true,
      result.error ??
        'Expected successful connection',
    );
  } finally {
    result.socket.disconnect();
  }
}

async function expectRejected(options) {
  const result =
    await connectSocket(options);

  try {
    assert.equal(
      result.connected,
      false,
      'Unauthorized connection was accepted',
    );
  } finally {
    result.socket.disconnect();
  }
}

function tamperToken(token) {
  const parts = token.split('.');

  assert.equal(parts.length, 3);

  const signature = parts[2];

  const replacement =
    signature[0] === 'A' ? 'B' : 'A';

  parts[2] =
    replacement + signature.slice(1);

  return parts.join('.');
}

async function test(name, execute) {
  try {
    await execute();

    passed++;

    console.log(`PASS | ${name}`);
  } catch (error) {
    failed++;

    console.error(
      `FAIL | ${name}`,
    );

    console.error(
      `       ${error.message}`,
    );
  }
}

async function main() {
  console.log(
    '\n=== WebSocket Authentication Tests ===\n',
  );

  const hostEmail =
    process.env.TEST_HOST_EMAIL;

  const hostPassword =
    process.env.TEST_HOST_PASSWORD;

  if (!hostEmail || !hostPassword) {
    throw new Error(
      'TEST_HOST_EMAIL and TEST_HOST_PASSWORD are required',
    );
  }

  const hostToken = await login(
    hostEmail,
    hostPassword,
  );

  const participantToken =
    await createParticipant();

  await test(
    'WS-01 Valid Host JWT',
    async () => {
      await expectConnected({
        token: hostToken,
      });
    },
  );

  await test(
    'WS-02 Valid Participant JWT',
    async () => {
      await expectConnected({
        token: participantToken,
      });
    },
  );

  await test(
    'WS-03 Missing JWT',
    async () => {
      await expectRejected({});
    },
  );

  await test(
    'WS-04 Invalid JWT',
    async () => {
      await expectRejected({
        token: 'invalid-token',
      });
    },
  );

  await test(
    'WS-05 Tampered JWT signature',
    async () => {
      await expectRejected({
        token: tamperToken(hostToken),
      });
    },
  );

  await test(
    'WS-06 Unauthorized origin',
    async () => {
      await expectRejected({
        token: hostToken,
        origin: 'https://untrusted.example',
      });
    },
  );

  await test(
    'WS-07 Missing origin',
    async () => {
      await expectRejected({
        token: hostToken,
        includeOrigin: false,
      });
    },
  );

  console.log(
    '\n=== Test Summary ===',
  );

  console.log(`Passed: ${passed}`);

  console.log(`Failed: ${failed}`);

  console.log(
    `Total:  ${passed + failed}`,
  );

  process.exitCode =
    failed > 0 ? 1 : 0;
}

main()
  .catch((error) => {
    console.error(
      'Test setup failed:',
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