
import {
  Controller,
  Get,
  INestApplication,
  UseGuards,
} from '@nestjs/common';

import { Test, TestingModule } from '@nestjs/testing';
import request from 'supertest';
import { App } from 'supertest/types';
import { DataSource } from 'typeorm';
import { randomUUID } from 'node:crypto';
import * as bcrypt from 'bcrypt';

import { AppModule } from '../src/app.module';
import { configureApp } from '../src/common/configure-app';

import { JwtAuthGuard } from '../src/auth/guards/jwt-auth.guard';
import { RolesGuard } from '../src/auth/guards/roles.guard';
import { Roles } from '../src/auth/decorators/roles.decorator';

import { User } from '../src/users/entities/user.entity';
import { UserRole } from '../src/users/enums/user-role.enum';

// Test-only controller.
// This controller is not registered in production AppModule.

@Controller('rbac-test')
@UseGuards(JwtAuthGuard, RolesGuard)
class RbacTestController {
  @Get('admin')
  @Roles(UserRole.ADMIN)
  adminOnly() {
    return {
      access: 'ADMIN',
    };
  }

  @Get('host')
  @Roles(UserRole.HOST)
  hostOnly() {
    return {
      access: 'HOST',
    };
  }

  @Get('participant')
  @Roles(UserRole.PARTICIPANT)
  participantOnly() {
    return {
      access: 'PARTICIPANT',
    };
  }

  @Get('shared')
  @Roles(UserRole.ADMIN, UserRole.HOST)
  sharedAccess() {
    return {
      access: 'SHARED',
    };
  }

  @Get('authenticated')
  authenticatedAccess() {
    return {
      access: 'AUTHENTICATED',
    };
  }
}

