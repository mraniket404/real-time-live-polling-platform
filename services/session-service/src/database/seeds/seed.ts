import 'dotenv/config';

import {
  EntityManager,
  EntityTarget,
  ObjectLiteral,
  DeepPartial,
} from 'typeorm';

import AppDataSource from '../data-source';

import { Session } from '../../sessions/entities/session.entity';
import { Poll } from '../../polls/entities/poll.entity';
import { Option } from '../../options/entities/option.entity';
import { SessionParticipant } from '../../session-participants/entities/session-participant.entity';

import {
  seedSessions,
  seedPolls,
  seedOptions,
  seedParticipants,
} from './session.seed-data';

async function insertSeedRecords<
  T extends ObjectLiteral & { id: string },
>(
  manager: EntityManager,
  entity: EntityTarget<T>,
  records: DeepPartial<T>[],
  label: string,
): Promise<void> {
  const repository = manager.getRepository(entity);

  let inserted = 0;
  let skipped = 0;

  for (const record of records) {
    if (!record.id) {
      throw new Error(`Missing seed ID: ${label}`);
    }

    const existing = await repository
      .createQueryBuilder('seed_record')
      .where('seed_record.id = :id', {
        id: record.id,
      })
      .getOne();

    if (existing) {
      skipped++;
      continue;
    }

    const newRecord = repository.create(record);

    await repository.save(newRecord);

    inserted++;
  }

  console.log(
    `${label}: ${inserted} inserted, ${skipped} skipped`,
  );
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
    process.env.DB_SCHEMA !== 'session'
  ) {
    throw new Error('Unsafe seed database configuration.');
  }

  try {
    await AppDataSource.initialize();

    console.log('Database connection established.');

    await AppDataSource.transaction(async (manager) => {
      await insertSeedRecords(
        manager,
        Session,
        seedSessions,
        'Sessions',
      );

      await insertSeedRecords(
        manager,
        Poll,
        seedPolls,
        'Polls',
      );

      await insertSeedRecords(
        manager,
        Option,
        seedOptions,
        'Options',
      );

      await insertSeedRecords(
        manager,
        SessionParticipant,
        seedParticipants,
        'Session participants',
      );
    });

    console.log('Session seed completed successfully.');
  } finally {
    if (AppDataSource.isInitialized) {
      await AppDataSource.destroy();

      console.log('Database connection closed.');
    }
  }
}

seed().catch((error: unknown) => {
  console.error(
    'Session seed failed:',
    error instanceof Error
      ? error.message
      : 'Unknown error',
  );

  process.exitCode = 1;
});