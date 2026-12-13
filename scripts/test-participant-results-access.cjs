const assert = require('node:assert/strict');
const { randomUUID } = require('node:crypto');

const AUTH_URL = 'http://localhost:3001/api/v1';
const SESSION_URL = 'http://localhost:3002/api/v1';
const RESPONSE_URL = 'http://localhost:3003/api/v1';

const HOST_EMAIL = process.env.TEST_HOST_EMAIL;
const HOST_PASSWORD = process.env.TEST_HOST_PASSWORD;

const TOTAL_TESTS = 15;

let passed = 0;
let failed = 0;
let setupFailed = false;

// ======================================================
// HTTP REQUEST HANDLER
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

  const startTime = Date.now();

  console.log(`\n[REQUEST] ${method} ${url}`);

  let response;
  let text;

  try {
    response = await fetch(url, {
      method,
      headers,
      body:
        body === undefined
          ? undefined
          : JSON.stringify(body),
      signal: AbortSignal.timeout(15000),
    });

    text = await response.text();
  } catch (error) {
    const duration = Date.now() - startTime;

    const cause =
      error.cause?.code ??
      error.cause?.errors
        ?.map((item) => item.code)
        .filter(Boolean)
        .join(', ') ??
      error.name ??
      'UNKNOWN';

    console.error('\n[NETWORK ERROR]');
    console.error(`Method   : ${method}`);
    console.error(`URL      : ${url}`);
    console.error(`Message  : ${error.message}`);
    console.error(`Cause    : ${cause}`);
    console.error(`Duration : ${duration}ms`);

    if (String(cause).includes('ECONNREFUSED')) {
      console.error(
        'Possible reason: Target service is not running.',
      );
    }

    if (
      String(cause).includes('ECONNRESET') ||
      String(cause).includes('UND_ERR_SOCKET')
    ) {
      console.error(
        'Possible reason: Service restarted or closed the connection.',
      );
    }

    if (
      error.name === 'TimeoutError' ||
      String(cause).includes('TIMEOUT')
    ) {
      console.error(
        'Possible reason: Service or database response timed out.',
      );
    }

    throw new Error(
      `${method} ${url} failed: ${cause}`,
      { cause: error },
    );
  }

  const duration = Date.now() - startTime;

  console.log(
    `[RESPONSE] HTTP ${response.status} | ${duration}ms`,
  );

  let responseBody = null;

  if (text) {
    try {
      responseBody = JSON.parse(text);
    } catch {
      throw new Error(
        `Invalid JSON response from ${method} ${url}`,
      );
    }
  }

  if (response.status === 429) {
    console.error(
      '[RATE LIMIT] Too many requests.',
    );

    const retryAfter =
      response.headers.get('retry-after');

    if (retryAfter) {
      console.error(
        `Retry-After: ${retryAfter}`,
      );
    }

    console.error(
      'Wait for the configured rate-limit window before retrying.',
    );
  }

  return {
    status: response.status,
    body: responseBody,
    duration,
  };
}

// ======================================================
// SERVICE HEALTH CHECKS
// ======================================================

async function checkServices() {
  console.log('\n=== SERVICE HEALTH CHECKS ===');

  const services = [
    {
      name: 'Auth Service',
      url: 'http://localhost:3001/health/ready',
    },
    {
      name: 'Session Service',
      url: 'http://localhost:3002/health/ready',
    },
    {
      name: 'Response Service',
      url: 'http://localhost:3003/health/ready',
    },
  ];

  const unavailableServices = [];

  for (const service of services) {
    try {
      const result = await request(service.url);

      assert.equal(
        result.status,
        200,
        `${service.name} returned HTTP ${result.status}`,
      );

      assert.equal(
        result.body?.status,
        'ok',
        `${service.name} is not ready`,
      );

      console.log(`PASS: ${service.name} is ready`);
    } catch (error) {
      unavailableServices.push(service.name);

      console.error(
        `FAIL: ${service.name} is unavailable`,
      );

      console.error(error.message);
    }
  }

  if (unavailableServices.length > 0) {
    throw new Error(
      `Unavailable services: ${unavailableServices.join(', ')}`,
    );
  }

  console.log('\nAll three services are ready.');
}

