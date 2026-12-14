const fs = require('node:fs/promises');
const path = require('node:path');
const crypto = require('node:crypto');

const CONFIG = {
  authApi: 'http://localhost:3001/api/v1',
  sessionApi: 'http://localhost:3002/api/v1',

  participantCount: Number(
    process.env.LOAD_TEST_PARTICIPANTS || 250,
  ),

  hostEmail: process.env.LOAD_TEST_HOST_EMAIL,
  hostPassword: process.env.LOAD_TEST_HOST_PASSWORD,

  participantPassword:
    crypto.randomBytes(24).toString('base64url'),

  batchSize: 5,

  outputDirectory: path.resolve(
    __dirname,
    '../data',
  ),
};

const runId = Date.now().toString();

function sleep(ms) {
  return new Promise((resolve) =>
    setTimeout(resolve, ms),
  );
}

function validateConfig() {
  if (!CONFIG.hostEmail || !CONFIG.hostPassword) {
    throw new Error(
      'Host email and password are required.',
    );
  }

  if (
    !Number.isInteger(CONFIG.participantCount) ||
    CONFIG.participantCount < 1 ||
    CONFIG.participantCount > 1000
  ) {
    throw new Error(
      'Participant count must be between 1 and 1000.',
    );
  }
}

async function request(
  baseUrl,
  endpoint,
  method = 'GET',
  body,
  token,
) {
  const headers = {
    'Content-Type': 'application/json',
  };

  if (token) {
    headers.Authorization = `Bearer ${token}`;
  }

  for (let attempt = 1; attempt <= 3; attempt++) {
    const response = await fetch(
      `${baseUrl}${endpoint}`,
      {
        method,
        headers,
        body:
          body === undefined
            ? undefined
            : JSON.stringify(body),

        signal: AbortSignal.timeout(30000),
      },
    );

    const text = await response.text();

    let data;

    try {
      data = text ? JSON.parse(text) : null;
    } catch {
      data = text;
    }

    if (response.ok) {
      return data;
    }

    if (response.status === 429 && attempt < 3) {
      const retryAfter = Number(
        response.headers.get('retry-after'),
      );

      const delay =
        retryAfter > 0
          ? retryAfter * 1000
          : 61000;

      console.log(
        `Rate limited. Waiting ${delay} ms.`,
      );

      await sleep(delay);
      continue;
    }

    throw new Error(
      `${method} ${endpoint} failed: ` +
        `${response.status} ${JSON.stringify(data)}`,
    );
  }
}

async function login(email, password) {
  return request(
    CONFIG.authApi,
    '/auth/login',
    'POST',
    { email, password },
  );
}

async function authenticateHost() {
  console.log('\nAuthenticating host...');

  const auth = await login(
    CONFIG.hostEmail,
    CONFIG.hostPassword,
  );

  if (auth.user?.role !== 'HOST') {
    throw new Error(
      'Provided account must have HOST role.',
    );
  }

  if (!auth.accessToken) {
    throw new Error(
      'Host access token is missing.',
    );
  }

  console.log('Host authenticated.');

  return auth;
}

async function createTestSession(token) {
  console.log('\nCreating load test session...');

  const session = await request(
    CONFIG.sessionApi,
    '/sessions',
    'POST',
    {
      title: `Load Test Session ${runId}`,
      description:
        'Dedicated synthetic performance testing session.',
    },
    token,
  );

  if (!session.id || !session.joinCode) {
    throw new Error(
      'Session ID or join code is missing.',
    );
  }

  console.log(`Session ID: ${session.id}`);
  console.log(`Join code: ${session.joinCode}`);

  return session;
}

async function createTestPoll(sessionId, token) {
  console.log('\nCreating test poll...');

  const poll = await request(
    CONFIG.sessionApi,
    `/sessions/${sessionId}/polls`,
    'POST',
    {
      question: 'Which protocol is used by REST APIs?',
      type: 'SINGLE_CHOICE',
      isQuiz: true,
      points: 10,
      options: [
        {
          text: 'HTTP',
          isCorrect: true,
        },
        {
          text: 'SMTP',
          isCorrect: false,
        },
        {
          text: 'FTP',
          isCorrect: false,
        },
        {
          text: 'SSH',
          isCorrect: false,
        },
      ],
    },
    token,
  );

  if (!poll.id || !poll.options?.length) {
    throw new Error(
      'Poll ID or options are missing.',
    );
  }

  console.log(`Poll ID: ${poll.id}`);

  return poll;
}

