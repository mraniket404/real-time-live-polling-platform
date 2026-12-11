
import { Test, TestingModule } from '@nestjs/testing';
import { INestApplication } from '@nestjs/common';
import request from 'supertest';
import { App } from 'supertest/types';
import { DataSource } from 'typeorm';
import { randomUUID } from 'node:crypto';
import { setTimeout as delay } from 'node:timers/promises';

import { AppModule } from '../src/app.module';
import { configureApp } from '../src/common/configure-app';

describe('Rate Limiting (E2E)', () => {
  let app: INestApplication<App>;

  const loginEndpoint = '/api/v1/auth/login';
  const registerEndpoint = '/api/v1/auth/register';

  const testEnvironment = {
    RATE_LIMIT_TTL: '10000',
    RATE_LIMIT_MAX: '100',
    AUTH_LOGIN_RATE_LIMIT: '5',
    AUTH_REGISTER_RATE_LIMIT: '5',
  };

  const originalEnvironment: Record<
    string,
    string | undefined
  > = {};

  const runId = randomUUID()
    .replace(/-/g, '')
    .slice(0, 16);

  const loginBody = {
    email: `e2e-rate-${runId}@example.com`,
    password: 'ExamplePassword@123',
  };

  const invalidRegistrationBody = {
    name: '',
    email: 'invalid-email',
    password: 'short',
  };

  async function createTestApp(): Promise<
    INestApplication<App>
  > {
    const moduleFixture: TestingModule =
      await Test.createTestingModule({
        imports: [AppModule],
      }).compile();

    const testApp =
      moduleFixture.createNestApplication<INestApplication<App>>();

    try {
      configureApp(testApp);

      await testApp.init();

      const dataSource = testApp.get(DataSource);

      const rows = (await dataSource.query(
        'SELECT current_database() AS database',
      )) as { database: string }[];

      if (rows[0]?.database !== 'live_polling_test_db') {
        throw new Error('Unexpected database connection');
      }

      return testApp;
    } catch (error) {
      await testApp.close();
      throw error;
    }
  }

  function login() {
    return request(app.getHttpServer())
      .post(loginEndpoint)
      .send(loginBody);
  }

  function register() {
    return request(app.getHttpServer())
      .post(registerEndpoint)
      .send(invalidRegistrationBody);
  }

  async function exhaustLoginLimit(): Promise<void> {
    for (let index = 0; index < 5; index++) {
      await login().expect(401);
    }
  }

  async function exhaustRegistrationLimit(): Promise<void> {
    for (let index = 0; index < 5; index++) {
      await register().expect(400);
    }
  }

  beforeAll(() => {
    if (
      process.env.NODE_ENV !== 'test' ||
      process.env.DB_NAME !== 'live_polling_test_db' ||
      process.env.DB_PORT !== '5433' ||
      process.env.DB_HOST !== '127.0.0.1' ||
      process.env.DB_SCHEMA !== 'auth' ||
      process.env.DB_USERNAME !== 'auth_user'
    ) {
      throw new Error(
        'Rate limiting tests require the isolated test database',
      );
    }

    for (const [key, value] of Object.entries(
      testEnvironment,
    )) {
      originalEnvironment[key] = process.env[key];

      process.env[key] = value;
    }
  });

  beforeEach(async () => {
    app = await createTestApp();
  }, 30000);

  afterEach(async () => {
    if (app) {
      await app.close();
    }
  }, 30000);

  afterAll(() => {
    for (const [key, value] of Object.entries(
      originalEnvironment,
    )) {
      if (value === undefined) {
        delete process.env[key];
      } else {
        process.env[key] = value;
      }
    }
  });

  // RATE-E2E-01: Allowed login requests

  it('RATE-E2E-01: should allow first five login attempts', async () => {
    await exhaustLoginLimit();
  }, 30000);

  // RATE-E2E-02: Login limit enforcement

  it('RATE-E2E-02: should reject sixth login attempt', async () => {
    await exhaustLoginLimit();

    await login().expect(429);
  }, 30000);

  // RATE-E2E-03: Allowed registration requests

  it('RATE-E2E-03: should allow first five registration attempts', async () => {
    await exhaustRegistrationLimit();
  }, 30000);

  // RATE-E2E-04: Registration limit enforcement

  it('RATE-E2E-04: should reject sixth registration attempt', async () => {
    await exhaustRegistrationLimit();

    await register().expect(429);
  }, 30000);

  // RATE-E2E-05: Structured error response

  it('RATE-E2E-05: should return structured rate limit error', async () => {
    await exhaustLoginLimit();

    const response = await login().expect(429);

    expect(response.body).toMatchObject({
      statusCode: 429,
      errorCode: 'TOO_MANY_REQUESTS',
      message: expect.any(String),
      timestamp: expect.any(String),
      path: expect.any(String),
      requestId: expect.any(String),
    });
  }, 30000);

  // RATE-E2E-06: Liveness availability

  it('RATE-E2E-06: should keep liveness available during rate limiting', async () => {
    await exhaustLoginLimit();
    await login().expect(429);

    const response = await request(app.getHttpServer())
      .get('/health/live')
      .expect(200);

    expect(response.body.status).toBe('ok');
  }, 30000);

  // RATE-E2E-07: Readiness availability

  it('RATE-E2E-07: should keep readiness available during rate limiting', async () => {
    await exhaustRegistrationLimit();
    await register().expect(429);

    const response = await request(app.getHttpServer())
      .get('/health/ready')
      .expect(200);

    expect(response.body.status).toBe('ok');

    expect(response.body.details.database.status).toBe(
      'up',
    );
  }, 30000);

  // RATE-E2E-08: Independent endpoint limits

  it('RATE-E2E-08: should keep other endpoint limits independent', async () => {
    await exhaustLoginLimit();
    await login().expect(429);

    // Registration must still have its own limit.
    await register().expect(400);

    // General API must remain available.
    await request(app.getHttpServer())
      .get('/api/v1')
      .expect(200);
  }, 30000);

  // RATE-E2E-09: Login cooldown

  it('RATE-E2E-09: should allow login after cooldown', async () => {
    await exhaustLoginLimit();
    await login().expect(429);

    await delay(11000);

    await login().expect(401);
  }, 30000);

  // RATE-E2E-10: Registration cooldown

  it('RATE-E2E-10: should allow registration after cooldown', async () => {
    await exhaustRegistrationLimit();
    await register().expect(429);

    await delay(11000);

    await register().expect(400);
  }, 30000);
});