describe('RBAC Authorization (E2E)', () => {
  let app: INestApplication<App>;
  let dataSource: DataSource;

  let databaseVerified = false;

  const tokens = {} as Record<UserRole, string>;

  const endpoint = '/api/v1/rbac-test';

  const loginEndpoint = '/api/v1/auth/login';

  const runId = randomUUID()
    .replace(/-/g, '')
    .slice(0, 16);

  const emailPrefix = `e2e-rbac-${runId}`;

  const password = 'ExamplePassword@123';

  const roles = [
    UserRole.ADMIN,
    UserRole.HOST,
    UserRole.PARTICIPANT,
  ];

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
        'RBAC E2E tests require the isolated test database',
      );
    }

    const moduleFixture: TestingModule =
      await Test.createTestingModule({
        imports: [AppModule],
        controllers: [RbacTestController],
        providers: [JwtAuthGuard, RolesGuard],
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

    const repository = dataSource.getRepository(User);

    const passwordHash = await bcrypt.hash(
      password,
      12,
    );

    for (const role of roles) {
      const user = repository.create({
        name: `E2E ${role}`,
        email: `${emailPrefix}-${role.toLowerCase()}@example.com`,
        role,
        passwordHash,
      });

      await repository.save(user);

      const response = await request(
        app.getHttpServer(),
      )
        .post(loginEndpoint)
        .send({
          email: user.email,
          password,
        })
        .expect(200);

      tokens[role] = response.body.accessToken as string;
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

  // RBAC-E2E-01

  it('RBAC-E2E-01: should allow ADMIN on admin endpoint', async () => {
    const response = await request(app.getHttpServer())
      .get(`${endpoint}/admin`)
      .set(
        'Authorization',
        `Bearer ${tokens[UserRole.ADMIN]}`,
      )
      .expect(200);

    expect(response.body.access).toBe('ADMIN');
  });

  // RBAC-E2E-02

  it('RBAC-E2E-02: should reject HOST on admin endpoint', async () => {
    await request(app.getHttpServer())
      .get(`${endpoint}/admin`)
      .set(
        'Authorization',
        `Bearer ${tokens[UserRole.HOST]}`,
      )
      .expect(403);
  });

  // RBAC-E2E-03

  it('RBAC-E2E-03: should reject PARTICIPANT on admin endpoint', async () => {
    await request(app.getHttpServer())
      .get(`${endpoint}/admin`)
      .set(
        'Authorization',
        `Bearer ${tokens[UserRole.PARTICIPANT]}`,
      )
      .expect(403);
  });

  // RBAC-E2E-04

  it('RBAC-E2E-04: should allow HOST on host endpoint', async () => {
    const response = await request(app.getHttpServer())
      .get(`${endpoint}/host`)
      .set(
        'Authorization',
        `Bearer ${tokens[UserRole.HOST]}`,
      )
      .expect(200);

    expect(response.body.access).toBe('HOST');
  });

  // RBAC-E2E-05

  it('RBAC-E2E-05: should reject ADMIN on host-only endpoint', async () => {
    await request(app.getHttpServer())
      .get(`${endpoint}/host`)
      .set(
        'Authorization',
        `Bearer ${tokens[UserRole.ADMIN]}`,
      )
      .expect(403);
  });

  // RBAC-E2E-06

  it('RBAC-E2E-06: should reject PARTICIPANT on host endpoint', async () => {
    await request(app.getHttpServer())
      .get(`${endpoint}/host`)
      .set(
        'Authorization',
        `Bearer ${tokens[UserRole.PARTICIPANT]}`,
      )
      .expect(403);
  });

  // RBAC-E2E-07

  it('RBAC-E2E-07: should allow PARTICIPANT on participant endpoint', async () => {
    const response = await request(app.getHttpServer())
      .get(`${endpoint}/participant`)
      .set(
        'Authorization',
        `Bearer ${tokens[UserRole.PARTICIPANT]}`,
      )
      .expect(200);

    expect(response.body.access).toBe('PARTICIPANT');
  });

  // RBAC-E2E-08

  it('RBAC-E2E-08: should reject ADMIN on participant-only endpoint', async () => {
    await request(app.getHttpServer())
      .get(`${endpoint}/participant`)
      .set(
        'Authorization',
        `Bearer ${tokens[UserRole.ADMIN]}`,
      )
      .expect(403);
  });

  // RBAC-E2E-09

  it('RBAC-E2E-09: should reject HOST on participant-only endpoint', async () => {
    await request(app.getHttpServer())
      .get(`${endpoint}/participant`)
      .set(
        'Authorization',
        `Bearer ${tokens[UserRole.HOST]}`,
      )
      .expect(403);
  });

  // RBAC-E2E-10

  it('RBAC-E2E-10: should allow ADMIN on shared endpoint', async () => {
    await request(app.getHttpServer())
      .get(`${endpoint}/shared`)
      .set(
        'Authorization',
        `Bearer ${tokens[UserRole.ADMIN]}`,
      )
      .expect(200);
  });

  // RBAC-E2E-11

  it('RBAC-E2E-11: should allow HOST on shared endpoint', async () => {
    await request(app.getHttpServer())
      .get(`${endpoint}/shared`)
      .set(
        'Authorization',
        `Bearer ${tokens[UserRole.HOST]}`,
      )
      .expect(200);
  });

  // RBAC-E2E-12

  it('RBAC-E2E-12: should reject PARTICIPANT on shared endpoint', async () => {
    await request(app.getHttpServer())
      .get(`${endpoint}/shared`)
      .set(
        'Authorization',
        `Bearer ${tokens[UserRole.PARTICIPANT]}`,
      )
      .expect(403);
  });

  // RBAC-E2E-13 to RBAC-E2E-15

  it.each([
    ['RBAC-E2E-13', UserRole.ADMIN],
    ['RBAC-E2E-14', UserRole.HOST],
    ['RBAC-E2E-15', UserRole.PARTICIPANT],
  ] as const)(
    '%s: should allow authenticated %s without role restriction',
    async (_testId, role) => {
      const response = await request(
        app.getHttpServer(),
      )
        .get(`${endpoint}/authenticated`)
        .set(
          'Authorization',
          `Bearer ${tokens[role]}`,
        )
        .expect(200);

      expect(response.body.access).toBe(
        'AUTHENTICATED',
      );
    },
  );

  // RBAC-E2E-16 to RBAC-E2E-20

  it.each([
    ['RBAC-E2E-16', 'admin'],
    ['RBAC-E2E-17', 'host'],
    ['RBAC-E2E-18', 'participant'],
    ['RBAC-E2E-19', 'shared'],
    ['RBAC-E2E-20', 'authenticated'],
  ])(
    '%s: should reject unauthenticated access to %s',
    async (_testId, route) => {
      await request(app.getHttpServer())
        .get(`${endpoint}/${route}`)
        .expect(401);
    },
  );

  // RBAC-E2E-21

  it('RBAC-E2E-21: should reject invalid JWT', async () => {
    await request(app.getHttpServer())
      .get(`${endpoint}/admin`)
      .set(
        'Authorization',
        'Bearer invalid-token',
      )
      .expect(401);
  });

  // RBAC-E2E-22

  it('RBAC-E2E-22: should reject privilege escalation through token tampering', async () => {
    const token = tokens[UserRole.PARTICIPANT];

    const [header, payload, signature] =
      token.split('.');

    const decodedPayload = JSON.parse(
      Buffer.from(payload, 'base64url').toString('utf8'),
    ) as Record<string, unknown>;

    decodedPayload.role = UserRole.ADMIN;

    const modifiedPayload = Buffer.from(
      JSON.stringify(decodedPayload),
    ).toString('base64url');

    const tamperedToken =
      `${header}.${modifiedPayload}.${signature}`;

    await request(app.getHttpServer())
      .get(`${endpoint}/admin`)
      .set(
        'Authorization',
        `Bearer ${tamperedToken}`,
      )
      .expect(401);
  });

  // RBAC-E2E-23

  it('RBAC-E2E-23: should return structured forbidden error', async () => {
    const response = await request(app.getHttpServer())
      .get(`${endpoint}/admin`)
      .set(
        'Authorization',
        `Bearer ${tokens[UserRole.PARTICIPANT]}`,
      )
      .expect(403);

    expect(response.body).toMatchObject({
      statusCode: 403,
      errorCode: 'FORBIDDEN',
      message: expect.any(String),
      timestamp: expect.any(String),
      path: expect.any(String),
      requestId: expect.any(String),
    });
  });

  // RBAC-E2E-24

  it('RBAC-E2E-24: should return structured unauthorized error', async () => {
    const response = await request(app.getHttpServer())
      .get(`${endpoint}/admin`)
      .expect(401);

    expect(response.body).toMatchObject({
      statusCode: 401,
      errorCode: 'UNAUTHORIZED',
      message: expect.any(String),
      timestamp: expect.any(String),
      path: expect.any(String),
      requestId: expect.any(String),
    });
  });
});
