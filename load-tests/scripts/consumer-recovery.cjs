const fs = require('node:fs/promises');
const path = require('node:path');
const { execFileSync } = require('node:child_process');

const DATA_DIR = path.join(__dirname, '../data');
const RESULTS_DIR = path.join(__dirname, '../results');

const BASE_URL = 'http://localhost:3002/api/v1';

const EXPECTED_COUNT = 5;
const RECOVERY_TIMEOUT_MS = 120000;

const sleep = (ms) =>
  new Promise((resolve) => setTimeout(resolve, ms));

function docker(args) {
  return execFileSync('docker', args, {
    encoding: 'utf8',
    timeout: 120000,
  }).trim();
}

function queryDatabase(sql) {
  return docker([
    'compose',
    'exec',
    '-T',
    'postgres',
    'sh',
    '-c',
    'psql -U "$POSTGRES_USER" -d "$POSTGRES_DB" -At -v ON_ERROR_STOP=1 -c "$1"',
    'sh',
    sql,
  ]);
}

function getDatabaseState(pollId) {
  const output = queryDatabase(`
    SELECT json_build_object(
      'responses', (
        SELECT COUNT(*)
        FROM response.responses
        WHERE poll_id = '${pollId}'
      ),
      'uniqueParticipants', (
        SELECT COUNT(DISTINCT participant_id)
        FROM response.responses
        WHERE poll_id = '${pollId}'
      ),
      'uniqueEvents', (
        SELECT COUNT(DISTINCT event_id)
        FROM response.responses
        WHERE poll_id = '${pollId}'
      ),
      'processed', (
        SELECT COUNT(*)
        FROM session.submission_requests
        WHERE poll_id = '${pollId}'
        AND status = 'PROCESSED'
      ),
      'published', (
        SELECT COUNT(*)
        FROM session.submission_requests
        WHERE poll_id = '${pollId}'
        AND status = 'PUBLISHED'
      ),
      'queued', (
        SELECT COUNT(*)
        FROM session.submission_requests
        WHERE poll_id = '${pollId}'
        AND status = 'QUEUED'
      ),
      'failed', (
        SELECT COUNT(*)
        FROM session.submission_requests
        WHERE poll_id = '${pollId}'
        AND status = 'FAILED'
      )
    );
  `);

  return JSON.parse(output);
}

async function submitResponse(participant, testSession) {
  const response = await fetch(
    `${BASE_URL}/polls/${testSession.pollId}/responses`,
    {
      method: 'POST',

      headers: {
        'Content-Type': 'application/json',

        Authorization:
          `Bearer ${participant.accessToken}`,
      },

      body: JSON.stringify({
        optionIds: [
          testSession.correctOptionId ||
          testSession.optionIds[0],
        ],
      }),

      signal: AbortSignal.timeout(30000),
    },
  );

  return {
    participantId: participant.participantId,
    status: response.status,
    accepted: response.status === 202,
  };
}

async function waitForRecovery(pollId) {
  const startedAt = Date.now();

  while (
    Date.now() - startedAt <
    RECOVERY_TIMEOUT_MS
  ) {
    const state = getDatabaseState(pollId);

    console.log(
      `Processed: ${state.processed}/${EXPECTED_COUNT}`,
    );

    if (
      state.responses === EXPECTED_COUNT &&
      state.processed === EXPECTED_COUNT &&
      state.uniqueParticipants === EXPECTED_COUNT &&
      state.uniqueEvents === EXPECTED_COUNT &&
      state.failed === 0
    ) {
      return {
        state,
        durationMs: Date.now() - startedAt,
        recovered: true,
      };
    }

    await sleep(2000);
  }

  return {
    state: getDatabaseState(pollId),
    durationMs: Date.now() - startedAt,
    recovered: false,
  };
}

