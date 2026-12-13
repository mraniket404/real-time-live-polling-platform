const assert = require('node:assert/strict');
const { execFileSync } = require('node:child_process');

const AUTH_URL = 'http://localhost:3001/api/v1';
const RESPONSE_URL = 'http://localhost:3003/api/v1';

const HOST_EMAIL = process.env.TEST_HOST_EMAIL;
const HOST_PASSWORD = process.env.TEST_HOST_PASSWORD;

let passed = 0;
let failed = 0;
let skipped = 0;

function query(sql) {
  const output = execFileSync(
    'docker',
    [
      'exec',
      'live-polling-postgres',
      'psql',
      '-U',
      'postgres',
      '-d',
      'live_polling_db',
      '-v',
      'ON_ERROR_STOP=1',
      '-t',
      '-A',
      '-c',
      sql,
    ],
    {
      encoding: 'utf8',
    },
  ).trim();

  return JSON.parse(output || 'null');
}

function percentage(value, total) {
  return total === 0
    ? 0
    : Math.round((value / total) * 10000) / 100;
}

function validateUuid(value) {
  assert.match(
    value,
    /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i,
  );

  return value;
}

async function request(url, options = {}) {
  const response = await fetch(url, {
    ...options,
    signal: AbortSignal.timeout(15000),
  });

  const text = await response.text();

  return {
    status: response.status,
    body: text ? JSON.parse(text) : null,
  };
}

async function test(name, callback) {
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

function skip(name, reason) {
  skipped++;

  console.log(`SKIP: ${name} — ${reason}`);
}

async function login() {
  const result = await request(
    `${AUTH_URL}/auth/login`,
    {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        email: HOST_EMAIL,
        password: HOST_PASSWORD,
      }),
    },
  );

  assert.equal(result.status, 200);
  assert.ok(result.body.accessToken);
  assert.equal(result.body.user.role, 'HOST');

  return result.body;
}

async function getResults(pollId, token) {
  return request(
    `${RESPONSE_URL}/polls/${pollId}/results`,
    {
      headers: token
        ? {
            Authorization: `Bearer ${token}`,
          }
        : {},
    },
  );
}

function getHostPolls(hostId) {
  validateUuid(hostId);

  return query(`
    SELECT COALESCE(
      json_agg(row_to_json(p)),
      '[]'::json
    )
    FROM (
      SELECT
        p.id,
        p.session_id,
        p.question,
        p.type,
        p.status,
        p.is_quiz,
        p.rating_min,
        p.rating_max
      FROM session.polls p
      JOIN session.sessions s
        ON s.id = p.session_id
      WHERE s.host_id = '${hostId}'
      ORDER BY p.position
    ) p
  `);
}

function getExpectedCounts(pollId) {
  validateUuid(pollId);

  return query(`
    SELECT json_build_object(
      'responses',
      (
        SELECT COUNT(*)
        FROM response.responses
        WHERE poll_id = p.id
      ),
      'participants',
      CASE
        WHEN p.status = 'DRAFT' THEN 0
        ELSE (
          SELECT COUNT(*)
          FROM session.session_participants sp
          WHERE sp.session_id = p.session_id
            AND sp.joined_at <= COALESCE(
              p.closed_at,
              CURRENT_TIMESTAMP
            )
        )
      END
    )
    FROM session.polls p
    WHERE p.id = '${pollId}'
  `);
}

function getExpectedOptions(pollId) {
  validateUuid(pollId);

  return query(`
    SELECT COALESCE(
      json_agg(
        row_to_json(o)
        ORDER BY o.position, o."optionId"
      ),
      '[]'::json
    )
    FROM (
      SELECT
        opt.id AS "optionId",
        opt.text,
        opt.position,
        (
          SELECT COUNT(*)
          FROM response.response_options ro
          JOIN response.responses r
            ON r.id = ro.response_id
          WHERE ro.option_id = opt.id
            AND r.poll_id = '${pollId}'
        ) AS votes
      FROM session.options opt
      WHERE opt.poll_id = '${pollId}'
    ) o
  `);
}

function getExpectedRatings(pollId) {
  validateUuid(pollId);

  return query(`
    SELECT json_build_object(
      'average',
      ROUND(AVG(rating_value), 2),
      'distribution',
      COALESCE(
        (
          SELECT json_agg(row_to_json(d))
          FROM (
            SELECT
              rating_value AS rating,
              COUNT(*) AS count
            FROM response.responses
            WHERE poll_id = '${pollId}'
              AND rating_value IS NOT NULL
            GROUP BY rating_value
          ) d
        ),
        '[]'::json
      )
    )
    FROM response.responses
    WHERE poll_id = '${pollId}'
  `);
}

