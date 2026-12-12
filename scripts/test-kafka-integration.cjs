
const assert = require('node:assert/strict');
const { randomUUID } = require('node:crypto');
const readline = require('node:readline/promises');

const AUTH = 'http://localhost:3001/api/v1';
const SESSION = 'http://localhost:3002/api/v1';

let passed = 0;
let failed = 0;

const state = {};

async function request(
  base,
  path,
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

  const response = await fetch(`${base}${path}`, {
    method,
    headers,
    body: body === undefined
      ? undefined
      : JSON.stringify(body),
    signal: AbortSignal.timeout(15000),
  });

  const text = await response.text();

  let data;

  try {
    data = JSON.parse(text);
  } catch {
    data = text;
  }

  return {
    status: response.status,
    data,
  };
}

function expectStatus(result, expected) {
  assert.equal(
    result.status,
    expected,
    JSON.stringify(result.data),
  );
}

async function test(name, fn) {
  try {
    await fn();

    passed++;
    console.log(`PASS: ${name}`);

    return true;
  } catch (error) {
    failed++;

    console.error(`FAIL: ${name}`);
    console.error(error.message);

    return false;
  }
}

async function required(name, fn) {
  const success = await test(name, fn);

  if (!success) {
    throw new Error(
      `Required setup failed: ${name}`,
    );
  }
}

async function registerParticipant() {
  const email =
    `kafka-test-${randomUUID()}@example.com`;

  const password =
    `Test@${randomUUID()}`;

  const registration = await request(
    AUTH,
    '/auth/register',
    'POST',
    {
      name: 'Kafka Integration Participant',
      email,
      password,
    },
  );

  expectStatus(registration, 201);

  const login = await request(
    AUTH,
    '/auth/login',
    'POST',
    { email, password },
  );

  expectStatus(login, 200);

  assert.ok(login.data.accessToken);

  return login.data.accessToken;
}

async function waitForProcessed(
  submissionId,
  token,
) {
  const deadline = Date.now() + 30000;

  while (Date.now() < deadline) {
    const result = await request(
      SESSION,
      `/submissions/${submissionId}/status`,
      'GET',
      undefined,
      token,
    );

    expectStatus(result, 200);

    if (result.data.status === 'PROCESSED') {
      return result.data;
    }

    if (result.data.status === 'FAILED') {
      throw new Error('Submission processing failed');
    }

    await new Promise(
      (resolve) => setTimeout(resolve, 1000),
    );
  }

  throw new Error(
    'Submission was not processed within 30 seconds',
  );
}

