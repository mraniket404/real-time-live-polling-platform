import http from 'k6/http';
import { check, fail } from 'k6';
import exec from 'k6/execution';
import { SharedArray } from 'k6/data';
import { Counter } from 'k6/metrics';

const participants = new SharedArray(
  'duplicate-test-participants',
  function () {
    return JSON.parse(
      open('../data/participants.json'),
    );
  },
);

const testSession = JSON.parse(
  open('../data/test-session.json'),
);

const BASE_URL =
  __ENV.SESSION_API_URL ||
  'http://session-service:3002/api/v1';

const PARTICIPANT_COUNT = 10;

const acceptedRequests = new Counter(
  'accepted_requests',
);

const duplicateRejected = new Counter(
  'duplicate_rejected',
);

const unexpectedResponses = new Counter(
  'unexpected_responses',
);

const successfulPairs = new Counter(
  'successful_pairs',
);

export const options = {
  scenarios: {
    concurrent_duplicate_submissions: {
      executor: 'per-vu-iterations',
      vus: PARTICIPANT_COUNT,
      iterations: 1,
      maxDuration: '30s',
    },
  },

  thresholds: {
    checks: ['rate==1'],

    accepted_requests: ['count==10'],

    duplicate_rejected: ['count==10'],

    unexpected_responses: ['count==0'],

    successful_pairs: ['count==10'],
  },
};

export function setup() {
  if (participants.length !== PARTICIPANT_COUNT) {
    fail('Exactly 10 fresh participants are required.');
  }

  if (
    !testSession.pollId ||
    !testSession.optionIds?.length
  ) {
    fail('Invalid test poll data.');
  }

  console.log(`Poll: ${testSession.pollId}`);

  console.log(
    `Participants: ${PARTICIPANT_COUNT}`,
  );
}

export default function () {
  const participant =
    participants[exec.vu.idInTest - 1];

  if (!participant) {
    fail('Participant not found.');
  }

  const url =
    `${BASE_URL}/polls/` +
    `${testSession.pollId}/responses`;

  const payload = JSON.stringify({
    optionIds: [
      testSession.optionIds[0],
    ],
  });

  const params = {
    headers: {
      'Content-Type': 'application/json',

      Authorization:
        `Bearer ${participant.accessToken}`,
    },

    timeout: '15s',

    responseCallback:
      http.expectedStatuses(202, 409),
  };

  // Send two simultaneous requests
  // using the same participant identity.

  const responses = http.batch([
    ['POST', url, payload, params],
    ['POST', url, payload, params],
  ]);

  let accepted = 0;
  let rejected = 0;
  let unexpected = 0;

  for (const response of responses) {
    if (response.status === 202) {
      accepted++;
    } else if (response.status === 409) {
      rejected++;
    } else {
      unexpected++;
    }
  }

  acceptedRequests.add(accepted);

  duplicateRejected.add(rejected);

  unexpectedResponses.add(unexpected);

  const passed = check(responses, {
    'Exactly one request accepted': () =>
      accepted === 1,

    'Exactly one duplicate rejected': () =>
      rejected === 1,

    'No unexpected responses': () =>
      unexpected === 0,
  });

  successfulPairs.add(passed ? 1 : 0);

  if (!passed) {
    console.error(
      `Participant ${exec.vu.idInTest}: ` +
      `HTTP statuses: ` +
      responses.map((res) => res.status).join(', '),
    );
  }
}

export function handleSummary(data) {
  const accepted =
    data.metrics.accepted_requests
      ?.values?.count ?? 0;

  const rejected =
    data.metrics.duplicate_rejected
      ?.values?.count ?? 0;

  const unexpected =
    data.metrics.unexpected_responses
      ?.values?.count ?? 0;

  const pairs =
    data.metrics.successful_pairs
      ?.values?.count ?? 0;

  const summary = {
    generatedAt: new Date().toISOString(),

    sessionId: testSession.sessionId,

    pollId: testSession.pollId,

    participants: PARTICIPANT_COUNT,

    totalRequests: PARTICIPANT_COUNT * 2,

    acceptedRequests: accepted,

    duplicateRequestsRejected: rejected,

    unexpectedResponses: unexpected,

    successfulParticipantPairs: pairs,

    passed:
      accepted === PARTICIPANT_COUNT &&
      rejected === PARTICIPANT_COUNT &&
      unexpected === 0 &&
      pairs === PARTICIPANT_COUNT,
  };

  return {
    stdout: `
========================================
LIVEPOLL CONCURRENT DUPLICATE TEST
========================================

Participants: ${PARTICIPANT_COUNT}
Total Requests: ${PARTICIPANT_COUNT * 2}

Accepted Requests: ${accepted}
Rejected Duplicates: ${rejected}
Unexpected Responses: ${unexpected}

Successful Participant Pairs: ${pairs}/10

Result: ${summary.passed ? 'PASS' : 'FAIL'}

========================================
`,

    '/tests/results/concurrent-duplicate-summary.json':
      JSON.stringify(summary, null, 2),
  };
}