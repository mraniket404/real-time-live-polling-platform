
import { Test, TestingModule } from '@nestjs/testing';
import { INestApplication } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { JwtService } from '@nestjs/jwt';
import request from 'supertest';
import { App } from 'supertest/types';
import { DataSource } from 'typeorm';
import { randomUUID } from 'node:crypto';
import * as bcrypt from 'bcrypt';

import { AppModule } from '../src/app.module';
import { configureApp } from '../src/common/configure-app';
import { User } from '../src/users/entities/user.entity';
import { UserRole } from '../src/users/enums/user-role.enum';

describe('Login API (E2E)', () => {
  let app: INestApplication<App>;
  let dataSource: DataSource;
  let jwtService: JwtService;
  let configService: ConfigService;

  let databaseVerified = false;

  const endpoint = '/api/v1/auth/login';

  const runId = randomUUID()
    .replace(/-/g, '')
    .slice(0, 16);

  const emailPrefix = `e2e-login-${runId}`;

  const password = 'ExamplePassword@123';

  const accounts = {
    admin: {
      name: 'E2E Admin',
      email: `${emailPrefix}-admin@example.com`,
      role: UserRole.ADMIN,
    },
    host: {
      name: 'E2E Host',
      email: `${emailPrefix}-host@example.com`,
      role: UserRole.HOST,
    },
    participant: {
      name: 'E2E Participant',
      email: `${emailPrefix}-participant@example.com`,
      role: UserRole.PARTICIPANT,
    },
  };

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
        'Login E2E tests require the isolated test database',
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
    jwtService = app.get(JwtService);
    configService = app.get(ConfigService);

    const rows = (await dataSource.query(
      'SELECT current_database() AS database',
    )) as { database: string }[];

    if (rows[0]?.database !== 'live_polling_test_db') {
      throw new Error('Unexpected database connection');
    }

    databaseVerified = true;

    const repository = dataSource.getRepository(User);

    const passwordHash = await bcrypt.hash(password, 12);

    for (const account of Object.values(accounts)) {
      const user = repository.create({
        name: account.name,
        email: account.email,
        role: account.role,
        passwordHash,
      });

      await repository.save(user);
    }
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

  // LOGIN-E2E-01: Participant login

  it('LOGIN-E2E-01: should login a participant', async () => {
    const response = await request(app.getHttpServer())
      .post(endpoint)
      .send({
        email: accounts.participant.email,
        password,
      });

    if (response.status !== 200) {
      throw new Error(
        `Login failed: HTTP ${response.status} - ${response.text}`,
      );
    }

    expect(response.status).toBe(200);

    expect(response.body.user.role).toBe(
      UserRole.PARTICIPANT,
    );

    expect(response.body.accessToken).toEqual(
      expect.any(String),
    );
  });

  // LOGIN-E2E-02: Host login

  it('LOGIN-E2E-02: should login a host', async () => {
    const response = await request(app.getHttpServer())
      .post(endpoint)
      .send({
        email: accounts.host.email,
        password,
      })
      .expect(200);

    expect(response.body.user.role).toBe(UserRole.HOST);
  });

  // LOGIN-E2E-03: Admin login

  it('LOGIN-E2E-03: should login an admin', async () => {
    const response = await request(app.getHttpServer())
      .post(endpoint)
      .send({
        email: accounts.admin.email,
        password,
      })
      .expect(200);

    expect(response.body.user.role).toBe(UserRole.ADMIN);
  });

  // LOGIN-E2E-04: Login response contract

  it('LOGIN-E2E-04: should return the expected login response', async () => {
    const response = await request(app.getHttpServer())
      .post(endpoint)
      .send({
        email: accounts.participant.email,
        password,
      })
      .expect(200);

    const expectedTtl = Number(
      configService.getOrThrow<string>(
        'JWT_ACCESS_TOKEN_TTL',
      ),
    );

    expect(response.body).toEqual({
      accessToken: expect.any(String),
      tokenType: 'Bearer',
      expiresIn: expectedTtl,
      user: {
        id: expect.any(String),
        name: accounts.participant.name,
        email: accounts.participant.email,
        role: UserRole.PARTICIPANT,
      },
    });
  });

  // LOGIN-E2E-05: JWT signature and claims

  it('LOGIN-E2E-05: should issue a valid RS256 JWT', async () => {
    const response = await request(app.getHttpServer())
      .post(endpoint)
      .send({
        email: accounts.host.email,
        password,
      })
      .expect(200);

    const token = response.body.accessToken as string;

    const payload = await jwtService.verifyAsync<{
      sub: string;
      role: UserRole;
      iss: string;
      aud: string;
      iat: number;
      exp: number;
    }>(token);

    const header = JSON.parse(
      Buffer.from(
        token.split('.')[0],
        'base64url',
      ).toString('utf8'),
    ) as { alg: string };

    expect(header.alg).toBe('RS256');

    expect(payload.sub).toBe(response.body.user.id);

    expect(payload.role).toBe(UserRole.HOST);

    expect(payload.iss).toBe(
      configService.getOrThrow<string>('JWT_ISSUER'),
    );

    expect(payload.aud).toBe(
      configService.getOrThrow<string>('JWT_AUDIENCE'),
    );

    expect(payload.exp - payload.iat).toBe(
      Number(
        configService.getOrThrow<string>(
          'JWT_ACCESS_TOKEN_TTL',
        ),
      ),
    );
  });

  // LOGIN-E2E-06: Wrong password

  it('LOGIN-E2E-06: should reject incorrect password', async () => {
    const response = await request(app.getHttpServer())
      .post(endpoint)
      .send({
        email: accounts.participant.email,
        password: 'WrongPassword@123',
      })
      .expect(401);

    expect(response.body.message).toBe(
      'Invalid email or password',
    );
  });

  // LOGIN-E2E-07: Unknown email

  it('LOGIN-E2E-07: should reject an unknown email', async () => {
    const response = await request(app.getHttpServer())
      .post(endpoint)
      .send({
        email: `${emailPrefix}-unknown@example.com`,
        password,
      })
      .expect(401);

    expect(response.body.message).toBe(
      'Invalid email or password',
    );
  });

  // LOGIN-E2E-08: Email enumeration protection

  it('LOGIN-E2E-08: should return identical credential error messages', async () => {
    const wrongPassword = await request(
      app.getHttpServer(),
    )
      .post(endpoint)
      .send({
        email: accounts.participant.email,
        password: 'WrongPassword@123',
      })
      .expect(401);

    const unknownEmail = await request(
      app.getHttpServer(),
    )
      .post(endpoint)
      .send({
        email: `${emailPrefix}-unknown@example.com`,
        password,
      })
      .expect(401);

    expect(wrongPassword.body.message).toBe(
      unknownEmail.body.message,
    );

    expect(wrongPassword.body.errorCode).toBe(
      unknownEmail.body.errorCode,
    );
  });

  // LOGIN-E2E-09: Invalid email

  it('LOGIN-E2E-09: should reject invalid email format', async () => {
    await request(app.getHttpServer())
      .post(endpoint)
      .send({
        email: 'invalid-email',
        password,
      })
      .expect(400);
  });

  // LOGIN-E2E-10: Missing password

  it('LOGIN-E2E-10: should reject missing password', async () => {
    await request(app.getHttpServer())
      .post(endpoint)
      .send({
        email: accounts.participant.email,
      })
      .expect(400);
  });

  // LOGIN-E2E-11: Empty password

  it('LOGIN-E2E-11: should reject empty password', async () => {
    await request(app.getHttpServer())
      .post(endpoint)
      .send({
        email: accounts.participant.email,
        password: '',
      })
      .expect(400);
  });

  // LOGIN-E2E-12: Email normalization

  it('LOGIN-E2E-12: should normalize email before login', async () => {
    const response = await request(app.getHttpServer())
      .post(endpoint)
      .send({
        email: `  ${accounts.participant.email.toUpperCase()}  `,
        password,
      })
      .expect(200);

    expect(response.body.user.email).toBe(
      accounts.participant.email,
    );
  });

  // LOGIN-E2E-13: Case-sensitive password

  it('LOGIN-E2E-13: should enforce password case sensitivity', async () => {
    await request(app.getHttpServer())
      .post(endpoint)
      .send({
        email: accounts.participant.email,
        password: password.toLowerCase(),
      })
      .expect(401);
  });

  // LOGIN-E2E-14: ASCII password byte limit

  it('LOGIN-E2E-14: should reject oversized ASCII password', async () => {
    await request(app.getHttpServer())
      .post(endpoint)
      .send({
        email: accounts.participant.email,
        password: 'a'.repeat(73),
      })
      .expect(400);
  });

  // LOGIN-E2E-15: Unicode password byte limit

  it('LOGIN-E2E-15: should reject oversized Unicode password', async () => {
    const unicodePassword = '\u20AC'.repeat(25);

    expect(
      Buffer.byteLength(unicodePassword, 'utf8'),
    ).toBe(75);

    await request(app.getHttpServer())
      .post(endpoint)
      .send({
        email: accounts.participant.email,
        password: unicodePassword,
      })
      .expect(400);
  });

  // LOGIN-E2E-16: Role injection

  it('LOGIN-E2E-16: should reject role injection', async () => {
    await request(app.getHttpServer())
      .post(endpoint)
      .send({
        email: accounts.participant.email,
        password,
        role: UserRole.ADMIN,
      })
      .expect(400);
  });

  // LOGIN-E2E-17: Password whitespace

  it('LOGIN-E2E-17: should not silently trim passwords', async () => {
    await request(app.getHttpServer())
      .post(endpoint)
      .send({
        email: accounts.participant.email,
        password: ` ${password} `,
      })
      .expect(401);
  });

  // LOGIN-E2E-18: Sensitive data protection

  it('LOGIN-E2E-18: should not expose sensitive user fields', async () => {
    const response = await request(app.getHttpServer())
      .post(endpoint)
      .send({
        email: accounts.participant.email,
        password,
      })
      .expect(200);

    expect(response.body).not.toHaveProperty('password');

    expect(response.body).not.toHaveProperty('passwordHash');

    expect(response.body.user).not.toHaveProperty('password');

    expect(response.body.user).not.toHaveProperty('passwordHash');

    expect(response.body.user).not.toHaveProperty('password_hash');

    expect(Object.keys(response.body.user).sort()).toEqual([
      'email',
      'id',
      'name',
      'role',
    ]);
  });
});