async function main() {
  console.log('\nKAFKA INTEGRATION TESTING\n');

  const hostEmail = process.env.TEST_HOST_EMAIL;
  const hostPassword = process.env.TEST_HOST_PASSWORD;

  assert.ok(
    hostEmail && hostPassword,
    'Set TEST_HOST_EMAIL and TEST_HOST_PASSWORD',
  );

  await required('01 - Host login', async () => {
    const result = await request(
      AUTH,
      '/auth/login',
      'POST',
      {
        email: hostEmail,
        password: hostPassword,
      },
    );

    expectStatus(result, 200);

    state.hostToken = result.data.accessToken;

    assert.ok(state.hostToken);
    assert.equal(result.data.user.role, 'HOST');
  });

  await required(
    '02 - Register and login participant',
    async () => {
      state.participantToken =
        await registerParticipant();
    },
  );

  await required('03 - Create session', async () => {
    const result = await request(
      SESSION,
      '/sessions',
      'POST',
      {
        title: `Kafka Integration ${Date.now()}`,
        description: 'Automated integration test',
      },
      state.hostToken,
    );

    expectStatus(result, 201);

    state.sessionId = result.data.id;
    state.joinCode = result.data.joinCode;

    assert.ok(state.sessionId);
    assert.ok(state.joinCode);
  });

  await required('04 - Create quiz poll', async () => {
    const result = await request(
      SESSION,
      `/sessions/${state.sessionId}/polls`,
      'POST',
      {
        question: 'Which technology is a message broker?',
        type: 'SINGLE_CHOICE',
        isQuiz: true,
        points: 10,
        options: [
          {
            text: 'Apache Kafka',
            isCorrect: true,
          },
          {
            text: 'React',
            isCorrect: false,
          },
        ],
      },
      state.hostToken,
    );

    expectStatus(result, 201);

    state.pollId = result.data.id;

    state.correctOptionId = result.data.options.find(
      (option) => option.text === 'Apache Kafka',
    )?.id;

    assert.ok(state.pollId);
    assert.ok(state.correctOptionId);
  });

  await required('05 - Start session', async () => {
    const result = await request(
      SESSION,
      `/sessions/${state.sessionId}/start`,
      'POST',
      undefined,
      state.hostToken,
    );

    expectStatus(result, 200);
  });

  await required('06 - Join session', async () => {
    const result = await request(
      SESSION,
      '/sessions/join',
      'POST',
      { joinCode: state.joinCode },
      state.participantToken,
    );

    expectStatus(result, 200);
  });

  await test(
    '07 - Reject response to draft poll',
    async () => {
      const result = await request(
        SESSION,
        `/polls/${state.pollId}/responses`,
        'POST',
        {
          optionIds: [state.correctOptionId],
        },
        state.participantToken,
      );

      expectStatus(result, 409);
    },
  );

  await required('08 - Open poll', async () => {
    const result = await request(
      SESSION,
      `/polls/${state.pollId}/open`,
      'POST',
      undefined,
      state.hostToken,
    );

    expectStatus(result, 200);
  });

  await test(
    '09 - Reject unauthenticated submission',
    async () => {
      const result = await request(
        SESSION,
        `/polls/${state.pollId}/responses`,
        'POST',
        {
          optionIds: [state.correctOptionId],
        },
      );

      expectStatus(result, 401);
    },
  );

  await test(
    '10 - Reject host submission',
    async () => {
      const result = await request(
        SESSION,
        `/polls/${state.pollId}/responses`,
        'POST',
        {
          optionIds: [state.correctOptionId],
        },
        state.hostToken,
      );

      expectStatus(result, 403);
    },
  );

  await test(
    '11 - Reject invalid option',
    async () => {
      const result = await request(
        SESSION,
        `/polls/${state.pollId}/responses`,
        'POST',
        {
          optionIds: [randomUUID()],
        },
        state.participantToken,
      );

      expectStatus(result, 400);
    },
  );

  await required(
    '12 - Accept valid response with HTTP 202',
    async () => {
      const result = await request(
        SESSION,
        `/polls/${state.pollId}/responses`,
        'POST',
        {
          optionIds: [state.correctOptionId],
        },
        state.participantToken,
      );

      expectStatus(result, 202);

      assert.equal(result.data.status, 'QUEUED');

      state.submissionId = result.data.submissionId;
      state.eventId = result.data.eventId;

      assert.ok(state.submissionId);
      assert.ok(state.eventId);
    },
  );

  await test(
    '13 - Kafka response processing',
    async () => {
      await waitForProcessed(
        state.submissionId,
        state.participantToken,
      );
    },
  );

  await test(
    '14 - Reject duplicate submission',
    async () => {
      const result = await request(
        SESSION,
        `/polls/${state.pollId}/responses`,
        'POST',
        {
          optionIds: [state.correctOptionId],
        },
        state.participantToken,
      );

      expectStatus(result, 409);
    },
  );

  await required(
    '15 - Register second participant',
    async () => {
      state.secondToken =
        await registerParticipant();
    },
  );

  await test(
    '16 - Reject submission by non-member',
    async () => {
      const result = await request(
        SESSION,
        `/polls/${state.pollId}/responses`,
        'POST',
        {
          optionIds: [state.correctOptionId],
        },
        state.secondToken,
      );

      expectStatus(result, 403);
    },
  );

  await test(
    '17 - Protect submission status ownership',
    async () => {
      const result = await request(
        SESSION,
        `/submissions/${state.submissionId}/status`,
        'GET',
        undefined,
        state.secondToken,
      );

      expectStatus(result, 404);
    },
  );

  await required(
    '18 - Second participant joins',
    async () => {
      const result = await request(
        SESSION,
        '/sessions/join',
        'POST',
        { joinCode: state.joinCode },
        state.secondToken,
      );

      expectStatus(result, 200);
    },
  );

  await test(
    '19 - Concurrent duplicate submissions',
    async () => {
      const results = await Promise.all(
        Array.from({ length: 5 }, () =>
          request(
            SESSION,
            `/polls/${state.pollId}/responses`,
            'POST',
            {
              optionIds: [state.correctOptionId],
            },
            state.secondToken,
          ),
        ),
      );

      const accepted = results.filter(
        (result) => result.status === 202,
      );

      const duplicates = results.filter(
        (result) => result.status === 409,
      );

      console.log(
        'Concurrent statuses:',
        results.map((result) => result.status),
      );

      assert.equal(accepted.length, 1);
      assert.equal(duplicates.length, 4);

      state.secondSubmissionId =
        accepted[0].data.submissionId;

      await waitForProcessed(
        state.secondSubmissionId,
        state.secondToken,
      );
    },
  );

  await required('20 - Close poll', async () => {
    const result = await request(
      SESSION,
      `/polls/${state.pollId}/close`,
      'POST',
      undefined,
      state.hostToken,
    );

    expectStatus(result, 200);
  });

  await test(
    '21 - Reject submission to closed poll',
    async () => {
      const result = await request(
        SESSION,
        `/polls/${state.pollId}/responses`,
        'POST',
        {
          optionIds: [state.correctOptionId],
        },
        state.participantToken,
      );

      expectStatus(result, 409);
    },
  );

  await test('22 - End session', async () => {
    const result = await request(
      SESSION,
      `/sessions/${state.sessionId}/end`,
      'POST',
      undefined,
      state.hostToken,
    );

    expectStatus(result, 200);
  });
}

main()
  .catch((error) => {
    console.error('\nIntegration stopped:', error.message);

    process.exitCode = 1;
  })
  .finally(() => {
    console.log('\n==============================');
    console.log('INTEGRATION TEST SUMMARY');
    console.log('==============================');
    console.log(`Passed: ${passed}`);
    console.log(`Failed: ${failed}`);
    console.log(`Executed: ${passed + failed}/22`);

    console.log('\nDatabase verification IDs:');
    console.log('Session ID:', state.sessionId);
    console.log('Poll ID:', state.pollId);
    console.log('Event ID:', state.eventId);
    console.log('Submission ID:', state.submissionId);

    if (failed > 0 || passed !== 22) {
      process.exitCode = 1;
    }
  });
