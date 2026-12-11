
import { Test, TestingModule } from '@nestjs/testing';
import { INestApplication } from '@nestjs/common';
import request from 'supertest';
import { App } from 'supertest/types';
import { DataSource } from 'typeorm';
import { randomUUID } from 'node:crypto';
import * as bcrypt from 'bcrypt';

import { AppModule } from '../src/app.module';
import { configureApp } from '../src/common/configure-app';
import { User } from '../src/users/entities/user.entity';
import { UserRole } from '../src/users/enums/user-role.enum';

describe('Registration API (E2E)', () => {
  let app: INestApplication<App>;
  let dataSource: DataSource;
  let databaseVerified = false;

  const endpoint = '/api/v1/auth/register';

  const runId = randomUUID()
    .replace(/-/g, '')
    .slice(0, 16);

  const emailPrefix = `e2e-registration-${runId}`;

  const password = 'ExamplePassword@123';

  function createRegistrationData() {
    const uniqueId = randomUUID()
      .replace(/-/g, '')
      .slice(0, 16);

    return {
      name: 'E2E Test Participant',
      email: `${emailPrefix}-${uniqueId}@example.com`,
      password,
    };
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
        'Registration E2E tests require the isolated test database',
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

  // REG-E2E-01: Successful registration

  it('REG-E2E-01: should register a participant', async () => {
    const body = createRegistrationData();

    const localPart = body.email.split('@')[0];

    expect(localPart.length).toBeLessThanOrEqual(64);

    const response = await request(app.getHttpServer())
      .post(endpoint)
      .send(body);

    if (response.status !== 201) {
      throw new Error(
        `Registration failed: HTTP ${response.status} - ${response.text}`,
      );
    }

    expect(response.status).toBe(201);

    expect(response.body).toEqual({
      id: expect.any(String),
      name: body.name,
      email: body.email,
      role: UserRole.PARTICIPANT,
    });
  });

  // REG-E2E-02: Database persistence

  it('REG-E2E-02: should persist user in PostgreSQL', async () => {
    const body = createRegistrationData();

    await request(app.getHttpServer())
      .post(endpoint)
      .send(body)
      .expect(201);

    const user = await dataSource
      .getRepository(User)
      .findOne({
        where: {
          email: body.email,
        },
      });

    expect(user).not.toBeNull();

    expect(user?.name).toBe(body.name);

    expect(user?.role).toBe(UserRole.PARTICIPANT);
  });

  // REG-E2E-03: Password hashing

  it('REG-E2E-03: should store a bcrypt password hash', async () => {
    const body = createRegistrationData();

    await request(app.getHttpServer())
      .post(endpoint)
      .send(body)
      .expect(201);

    const user = await dataSource
      .getRepository(User)
      .createQueryBuilder('user')
      .addSelect('user.passwordHash')
      .where('user.email = :email', {
        email: body.email,
      })
      .getOneOrFail();

    expect(user.passwordHash).not.toBe(body.password);

    expect(user.passwordHash).toHaveLength(60);

    expect(bcrypt.getRounds(user.passwordHash)).toBe(12);

    expect(
      await bcrypt.compare(
        body.password,
        user.passwordHash,
      ),
    ).toBe(true);
  });

  // REG-E2E-04: Sensitive data protection

  it('REG-E2E-04: should not expose sensitive fields', async () => {
    const response = await request(app.getHttpServer())
      .post(endpoint)
      .send(createRegistrationData())
      .expect(201);

    expect(response.body).not.toHaveProperty('password');

    expect(response.body).not.toHaveProperty('passwordHash');

    expect(response.body).not.toHaveProperty('password_hash');

    expect(Object.keys(response.body).sort()).toEqual([
      'email',
      'id',
      'name',
      'role',
    ]);
  });

  // REG-E2E-05: Duplicate email

  it('REG-E2E-05: should reject duplicate email', async () => {
    const body = createRegistrationData();

    await request(app.getHttpServer())
      .post(endpoint)
      .send(body)
      .expect(201);

    const response = await request(app.getHttpServer())
      .post(endpoint)
      .send(body)
      .expect(409);

    expect(response.body.statusCode).toBe(409);

    expect(response.body.message).toBe(
      'Email is already registered',
    );
  });

  // REG-E2E-06: Input normalization

  it('REG-E2E-06: should normalize name and email', async () => {
    const body = createRegistrationData();

    const response = await request(app.getHttpServer())
      .post(endpoint)
      .send({
        ...body,
        name: '  E2E Test Participant  ',
        email: `  ${body.email.toUpperCase()}  `,
      })
      .expect(201);

    expect(response.body.name).toBe(
      'E2E Test Participant',
    );

    expect(response.body.email).toBe(body.email);
  });

  // REG-E2E-07: Case-insensitive duplicate email

  it('REG-E2E-07: should reject case-insensitive duplicate email', async () => {
    const body = createRegistrationData();

    await request(app.getHttpServer())
      .post(endpoint)
      .send(body)
      .expect(201);

    await request(app.getHttpServer())
      .post(endpoint)
      .send({
        ...body,
        email: body.email.toUpperCase(),
      })
      .expect(409);
  });

  // REG-E2E-08: Invalid email

  it('REG-E2E-08: should reject invalid email', async () => {
    await request(app.getHttpServer())
      .post(endpoint)
      .send({
        ...createRegistrationData(),
        email: 'invalid-email',
      })
      .expect(400);
  });

  // REG-E2E-09: Empty name

  it('REG-E2E-09: should reject empty name', async () => {
    await request(app.getHttpServer())
      .post(endpoint)
      .send({
        ...createRegistrationData(),
        name: '   ',
      })
      .expect(400);
  });

  // REG-E2E-10: Short password

  it('REG-E2E-10: should reject short password', async () => {
    await request(app.getHttpServer())
      .post(endpoint)
      .send({
        ...createRegistrationData(),
        password: 'short',
      })
      .expect(400);
  });

  // REG-E2E-11: Password byte limit

  it('REG-E2E-11: should reject password exceeding 72 bytes', async () => {
    await request(app.getHttpServer())
      .post(endpoint)
      .send({
        ...createRegistrationData(),
        password: 'a'.repeat(73),
      })
      .expect(400);
  });

  // REG-E2E-12: Unicode password byte limit

  it('REG-E2E-12: should reject oversized Unicode password', async () => {
    const unicodePassword = '\u20AC'.repeat(25);

    expect(
      Buffer.byteLength(unicodePassword, 'utf8'),
    ).toBe(75);

    await request(app.getHttpServer())
      .post(endpoint)
      .send({
        ...createRegistrationData(),
        password: unicodePassword,
      })
      .expect(400);
  });

  // REG-E2E-13 and REG-E2E-14: Role injection

  it.each([
    ['REG-E2E-13', UserRole.ADMIN],
    ['REG-E2E-14', UserRole.HOST],
  ])(
    '%s: should reject %s role injection',
    async (_testId, role) => {
      await request(app.getHttpServer())
        .post(endpoint)
        .send({
          ...createRegistrationData(),
          role,
        })
        .expect(400);
    },
  );

  // REG-E2E-15: Missing password

  it('REG-E2E-15: should reject missing password', async () => {
    const body = createRegistrationData();

    await request(app.getHttpServer())
      .post(endpoint)
      .send({
        name: body.name,
        email: body.email,
      })
      .expect(400);
  });

  // REG-E2E-16: Structured error response

  it('REG-E2E-16: should return structured validation errors', async () => {
    const response = await request(app.getHttpServer())
      .post(endpoint)
      .send({})
      .expect(400);

    expect(response.body).toMatchObject({
      statusCode: 400,
      errorCode: 'BAD_REQUEST',
      message: expect.any(Array),
      timestamp: expect.any(String),
      path: expect.any(String),
      requestId: expect.any(String),
    });
  });
});