async function startSession(sessionId, token) {
  await request(
    CONFIG.sessionApi,
    `/sessions/${sessionId}/start`,
    'POST',
    undefined,
    token,
  );

  console.log('Session started.');
}

async function openPoll(pollId, token) {
  await request(
    CONFIG.sessionApi,
    `/polls/${pollId}/open`,
    'POST',
    undefined,
    token,
  );

  console.log('Poll opened.');
}

async function prepareParticipant(
  index,
  session,
) {
  const email =
    `loadtest.${runId}.${index}@example.com`;

  await request(
    CONFIG.authApi,
    '/auth/register',
    'POST',
    {
      name: `Load Test Participant ${index}`,
      email,
      password: CONFIG.participantPassword,
    },
  );

  const auth = await login(
    email,
    CONFIG.participantPassword,
  );

  if (!auth.accessToken || !auth.user?.id) {
    throw new Error(
      `Authentication failed for participant ${index}.`,
    );
  }

  await request(
    CONFIG.sessionApi,
    '/sessions/join',
    'POST',
    {
      joinCode: session.joinCode,
    },
    auth.accessToken,
  );

  return {
    index,
    participantId: auth.user.id,
    email,
    accessToken: auth.accessToken,
  };
}

async function prepareParticipants(session) {
  const participants = [];

  console.log(
    `\nPreparing ${CONFIG.participantCount} participants...`,
  );

  for (
    let start = 1;
    start <= CONFIG.participantCount;
    start += CONFIG.batchSize
  ) {
    const end = Math.min(
      start + CONFIG.batchSize - 1,
      CONFIG.participantCount,
    );

    const batch = [];

    for (let index = start; index <= end; index++) {
      batch.push(
        prepareParticipant(index, session),
      );
    }

    const completed = await Promise.all(batch);

    participants.push(...completed);

    console.log(
      `Prepared ${participants.length}` +
        `/${CONFIG.participantCount} participants.`,
    );
  }

  return participants;
}

async function saveTestData(
  host,
  session,
  poll,
  participants,
) {
  await fs.mkdir(CONFIG.outputDirectory, {
    recursive: true,
  });

  const correctOption = poll.options.find(
    (option) => option.isCorrect,
  );

  const testSession = {
    runId,
    createdAt: new Date().toISOString(),

    sessionId: session.id,
    joinCode: session.joinCode,

    pollId: poll.id,
    pollType: poll.type,

    hostId: host.user.id,
    hostAccessToken: host.accessToken,

    participantCount: participants.length,

    optionIds: poll.options.map(
      (option) => option.id,
    ),

    correctOptionId:
      correctOption?.id ?? null,
  };

  await fs.writeFile(
    path.join(
      CONFIG.outputDirectory,
      'participants.json',
    ),
    JSON.stringify(participants, null, 2),
    { mode: 0o600 },
  );

  await fs.writeFile(
    path.join(
      CONFIG.outputDirectory,
      'test-session.json',
    ),
    JSON.stringify(testSession, null, 2),
    { mode: 0o600 },
  );

  console.log('\nTest data saved successfully.');
}

async function main() {
  validateConfig();

  console.log('================================');
  console.log('LivePoll Load Test Preparation');
  console.log('================================');

  const startedAt = Date.now();

  const host = await authenticateHost();

  const session = await createTestSession(
    host.accessToken,
  );

  const poll = await createTestPoll(
    session.id,
    host.accessToken,
  );

  await startSession(
    session.id,
    host.accessToken,
  );

  await openPoll(
    poll.id,
    host.accessToken,
  );

  const participants =
    await prepareParticipants(session);

  await saveTestData(
    host,
    session,
    poll,
    participants,
  );

  console.log('\n================================');
  console.log('Preparation completed');
  console.log('================================');

  console.log(`Session: ${session.id}`);
  console.log(`Poll: ${poll.id}`);
  console.log(
    `Participants: ${participants.length}`,
  );

  console.log(
    `Duration: ${(
      (Date.now() - startedAt) / 1000
    ).toFixed(2)} seconds`,
  );

  console.log(
    '\nReady for concurrent submission testing.',
  );
}

main().catch((error) => {
  console.error(
    '\nPreparation failed:',
    error.message,
  );

  process.exitCode = 1;
});