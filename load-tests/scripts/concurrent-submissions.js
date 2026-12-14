import http from 'k6/http';

import {
  check,
  fail,
  sleep,
} from 'k6';

import exec from 'k6/execution';

import { SharedArray } from 'k6/data';

import {
  Counter,
  Rate,
  Trend,
} from 'k6/metrics';

// ==========================================
// TEST DATA
// ==========================================

const participants = new SharedArray(
  'load-test-participants',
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

const PARTICIPANT_COUNT =
  participants.length;

// ==========================================
// CUSTOM METRICS
// ==========================================

const acceptedResponses = new Counter(
  'accepted_responses',
);

const rejectedResponses = new Counter(
  'rejected_responses',
);

const submissionSuccessRate = new Rate(
  'submission_success_rate',
);

const submissionLatency = new Trend(
  'submission_latency',
  true,
);

// ==========================================
// LOAD TEST CONFIGURATION
// ==========================================

export const options = {
  scenarios: {
    concurrent_poll_submissions: {
      executor: 'per-vu-iterations',

      vus: PARTICIPANT_COUNT,

      iterations: 1,

      maxDuration: '2m',

      gracefulStop: '10s',
    },
  },

  thresholds: {
    http_req_failed: ['rate<0.01'],

    http_req_duration: ['p(95)<500'],

    submission_success_rate: ['rate>0.99'],

    submission_latency: ['p(95)<500'],

    accepted_responses: [
      `count==${PARTICIPANT_COUNT}`,
    ],

    rejected_responses: ['count==0'],
  },

  summaryTrendStats: [
    'avg',
    'min',
    'med',
    'max',
    'p(90)',
    'p(95)',
    'p(99)',
  ],

  discardResponseBodies: false,
};

// ==========================================
// PRE-TEST VALIDATION
// ==========================================

export function setup() {
  if (PARTICIPANT_COUNT < 200) {
    fail(
      'At least 200 participants are required.',
    );
  }

  if (
    !testSession.pollId ||
    !testSession.sessionId ||
    !testSession.optionIds?.length
  ) {
    fail('Invalid test session data.');
  }

  if (
    testSession.participantCount !==
    PARTICIPANT_COUNT
  ) {
    fail('Participant count mismatch.');
  }

  const uniqueParticipants = new Set(
    participants.map(
      (participant) =>
        participant.participantId,
    ),
  );

  if (
    uniqueParticipants.size !==
    PARTICIPANT_COUNT
  ) {
    fail('Duplicate participant IDs found.');
  }

  console.log(
    `Participants: ${PARTICIPANT_COUNT}`,
  );

  console.log(
    `Session: ${testSession.sessionId}`,
  );

  console.log(
    `Poll: ${testSession.pollId}`,
  );

  console.log(
    `Target API: ${BASE_URL}`,
  );

  return {
    startAt: Date.now() + 10000,
  };
}

// ==========================================
// CONCURRENT SUBMISSION
// ==========================================

export default function (setupData) {
  const participantIndex =
    exec.vu.idInTest - 1;

  const participant =
    participants[participantIndex];

  if (!participant) {
    fail('Participant data not found.');
  }

  // Synchronize participant submissions.

  const remainingTime =
    setupData.startAt - Date.now();

  if (remainingTime > 0) {
    sleep(remainingTime / 1000);
  }

  // Distribute responses across options.

  const selectedOptionId =
    testSession.optionIds[
      participantIndex %
        testSession.optionIds.length
    ];

  const payload = JSON.stringify({
    optionIds: [selectedOptionId],
  });

  const params = {
    headers: {
      'Content-Type': 'application/json',

      Authorization:
        `Bearer ${participant.accessToken}`,
    },

    timeout: '30s',

    tags: {
      name: 'submit_poll_response',
    },
  };

  const response = http.post(
    `${BASE_URL}/polls/${testSession.pollId}/responses`,
    payload,
    params,
  );

  submissionLatency.add(
    response.timings.duration,
  );

  let responseBody = null;

  try {
    responseBody = response.json();
  } catch {
    // Invalid response handled by checks.
  }

  const successful = check(response, {
    'HTTP status is 202': (res) =>
      res.status === 202,

    'Submission ID returned': () =>
      Boolean(responseBody?.submissionId),

    'Event ID returned': () =>
      Boolean(responseBody?.eventId),

    'Submission status is valid': () =>
      [
        'QUEUED',
        'PUBLISHED',
        'PROCESSED',
      ].includes(responseBody?.status),
  });

  submissionSuccessRate.add(successful);

  if (successful) {
    acceptedResponses.add(1);
  } else {
    rejectedResponses.add(1);

    console.error(
      `Participant ${participantIndex + 1}` +
        ` failed: HTTP ${response.status}`,
    );
  }
}

// ==========================================
// TEST SUMMARY
// ==========================================

export function handleSummary(data) {
  const metrics = data.metrics;

  const accepted =
    metrics.accepted_responses?.values
      ?.count ?? 0;

  const rejected =
    metrics.rejected_responses?.values
      ?.count ?? 0;

  const latency =
    metrics.submission_latency?.values ||
    {};

  const successRate =
    metrics.submission_success_rate?.values
      ?.rate ?? 0;

  const throughput =
    metrics.accepted_responses?.values
      ?.rate ?? 0;

  const summary = {
    generatedAt: new Date().toISOString(),

    sessionId: testSession.sessionId,

    pollId: testSession.pollId,

    virtualUsers: PARTICIPANT_COUNT,

    acceptedResponses: accepted,

    rejectedResponses: rejected,

    successRate: successRate * 100,

    errorRate: (1 - successRate) * 100,

    throughputPerSecond: throughput,

    latencyMs: {
      average: latency.avg ?? null,

      minimum: latency.min ?? null,

      median: latency.med ?? null,

      maximum: latency.max ?? null,

      p90: latency['p(90)'] ?? null,

      p95: latency['p(95)'] ?? null,

      p99: latency['p(99)'] ?? null,
    },

    thresholds: Object.fromEntries(
      Object.entries(metrics)
        .filter(
          ([, metric]) =>
            metric.thresholds,
        )
        .map(([name, metric]) => [
          name,
          metric.thresholds,
        ]),
    ),
  };

  const output = `
========================================
LIVEPOLL CONCURRENT LOAD TEST
========================================

Virtual Users: ${PARTICIPANT_COUNT}
Accepted Responses: ${accepted}
Rejected Responses: ${rejected}

Success Rate: ${(successRate * 100).toFixed(2)}%
Error Rate: ${((1 - successRate) * 100).toFixed(2)}%

Average Latency: ${(latency.avg ?? 0).toFixed(2)} ms
Median Latency: ${(latency.med ?? 0).toFixed(2)} ms
P90 Latency: ${(latency['p(90)'] ?? 0).toFixed(2)} ms
P95 Latency: ${(latency['p(95)'] ?? 0).toFixed(2)} ms
P99 Latency: ${(latency['p(99)'] ?? 0).toFixed(2)} ms
Maximum Latency: ${(latency.max ?? 0).toFixed(2)} ms

Overall Throughput: ${throughput.toFixed(2)} responses/sec

========================================
`;

  return {
    stdout: output,

    '/tests/results/load-test-summary.json':
      JSON.stringify(summary, null, 2),

    '/tests/results/load-test-raw.json':
      JSON.stringify(data, null, 2),
  };
}