// ======================================================
// ASSERTION HELPERS
// ======================================================

function expectStatus(result, expected) {
  assert.equal(
    result.status,
    expected,
    `Expected HTTP ${expected}, received ${result.status}: ${
      result.body?.message ?? 'No error message'
    }`,
  );

  return result.body;
}

function expectSuccess(result, action) {
  assert.ok(
    [200, 201, 204].includes(result.status),
    `${action} failed: HTTP ${result.status} - ${
      result.body?.message ?? 'No error message'
    }`,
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
  const result = await request(
    `${AUTH_URL}/auth/login`,
    'POST',
    undefined,
    {
      email,
      password,
    },
  );

  const body = expectStatus(result, 200);

  assert.ok(
    body.accessToken,
    'Access token was not returned',
  );

  assert.ok(
    body.user,
    'User details were not returned',
  );

  return body;
}

// ======================================================
// PARTICIPANT CREATION
// ======================================================

async function createParticipant(label) {
  console.log(
    `\nCreating ${label} participant...`,
  );

  const uniqueId = randomUUID();

  const email =
    `results-${label}-${uniqueId}@example.com`;

  const password =
    `Test!${randomUUID()}Aa1`;

  const result = await request(
    `${AUTH_URL}/auth/register`,
    'POST',
    undefined,
    {
      name: `Results ${label} Participant`,
      email,
      password,
    },
  );

  const user = expectStatus(result, 201);

  assert.equal(user.role, 'PARTICIPANT');

  const auth = await login(email, password);

  assert.equal(
    auth.user.role,
    'PARTICIPANT',
  );

  console.log(
    `${label} participant created successfully`,
  );

  console.log(`Participant ID: ${auth.user.id}`);

  return {
    user: auth.user,
    token: auth.accessToken,
  };
}

// ======================================================
// SESSION CREATION
// ======================================================

async function createSession(hostToken) {
  console.log('\nCreating test session...');

  const result = await request(
    `${SESSION_URL}/sessions`,
    'POST',
    hostToken,
    {
      title: `Results Access Test ${randomUUID()}`,
      description:
        'Dedicated participant authorization test session',
    },
  );

  const session = expectStatus(result, 201);

  assert.ok(
    session.id,
    'Session ID is missing',
  );

  assert.ok(
    session.joinCode,
    'Session join code is missing',
  );

  console.log('Test session created successfully');
  console.log(`Session ID: ${session.id}`);

  return session;
}

// ======================================================
// POLL CREATION
// ======================================================

async function createPoll(
  hostToken,
  sessionId,
  question,
  isQuiz = false,
) {
  console.log(`\nCreating poll: ${question}`);

  const result = await request(
    `${SESSION_URL}/sessions/${sessionId}/polls`,
    'POST',
    hostToken,
    {
      question,
      type: 'SINGLE_CHOICE',
      isQuiz,
      points: isQuiz ? 10 : 0,
      options: [
        {
          text: 'Option A',
          isCorrect: isQuiz,
        },
        {
          text: 'Option B',
          isCorrect: false,
        },
      ],
    },
  );

  const poll = expectStatus(result, 201);

  assert.ok(
    poll.id,
    'Poll ID is missing',
  );

  console.log(`Poll created: ${poll.id}`);

  return poll;
}

// ======================================================
// SESSION LIFECYCLE
// ======================================================

async function changeSessionStatus(
  hostToken,
  sessionId,
  action,
) {
  console.log(
    `\nChanging session status: ${action}`,
  );

  const result = await request(
    `${SESSION_URL}/sessions/${sessionId}/${action}`,
    'POST',
    hostToken,
  );

  return expectSuccess(
    result,
    `Session ${action}`,
  );
}

// ======================================================
// POLL LIFECYCLE
// ======================================================

async function changePollStatus(
  hostToken,
  pollId,
  action,
) {
  console.log(
    `\nChanging poll status: ${action}`,
  );

  const result = await request(
    `${SESSION_URL}/polls/${pollId}/${action}`,
    'POST',
    hostToken,
  );

  return expectSuccess(
    result,
    `Poll ${action}`,
  );
}

// ======================================================
// SESSION MEMBERSHIP
// ======================================================

async function joinSession(token, joinCode) {
  console.log('\nJoining test session...');

  const result = await request(
    `${SESSION_URL}/sessions/join`,
    'POST',
    token,
    {
      joinCode,
    },
  );

  return expectSuccess(
    result,
    'Join session',
  );
}

// ======================================================
// POLL RESULTS API
// ======================================================

async function getResults(pollId, token) {
  return request(
    `${RESPONSE_URL}/polls/${pollId}/results`,
    'GET',
    token,
  );
}

// ======================================================
// MAIN INTEGRATION TEST
// ======================================================

async function main() {
  console.log(
    '\n==============================================',
  );

  console.log(
    '    PARTICIPANT RESULTS ACCESS TESTS',
  );

  console.log(
    '==============================================',
  );

  if (!HOST_EMAIL || !HOST_PASSWORD) {
    throw new Error(
      'TEST_HOST_EMAIL and TEST_HOST_PASSWORD are required',
    );
  }

  console.log('Host credentials configured.');

  // ----------------------------------------------------
  // PHASE 1: HEALTH CHECKS
  // ----------------------------------------------------

  await checkServices();

  // ----------------------------------------------------
  // PHASE 2: HOST AUTHENTICATION
  // ----------------------------------------------------

  console.log('\n=== HOST AUTHENTICATION ===');

  const host = await login(
    HOST_EMAIL,
    HOST_PASSWORD,
  );

  assert.equal(
    host.user.role,
    'HOST',
    'Configured account is not a HOST',
  );

  const hostToken = host.accessToken;

  console.log('Host login successful.');
  console.log(`Host ID: ${host.user.id}`);

  // ----------------------------------------------------
  // PHASE 3: TEST FIXTURE SETUP
  // ----------------------------------------------------

  console.log('\n=== TEST FIXTURE SETUP ===');

  const member =
    await createParticipant('member');

  const outsider =
    await createParticipant('outsider');

  const session =
    await createSession(hostToken);

  const normalPoll = await createPoll(
    hostToken,
    session.id,
    'Which technology do you prefer?',
  );

  const quizPoll = await createPoll(
    hostToken,
    session.id,
    'Which option is correct?',
    true,
  );

  const draftPoll = await createPoll(
    hostToken,
    session.id,
    'Draft poll access test',
  );

  await changeSessionStatus(
    hostToken,
    session.id,
    'start',
  );

  await joinSession(
    member.token,
    session.joinCode,
  );

  await changePollStatus(
    hostToken,
    normalPoll.id,
    'open',
  );

  await changePollStatus(
    hostToken,
    quizPoll.id,
    'open',
  );

  console.log('\nTest fixtures ready.');

  console.log('\n=== EXECUTING TEST CASES ===');

  // ----------------------------------------------------
  // PA01: JOINED PARTICIPANT ACCESS
  // ----------------------------------------------------

  await test(
    'PA01: Joined participant can view normal poll results',
    async () => {
      const result = await getResults(
        normalPoll.id,
        member.token,
      );

      const body = expectStatus(result, 200);

      assert.equal(
        body.pollId,
        normalPoll.id,
      );

      assert.equal(body.totalResponses, 0);
      assert.equal(body.totalParticipants, 1);
      assert.equal(body.participationRate, 0);
    },
  );

  // ----------------------------------------------------
  // PA02: NON-MEMBER ACCESS
  // ----------------------------------------------------

  await test(
    'PA02: Non-member participant is forbidden',
    async () => {
      const result = await getResults(
        normalPoll.id,
        outsider.token,
      );

      expectStatus(result, 403);
    },
  );

  // ----------------------------------------------------
  // PA03: OPEN QUIZ RESTRICTION
  // ----------------------------------------------------

  await test(
    'PA03: Participant cannot view open quiz results',
    async () => {
      const result = await getResults(
        quizPoll.id,
        member.token,
      );

      expectStatus(result, 403);
    },
  );

  // ----------------------------------------------------
  // PA04: HOST OPEN QUIZ ACCESS
  // ----------------------------------------------------

  await test(
    'PA04: Host can view open quiz results',
    async () => {
      const result = await getResults(
        quizPoll.id,
        hostToken,
      );

      expectStatus(result, 200);
    },
  );

  // ----------------------------------------------------
  // PA05: DRAFT POLL RESTRICTION
  // ----------------------------------------------------

  await test(
    'PA05: Participant cannot view draft poll results',
    async () => {
      const result = await getResults(
        draftPoll.id,
        member.token,
      );

      expectStatus(result, 403);
    },
  );

  // ----------------------------------------------------
  // PA06: MISSING AUTHENTICATION
  // ----------------------------------------------------

  await test(
    'PA06: Rejects unauthenticated request',
    async () => {
      const result = await getResults(
        normalPoll.id,
      );

      expectStatus(result, 401);
    },
  );

  // ----------------------------------------------------
  // PA07: INVALID UUID
  // ----------------------------------------------------

  await test(
    'PA07: Rejects invalid poll UUID',
    async () => {
      const result = await getResults(
        'invalid-uuid',
        member.token,
      );

      expectStatus(result, 400);
    },
  );

  // ----------------------------------------------------
  // PA08: MISSING POLL
  // ----------------------------------------------------

  await test(
    'PA08: Returns 404 for non-existing poll',
    async () => {
      const result = await getResults(
        randomUUID(),
        member.token,
      );

      expectStatus(result, 404);
    },
  );

  // ----------------------------------------------------
  // PA09: ZERO-VOTE OPTIONS
  // ----------------------------------------------------

  await test(
    'PA09: Zero-vote options are included',
    async () => {
      const result = await getResults(
        normalPoll.id,
        member.token,
      );

      const body = expectStatus(result, 200);

      assert.ok(
        Array.isArray(body.options),
      );

      assert.equal(body.options.length, 2);

      for (const option of body.options) {
        assert.equal(option.votes, 0);
        assert.equal(option.percentage, 0);
      }
    },
  );

  // ----------------------------------------------------
  // PA10: CORRECT ANSWER PRIVACY
  // ----------------------------------------------------

  await test(
    'PA10: Correct answer flags are not exposed',
    async () => {
      const result = await getResults(
        normalPoll.id,
        member.token,
      );

      const body = expectStatus(result, 200);

      assert.ok(
        Array.isArray(body.options),
      );

      assert.equal(body.options.length, 2);

      for (const option of body.options) {
        assert.ok(
          !Object.hasOwn(option, 'isCorrect'),
        );
      }
    },
  );

  // ----------------------------------------------------
  // CLOSE QUIZ
  // ----------------------------------------------------

  await changePollStatus(
    hostToken,
    quizPoll.id,
    'close',
  );

  // ----------------------------------------------------
  // PA11: CLOSED QUIZ ACCESS
  // ----------------------------------------------------

  await test(
    'PA11: Joined participant can view closed quiz results',
    async () => {
      const result = await getResults(
        quizPoll.id,
        member.token,
      );

      const body = expectStatus(result, 200);

      assert.equal(body.status, 'CLOSED');
      assert.equal(body.isQuiz, true);

      assert.ok(
        Array.isArray(body.options),
      );

      assert.equal(body.options.length, 2);

      for (const option of body.options) {
        assert.ok(
          !Object.hasOwn(option, 'isCorrect'),
        );
      }
    },
  );

  // ----------------------------------------------------
  // PA12: OUTSIDER CLOSED QUIZ RESTRICTION
  // ----------------------------------------------------

  await test(
    'PA12: Outsider cannot view closed quiz results',
    async () => {
      const result = await getResults(
        quizPoll.id,
        outsider.token,
      );

      expectStatus(result, 403);
    },
  );

  // ----------------------------------------------------
  // END SESSION
  // ----------------------------------------------------

  await changeSessionStatus(
    hostToken,
    session.id,
    'end',
  );

  // ----------------------------------------------------
  // PA13: ENDED SESSION MEMBER ACCESS
  // ----------------------------------------------------

  await test(
    'PA13: Joined participant can view ended session results',
    async () => {
      const result = await getResults(
        normalPoll.id,
        member.token,
      );

      const body = expectStatus(result, 200);

      assert.equal(body.status, 'CLOSED');
    },
  );

  // ----------------------------------------------------
  // PA14: ENDED SESSION OUTSIDER RESTRICTION
  // ----------------------------------------------------

  await test(
    'PA14: Outsider cannot view ended session results',
    async () => {
      const result = await getResults(
        normalPoll.id,
        outsider.token,
      );

      expectStatus(result, 403);
    },
  );

  // ----------------------------------------------------
  // PA15: ENDED SESSION DRAFT POLL RESTRICTION
  // ----------------------------------------------------

  await test(
    'PA15: Draft poll remains inaccessible after session ends',
    async () => {
      const result = await getResults(
        draftPoll.id,
        member.token,
      );

      expectStatus(result, 403);
    },
  );

  // ----------------------------------------------------
  // TEST FIXTURE INFORMATION
  // ----------------------------------------------------

  console.log(
    '\n=== RETAINED TEST FIXTURES ===',
  );

  console.log(`Session ID     : ${session.id}`);
  console.log(`Normal Poll ID : ${normalPoll.id}`);
  console.log(`Quiz Poll ID   : ${quizPoll.id}`);
  console.log(`Draft Poll ID  : ${draftPoll.id}`);

  console.log(
    'Test fixtures retained for debugging.',
  );
}

// ======================================================
// EXECUTION AND FINAL REPORT
// ======================================================

const executionStart = Date.now();

main()
  .catch((error) => {
    setupFailed = true;

    console.error(
      '\n==============================================',
    );

    console.error('FATAL SETUP OR LIFECYCLE ERROR');

    console.error(
      '==============================================',
    );

    console.error(error.message);

    if (error.cause?.message) {
      console.error(
        `Underlying error: ${error.cause.message}`,
      );
    }
  })
  .finally(() => {
    const executed = passed + failed;

    const notExecuted = Math.max(
      0,
      TOTAL_TESTS - executed,
    );

    const duration = (
      (Date.now() - executionStart) /
      1000
    ).toFixed(2);

    console.log(
      '\n==============================================',
    );

    console.log('              FINAL RESULTS');

    console.log(
      '==============================================',
    );

    console.log(`Passed       : ${passed}`);
    console.log(`Failed       : ${failed}`);
    console.log(`Not Executed : ${notExecuted}`);
    console.log(`Executed     : ${executed}`);
    console.log(`Total Planned: ${TOTAL_TESTS}`);
    console.log(`Setup Error  : ${setupFailed ? 'YES' : 'NO'}`);
    console.log(`Duration     : ${duration}s`);

    if (
      setupFailed ||
      failed > 0 ||
      passed !== TOTAL_TESTS
    ) {
      process.exitCode = 1;

      console.log(
        '\nTESTING INCOMPLETE OR FAILED',
      );
    } else {
      console.log(
        '\nALL TESTS PASSED',
      );
    }

    console.log(
      '==============================================',
    );
  });