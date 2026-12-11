
import { Test, TestingModule } from '@nestjs/testing';
import { INestApplication } from '@nestjs/common';
import request from 'supertest';
import { App } from 'supertest/types';
import { DataSource } from 'typeorm';
import { randomUUID } from 'node:crypto';

import { AppModule } from '../src/app.module';
import { configureApp } from '../src/common/configure-app';
import { User } from '../src/users/entities/user.entity';
import { UserRole } from '../src/users/enums/user-role.enum';

describe('Concurrent Registration (E2E)', () => {
  let app: INestApplication<App>;
  let dataSource: DataSource;

  let databaseVerified = false;

  const endpoint = '/api/v1/auth/register';

  const runId = randomUUID()
    .replace(/-/g, '')
    .slice(0, 16);

  const emailPrefix = `e2e-concurrency-${runId}`;

  const password = 'ExamplePassword@123';

  function createEmail(suffix: string): string {
    const email =
      `${emailPrefix}-${suffix}@example.com`;

    if (email.split('@')[0].length > 64) {
      throw new Error('Test email exceeds local-part limit');
    }

    return email;
  }

  function createRegistrationData(email: string) {
    return {
      name: 'Concurrent Test User',
      email,
      password,
    };
  }

  function register(email: string) {
    return request(app.getHttpServer())
      .post(endpoint)
      .send(createRegistrationData(email));
  }

  async function countUsers(email: string): Promise<number> {
    return dataSource.getRepository(User).count({
      where: {
        email: email.trim().toLowerCase(),
      },
    });
  }

  function verifyStatuses(
    statuses: number[],
    expectedCreated: number,
    expectedConflicts: number,
  ): void {
    expect(statuses).toHaveLength(
      expectedCreated + expectedConflicts,
    );

    expect(
      statuses.filter((status) => status === 201),
    ).toHaveLength(expectedCreated);

    expect(
      statuses.filter((status) => status === 409),
    ).toHaveLength(expectedConflicts);

    expect(
      statuses.filter(
        (status) => status !== 201 && status !== 409,
      ),
    ).toHaveLength(0);
  }

  beforeAll(async () => {
    if (
      process.env.NODE_ENV !== 'test' ||
      process.env.DB_NAME !== 'live_polling_test_db' ||
      process.env.DB_PORT !== '5433' ||
      process.env.DB_HOST !== '127.0.0.1' ||
      process.env.DB_SCHEMA !== 'auth' ||
      process.env.DB_USERNAME !== 'auth_user'
    ) {
      throw new Error(
        'Concurrency tests require the isolated test database',
      );
    }

    const moduleFixture: TestingModule =
      await Test.createTestingModule({
        imports: [AppModule],
      }).compile();

    app = moduleFixture.createNestApplication();

    configureApp(app);

    await app.init();

    dataSource = app.get(DataSource);

    const rows = (await dataSource.query(
      'SELECT current_database() AS database',
    )) as { database: string }[];

    if (rows[0]?.database !== 'live_polling_test_db') {
      throw new Error('Unexpected database connection');
    }

    databaseVerified = true;
  }, 30000);

  afterAll(async () => {
    try {
      if (databaseVerified && dataSource?.isInitialized) {
        await dataSource
          .getRepository(User)
          .createQueryBuilder()
          .delete()
          .where('email LIKE :prefix', {
            prefix: `${emailPrefix}-%`,
          })
          .execute();
      }
    } finally {
      if (app) {
        await app.close();
      }
    }
  }, 30000);

  // CON-E2E-01: Two concurrent duplicate requests

  it('CON-E2E-01: should allow only one of two duplicate registrations', async () => {
    const email = createEmail('duplicate-two');

    const responses = await Promise.all([
      register(email),
      register(email),
    ]);

    const statuses = responses.map(
      (response) => response.status,
    );

    verifyStatuses(statuses, 1, 1);

    expect(await countUsers(email)).toBe(1);

    const conflict = responses.find(
      (response) => response.status === 409,
    );

    expect(conflict?.body.message).toBe(
      'Email is already registered',
    );
  }, 30000);

  // CON-E2E-02: Ten concurrent duplicate requests

  it('CON-E2E-02: should prevent duplicate accounts under ten concurrent requests', async () => {
    const email = createEmail('duplicate-ten');

    const responses = await Promise.all(
      Array.from(
        { length: 10 },
        () => register(email),
      ),
    );

    const statuses = responses.map(
      (response) => response.status,
    );

    verifyStatuses(statuses, 1, 9);

    expect(await countUsers(email)).toBe(1);

    for (const response of responses) {
      if (response.status === 409) {
        expect(response.body.message).toBe(
          'Email is already registered',
        );
      }

      if (response.status === 201) {
        expect(response.body.role).toBe(
          UserRole.PARTICIPANT,
        );
      }
    }
  }, 30000);

  // CON-E2E-03: Independent concurrent registrations

  it('CON-E2E-03: should register ten different users concurrently', async () => {
    const emails = Array.from(
      { length: 10 },
      (_, index) => createEmail(`unique-${index}`),
    );

    const responses = await Promise.all(
      emails.map((email) => register(email)),
    );

    const statuses = responses.map(
      (response) => response.status,
    );

    verifyStatuses(statuses, 10, 0);

    const userIds = responses.map(
      (response) => response.body.id as string,
    );

    expect(new Set(userIds).size).toBe(10);

    for (const email of emails) {
      expect(await countUsers(email)).toBe(1);
    }

    for (const response of responses) {
      expect(response.body.role).toBe(
        UserRole.PARTICIPANT,
      );
    }
  }, 30000);

  // CON-E2E-04: Case-insensitive concurrent duplicates

  it('CON-E2E-04: should prevent duplicates after email normalization', async () => {
    const email = createEmail('mixed-case');

    const variants = [
      email,
      email.toUpperCase(),
      ` ${email} `,
      ` ${email.toUpperCase()} `,
      email.toLowerCase(),
      email.replace('example.com', 'EXAMPLE.COM'),
    ];

    const responses = await Promise.all(
      variants.map((variant) => register(variant)),
    );

    const statuses = responses.map(
      (response) => response.status,
    );

    verifyStatuses(statuses, 1, 5);

    expect(await countUsers(email)).toBe(1);

    const created = responses.find(
      (response) => response.status === 201,
    );

    expect(created?.body.email).toBe(email);
  }, 30000);

  // CON-E2E-05: Existing account protection

  it('CON-E2E-05: should reject concurrent requests for an existing email', async () => {
    const email = createEmail('existing');

    await register(email).expect(201);

    const responses = await Promise.all(
      Array.from(
        { length: 5 },
        () => register(email),
      ),
    );

    const statuses = responses.map(
      (response) => response.status,
    );

    verifyStatuses(statuses, 0, 5);

    expect(await countUsers(email)).toBe(1);
  }, 30000);

  // CON-E2E-06: Concurrent privilege escalation attempts

  it('CON-E2E-06: should reject concurrent role injection attempts', async () => {
    const attempts = [
      {
        email: createEmail('inject-admin-1'),
        role: UserRole.ADMIN,
      },
      {
        email: createEmail('inject-host-1'),
        role: UserRole.HOST,
      },
      {
        email: createEmail('inject-admin-2'),
        role: UserRole.ADMIN,
      },
      {
        email: createEmail('inject-host-2'),
        role: UserRole.HOST,
      },
    ];

    const responses = await Promise.all(
      attempts.map((attempt) =>
        request(app.getHttpServer())
          .post(endpoint)
          .send({
            ...createRegistrationData(attempt.email),
            role: attempt.role,
          }),
      ),
    );

    expect(
      responses.map((response) => response.status),
    ).toEqual([400, 400, 400, 400]);

    for (const attempt of attempts) {
      expect(
        await countUsers(attempt.email),
      ).toBe(0);
    }
  }, 30000);

  // CON-E2E-07: Database integrity

  it('CON-E2E-07: should preserve database integrity during concurrent registration', async () => {
    const email = createEmail('integrity');

    const responses = await Promise.all(
      Array.from(
        { length: 5 },
        () => register(email),
      ),
    );

    verifyStatuses(
      responses.map((response) => response.status),
      1,
      4,
    );

    const users = await dataSource
      .getRepository(User)
      .createQueryBuilder('user')
      .addSelect('user.passwordHash')
      .where('user.email = :email', {
        email,
      })
      .getMany();

    expect(users).toHaveLength(1);

    expect(users[0].role).toBe(
      UserRole.PARTICIPANT,
    );

    expect(users[0].passwordHash).toHaveLength(60);

    expect(users[0].passwordHash).not.toBe(password);

    const duplicates = (await dataSource.query(
      `
        SELECT LOWER(email) AS normalized_email,
               COUNT(*)::integer AS count
        FROM auth.users
        WHERE email LIKE $1
        GROUP BY LOWER(email)
        HAVING COUNT(*) > 1
      `,
      [`${emailPrefix}-%`],
    )) as {
      normalized_email: string;
      count: number;
    }[];

    expect(duplicates).toHaveLength(0);
  }, 30000);

  // CON-E2E-08: Registration regression

  it('CON-E2E-08: should continue accepting registrations after concurrent requests', async () => {
    const email = createEmail('regression');

    const response = await register(email)
      .expect(201);

    expect(response.body.email).toBe(email);

    expect(response.body.role).toBe(
      UserRole.PARTICIPANT,
    );

    expect(await countUsers(email)).toBe(1);
  }, 30000);
});