async function main() {
  console.log('================================');
  console.log('LivePoll Consumer Recovery Test');
  console.log('================================');

  const participants = JSON.parse(
    await fs.readFile(
      path.join(DATA_DIR, 'participants.json'),
      'utf8',
    ),
  );

  const testSession = JSON.parse(
    await fs.readFile(
      path.join(DATA_DIR, 'test-session.json'),
      'utf8',
    ),
  );

  if (participants.length !== EXPECTED_COUNT) {
    throw new Error(
      'Exactly 5 fresh participants are required.',
    );
  }

  const pollId = testSession.pollId;

  const uuidPattern =
    /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

  if (!uuidPattern.test(pollId)) {
    throw new Error('Invalid poll ID.');
  }

  // Validate token expiry before stopping the service.

  for (const participant of participants) {
    const payload = JSON.parse(
      Buffer.from(
        participant.accessToken.split('.')[1],
        'base64url',
      ).toString('utf8'),
    );

    if (payload.exp * 1000 <= Date.now() + 60000) {
      throw new Error(
        'Participant token expired or expires too soon.',
      );
    }
  }

  const initialState = getDatabaseState(pollId);

  if (
    initialState.responses !== 0 ||
    initialState.processed !== 0 ||
    initialState.published !== 0 ||
    initialState.queued !== 0 ||
    initialState.failed !== 0
  ) {
    throw new Error(
      'Recovery test requires a fresh poll.',
    );
  }

  let serviceStopped = false;

  try {
    console.log('\nStopping Response Service...');

    serviceStopped = true;

    docker([
      'compose',
      'stop',
      'response-service',
    ]);

    console.log('Response Service stopped.');

    console.log('\nSubmitting 5 responses...');

    const submissions = await Promise.all(
      participants.map((participant) =>
        submitResponse(participant, testSession),
      ),
    );

    const accepted = submissions.filter(
      (submission) => submission.accepted,
    ).length;

    console.log(
      `Accepted submissions: ${accepted}/${EXPECTED_COUNT}`,
    );

    // Allow the outbox publisher to publish events.

    let duringFailure = getDatabaseState(pollId);

    const publishDeadline = Date.now() + 30000;

    while (
      duringFailure.published < EXPECTED_COUNT &&
      Date.now() < publishDeadline
    ) {
      await sleep(1000);

      duringFailure = getDatabaseState(pollId);
    }

    console.log('\nDatabase state during outage:');

    console.log(duringFailure);

    console.log('\nRestarting Response Service...');

    const restartStartedAt = Date.now();

    docker([
      'compose',
      'start',
      'response-service',
    ]);

    serviceStopped = false;

    console.log('\nWaiting for automatic recovery...');

    const recovery = await waitForRecovery(pollId);

    const passed =
      accepted === EXPECTED_COUNT &&
      duringFailure.responses === 0 &&
      duringFailure.processed === 0 &&
      duringFailure.published === EXPECTED_COUNT &&
      recovery.recovered;

    const summary = {
      generatedAt: new Date().toISOString(),

      sessionId: testSession.sessionId,
      pollId,

      participants: EXPECTED_COUNT,

      acceptedDuringOutage: accepted,

      initialState,
      duringFailure,

      afterRecovery: recovery.state,

      recoveryDurationMs:
        Date.now() - restartStartedAt,

      lostResponses:
        accepted - recovery.state.responses,

      duplicateResponses:
        recovery.state.responses -
        recovery.state.uniqueParticipants,

      passed,
    };

    await fs.mkdir(RESULTS_DIR, {
      recursive: true,
    });

    await fs.writeFile(
      path.join(
        RESULTS_DIR,
        'consumer-recovery-summary.json',
      ),
      JSON.stringify(summary, null, 2),
    );

    console.log('\n================================');

    console.log(
      `Accepted during outage: ${accepted}`,
    );

    console.log(
      `Responses during outage: ${duringFailure.responses}`,
    );

    console.log(
      `Published during outage: ${duringFailure.published}`,
    );

    console.log(
      `Recovered responses: ${recovery.state.responses}`,
    );

    console.log(
      `Lost responses: ${summary.lostResponses}`,
    );

    console.log(
      `Duplicate responses: ${summary.duplicateResponses}`,
    );

    console.log(
      `Recovery duration: ${summary.recoveryDurationMs} ms`,
    );

    console.log(
      `Result: ${passed ? 'PASS' : 'FAIL'}`,
    );

    console.log('================================');

    if (!passed) {
      process.exitCode = 1;
    }
  } finally {
    // Restore the service even if testing fails.

    if (serviceStopped) {
      console.log('\nRestoring Response Service...');

      docker([
        'compose',
        'start',
        'response-service',
      ]);
    }
  }
}

main().catch((error) => {
  console.error(
    'Recovery test failed:',
    error.message,
  );

  process.exitCode = 1;
});