const assert = require('node:assert/strict');

const fs = require('node:fs');

const path = require('node:path');

const { randomUUID, sign } = require('node:crypto');

const { io } = require(
  '../services/response-service/node_modules/socket.io-client',
);

const SOCKET_URL = 'http://localhost:3003';

const ORIGIN = 'http://localhost:5173';

const privateKey = fs.readFileSync(
  path.resolve(
    __dirname,
    '../services/auth-service/keys/private.pem',
  ),
  'utf8',
);

let passed = 0;
let failed = 0;

const sockets = new Set();

function createToken(expiresInSeconds) {
  const now = Math.floor(Date.now() / 1000);

  const header = {
    alg: 'RS256',
    typ: 'JWT',
  };

  const payload = {
    sub: randomUUID(),
    role: 'PARTICIPANT',
    iss: 'live-polling-auth',
    aud: 'live-polling-platform',
    iat: now,
    exp: now + expiresInSeconds,
  };

  const encodedHeader = Buffer.from(
    JSON.stringify(header),
  ).toString('base64url');

  const encodedPayload = Buffer.from(
    JSON.stringify(payload),
  ).toString('base64url');

  const data =
    `${encodedHeader}.${encodedPayload}`;

  const signature = sign(
    'RSA-SHA256',
    Buffer.from(data),
    privateKey,
  ).toString('base64url');

  return `${data}.${signature}`;
}

function connect(token) {
  return new Promise((resolve, reject) => {
    const socket = io(SOCKET_URL, {
      transports: ['websocket'],

      auth: { token },

      extraHeaders: {
        Origin: ORIGIN,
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
        new Error('Connection timed out'),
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
        socket,
        error: error.message,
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

function waitForEvent(
  socket,
  event,
  timeout = 12000,
) {
  return new Promise((resolve, reject) => {
    const timer = setTimeout(() => {
      socket.off(event, handler);

      reject(
        new Error(
          `Event not received: ${event}`,
        ),
      );
    }, timeout);

    function handler(payload) {
      clearTimeout(timer);

      socket.off(event, handler);

      resolve(payload);
    }

    socket.once(event, handler);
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

    console.error(
      `       ${error.message}`,
    );
  }
}

async function main() {
  console.log(
    '\n=== WebSocket JWT Expiration Tests ===\n',
  );

  // WS-23: Already expired JWT must be rejected.

  await test(
    'WS-23 Expired JWT rejected',
    async () => {
      const token = createToken(-60);

      const result = await connect(token);

      assert.equal(
        result.connected,
        false,
      );
    },
  );

  // WS-24: Valid short-lived JWT can connect.

  await test(
    'WS-24 Short-lived JWT accepted',
    async () => {
      const token = createToken(10);

      const result = await connect(token);

      try {
        assert.equal(
          result.connected,
          true,
        );
      } finally {
        result.socket.disconnect();
      }
    },
  );

  // WS-25: Expiration event and disconnection.

  await test(
    'WS-25 Automatic expiration and disconnect',
    async () => {
      const token = createToken(6);

      const result = await connect(token);

      assert.equal(
        result.connected,
        true,
      );

      const socket = result.socket;

      const [expiryResult, disconnectResult] =
        await Promise.allSettled([
          waitForEvent(
            socket,
            'auth:expired',
          ),

          waitForEvent(
            socket,
            'disconnect',
          ),
        ]);

      assert.equal(
        expiryResult.status,
        'fulfilled',
        'Expiration notification missing',
      );

      assert.equal(
        disconnectResult.status,
        'fulfilled',
        'Automatic disconnection missing',
      );

      assert.equal(
        disconnectResult.value,
        'io server disconnect',
      );

      assert.equal(
        socket.connected,
        false,
      );
    },
  );

  // WS-26: Expired JWT cannot reconnect.

  await test(
    'WS-26 Expired JWT reconnection rejected',
    async () => {
      const token = createToken(5);

      const result = await connect(token);

      assert.equal(
        result.connected,
        true,
      );

      await waitForEvent(
        result.socket,
        'disconnect',
      );

      const reconnect = await connect(token);

      assert.equal(
        reconnect.connected,
        false,
      );
    },
  );

  console.log('\n=== Test Summary ===');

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