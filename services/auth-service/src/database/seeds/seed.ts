import 'dotenv/config';
import * as bcrypt from 'bcrypt';

import AppDataSource from '../data-source';
import { User } from '../../users/entities/user.entity';
import { seedUsers } from './users.seed-data';

async function seed(): Promise<void> {
  if (
    process.env.NODE_ENV !== 'development' ||
    process.env.SEED_ENABLED !== 'true'
  ) {
    throw new Error(
      'Seeding is allowed only in an explicitly enabled development environment.',
    );
  }

  const databaseName = process.env.DB_NAME;
  const databaseHost = process.env.DB_HOST;

  if (
    !['live_polling_db', 'live_polling_test_db'].includes(
      databaseName ?? '',
    ) ||
    !['127.0.0.1', 'localhost'].includes(
      databaseHost ?? '',
    )
  ) {
    throw new Error('Unsafe seed database configuration.');
  }

  const password = process.env.SEED_PASSWORD;

  if (
    !password ||
    password.length < 12 ||
    Buffer.byteLength(password, 'utf8') > 72
  ) {
    throw new Error(
      'SEED_PASSWORD must contain at least 12 characters and at most 72 bytes.',
    );
  }

  try {
    await AppDataSource.initialize();

    console.log('Database connection established.');

    let insertedCount = 0;
    let skippedCount = 0;

    await AppDataSource.transaction(async (manager) => {
      const userRepository = manager.getRepository(User);

      for (const seedUser of seedUsers) {
        const existingById = await userRepository.findOneBy({
          id: seedUser.id,
        });

        const existingByEmail = await userRepository.findOneBy({
          email: seedUser.email,
        });

        if (existingById || existingByEmail) {
          if (
            existingById?.id !== existingByEmail?.id ||
            existingById?.email !== seedUser.email ||
            existingById?.role !== seedUser.role
          ) {
            throw new Error(
              `Seed identity conflict: ${seedUser.email}`,
            );
          }

          skippedCount++;
          console.log(`Skipped: ${seedUser.email}`);
          continue;
        }

        const passwordHash = await bcrypt.hash(password, 12);

        const user = userRepository.create({
          id: seedUser.id,
          name: seedUser.name,
          email: seedUser.email,
          passwordHash,
          role: seedUser.role,
        });

        await userRepository.insert(user);

        insertedCount++;

        console.log(`Prepared: ${seedUser.email}`);
      }
    });

    console.log('\nAuth seed completed successfully.');
    console.log(`Inserted: ${insertedCount}`);
    console.log(`Skipped: ${skippedCount}`);
    console.log(`Total seed users: ${seedUsers.length}`);
  } finally {
    if (AppDataSource.isInitialized) {
      await AppDataSource.destroy();
      console.log('Database connection closed.');
    }
  }
}

seed().catch((error: unknown) => {
  console.error(
    'Auth seed failed:',
    error instanceof Error ? error.message : 'Unknown error',
  );

  process.exitCode = 1;
});