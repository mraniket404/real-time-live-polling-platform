import 'dotenv/config';

import AppDataSource from '../data-source';

import { Response } from '../../responses/entities/response.entity';
import { ResponseOption } from '../../response-options/entities/response-option.entity';

import { seedAnswers } from './response.seed-data';

interface PollTiming {
  opened_at: Date | null;
  closed_at: Date | null;
}

async function seed(): Promise<void> {
  if (
    process.env.NODE_ENV !== 'development' ||
    process.env.SEED_ENABLED !== 'true'
  ) {
    throw new Error(
      'Seeding is allowed only in an explicitly enabled development environment.',
    );
  }

  if (
    !['live_polling_db', 'live_polling_test_db'].includes(
      process.env.DB_NAME ?? '',
    ) ||
    !['127.0.0.1', 'localhost'].includes(
      process.env.DB_HOST ?? '',
    ) ||
    process.env.DB_SCHEMA !== 'response'
  ) {
    throw new Error('Unsafe seed database configuration.');
  }

  try {
    await AppDataSource.initialize();

    console.log('Database connection established.');

    let inserted = 0;
    let skipped = 0;
    let insertedOptions = 0;

    await AppDataSource.transaction(async (manager) => {
      const responseRepository =
        manager.getRepository(Response);

      const optionRepository =
        manager.getRepository(ResponseOption);

      for (const answer of seedAnswers) {
        const existing =
          await responseRepository.findOneBy({
            id: answer.id,
          });

        if (existing) {
          if (
            existing.eventId !== answer.eventId ||
            existing.pollId !== answer.pollId ||
            existing.participantId !== answer.participantId
          ) {
            throw new Error(
              `Seed response identity conflict: ${answer.id}`,
            );
          }

          skipped++;
          continue;
        }

        const pollRows: PollTiming[] =
          await manager.query(
            `
              SELECT opened_at, closed_at
              FROM session.polls
              WHERE id = $1
            `,
            [answer.pollId],
          );

        const poll = pollRows[0];

        if (!poll?.opened_at) {
          throw new Error(
            `Poll missing or not opened: ${answer.pollId}`,
          );
        }

        const submittedAt = new Date(
          new Date(poll.opened_at).getTime() +
            answer.responseDelaySeconds * 1000,
        );

        if (
          poll.closed_at &&
          submittedAt >= new Date(poll.closed_at)
        ) {
          throw new Error(
            `Invalid submission time: ${answer.id}`,
          );
        }

        if (submittedAt > new Date()) {
          throw new Error(
            `Submission time is in the future: ${answer.id}`,
          );
        }

        await responseRepository.insert({
          id: answer.id,
          eventId: answer.eventId,
          pollId: answer.pollId,
          participantId: answer.participantId,
          textAnswer: answer.textAnswer,
          ratingValue: answer.ratingValue,
          score: answer.score,
          submittedAt,
        });

        for (const optionId of answer.optionIds) {
          await optionRepository.insert({
            responseId: answer.id,
            optionId,
          });

          insertedOptions++;
        }

        inserted++;
      }
    });

    console.log('\nResponse seed completed successfully.');
    console.log(`Responses inserted: ${inserted}`);
    console.log(`Responses skipped: ${skipped}`);
    console.log(`Response options inserted: ${insertedOptions}`);
  } finally {
    if (AppDataSource.isInitialized) {
      await AppDataSource.destroy();

      console.log('Database connection closed.');
    }
  }
}

seed().catch((error: unknown) => {
  console.error(
    'Response seed failed:',
    error instanceof Error
      ? error.message
      : 'Unknown error',
  );

  process.exitCode = 1;
});