async function main() {
  if (!HOST_EMAIL || !HOST_PASSWORD) {
    throw new Error(
      'Set TEST_HOST_EMAIL and TEST_HOST_PASSWORD first',
    );
  }

  console.log('\n=== POLL RESULTS INTEGRATION TESTS ===\n');

  const auth = await login();

  const token = auth.accessToken;

  const polls = getHostPolls(auth.user.id);

  assert.ok(
    polls.length > 0,
    'The test host does not own any polls',
  );

  console.log(`Available host polls: ${polls.length}\n`);

  const firstPoll = polls[0];

  await test('IR01: Rejects missing token', async () => {
    const result = await getResults(firstPoll.id);

    assert.equal(result.status, 401);
  });

  await test('IR02: Rejects invalid token', async () => {
    const result = await getResults(
      firstPoll.id,
      'invalid-token',
    );

    assert.equal(result.status, 401);
  });

  await test('IR03: Rejects invalid poll UUID', async () => {
    const result = await getResults(
      'invalid-uuid',
      token,
    );

    assert.equal(result.status, 400);
  });

  await test('IR04: Returns 404 for missing poll', async () => {
    const { randomUUID } = require('node:crypto');

    const result = await getResults(
      randomUUID(),
      token,
    );

    assert.equal(result.status, 404);
  });

  const otherPoll = query(`
    SELECT COALESCE(
      (
        SELECT to_json(p.id)
        FROM session.polls p
        JOIN session.sessions s
          ON s.id = p.session_id
        WHERE s.host_id <> '${validateUuid(auth.user.id)}'
        LIMIT 1
      ),
      'null'::json
    )
  `);

  if (otherPoll) {
    await test('IR05: Rejects another host poll', async () => {
      const result = await getResults(
        otherPoll,
        token,
      );

      assert.equal(result.status, 403);
    });
  } else {
    skip('IR05', 'No other host poll available');
  }

  const types = [
    'SINGLE_CHOICE',
    'MULTIPLE_CHOICE',
    'RATING',
    'SHORT_TEXT',
  ];

  for (const type of types) {
    const poll = polls.find(
      (item) => item.type === type,
    );

    if (!poll) {
      skip(type, 'No matching poll owned by test host');
      continue;
    }

    await test(
      `${type}: Metadata and participation`,
      async () => {
        const expected = getExpectedCounts(poll.id);

        const result = await getResults(
          poll.id,
          token,
        );

        assert.equal(result.status, 200);

        const body = result.body;

        assert.equal(body.pollId, poll.id);
        assert.equal(body.sessionId, poll.session_id);
        assert.equal(body.type, poll.type);
        assert.equal(body.question, poll.question);
        assert.equal(body.status, poll.status);
        assert.equal(body.isQuiz, poll.is_quiz);

        assert.equal(
          body.totalResponses,
          expected.responses,
        );

        assert.equal(
          body.totalParticipants,
          expected.participants,
        );

        assert.equal(
          body.participationRate,
          percentage(
            expected.responses,
            expected.participants,
          ),
        );

        assert.ok(
          Number.isFinite(Date.parse(body.generatedAt)),
        );
      },
    );

    if (
      type === 'SINGLE_CHOICE' ||
      type === 'MULTIPLE_CHOICE'
    ) {
      await test(
        `${type}: Option votes and percentages`,
        async () => {
          const expected = getExpectedOptions(poll.id);

          const result = await getResults(
            poll.id,
            token,
          );

          assert.equal(result.status, 200);

          const body = result.body;

          assert.equal(body.rating, null);

          assert.equal(
            body.options.length,
            expected.length,
          );

          expected.forEach((option, index) => {
            assert.deepEqual(
              body.options[index],
              {
                ...option,
                percentage: percentage(
                  option.votes,
                  body.totalResponses,
                ),
              },
            );

            assert.ok(
              !Object.hasOwn(
                body.options[index],
                'isCorrect',
              ),
            );
          });
        },
      );
    }

    if (type === 'RATING') {
      await test(
        'RATING: Average and complete distribution',
        async () => {
          const expected = getExpectedRatings(poll.id);

          const result = await getResults(
            poll.id,
            token,
          );

          assert.equal(result.status, 200);

          const body = result.body;

          assert.equal(body.options, null);

          assert.equal(
            body.rating.average,
            expected.average,
          );

          assert.equal(
            body.rating.min,
            poll.rating_min,
          );

          assert.equal(
            body.rating.max,
            poll.rating_max,
          );

          assert.equal(
            body.rating.distribution.length,
            poll.rating_max - poll.rating_min + 1,
          );

          for (
            let rating = poll.rating_min;
            rating <= poll.rating_max;
            rating++
          ) {
            const expectedCount =
              expected.distribution.find(
                (item) => item.rating === rating,
              )?.count ?? 0;

            const actual =
              body.rating.distribution.find(
                (item) => item.rating === rating,
              );

            assert.deepEqual(actual, {
              rating,
              count: expectedCount,
              percentage: percentage(
                expectedCount,
                body.totalResponses,
              ),
            });
          }
        },
      );
    }

    if (type === 'SHORT_TEXT') {
      await test(
        'SHORT_TEXT: Raw answers are not exposed',
        async () => {
          const result = await getResults(
            poll.id,
            token,
          );

          assert.equal(result.status, 200);

          assert.equal(result.body.options, null);
          assert.equal(result.body.rating, null);

          assert.ok(
            !Object.hasOwn(result.body, 'answers'),
          );

          assert.ok(
            !Object.hasOwn(result.body, 'textAnswer'),
          );
        },
      );
    }
  }
}

main()
  .catch((error) => {
    failed++;

    console.error('Fatal error:', error.message);
  })
  .finally(() => {
    console.log('\n=== FINAL RESULTS ===');

    console.log(`Passed : ${passed}`);
    console.log(`Failed : ${failed}`);
    console.log(`Skipped: ${skipped}`);
    console.log(`Total  : ${passed + failed + skipped}`);

    if (failed > 0) {
      process.exitCode = 1;
    } else if (skipped > 0) {
      console.log('INCOMPLETE: Some scenarios were skipped');
      process.exitCode = 2;
    } else {
      console.log('ALL TESTS PASSED');
    }
  });