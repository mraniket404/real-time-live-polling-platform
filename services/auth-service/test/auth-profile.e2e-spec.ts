
import { Test, TestingModule } from '@nestjs/testing';
import { INestApplication } from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import request from 'supertest';
import { App } from 'supertest/types';
import { DataSource } from 'typeorm';
import { randomUUID, generateKeyPairSync } from 'node:crypto';
import * as bcrypt from 'bcrypt';

import { AppModule } from '../src/app.module';
import { configureApp } from '../src/common/configure-app';
import { User } from '../src/users/entities/user.entity';
import { UserRole } from '../src/users/enums/user-role.enum';

describe('JWT and Profile API (E2E)', () => {
  let app: INestApplication<App>;
  let dataSource: DataSource;
  let jwtService: JwtService;

  let databaseVerified = false;

  let participant: User;
  let host: User;
  let admin: User;

  let participantToken: string;
  let hostToken: string;
  let adminToken: string;

  const endpoint = '/api/v1/auth/me';
  const loginEndpoint = '/api/v1/auth/login';

  const runId = randomUUID()
    .replace(/-/g, '')
    .slice(0, 16);

  const emailPrefix = `e2e-profile-${runId}`;

  const password = 'ExamplePassword@123';

  async function createUser(
    suffix: string,
    role: UserRole,
  ): Promise<User> {
    const repository = dataSource.getRepository(User);

    const passwordHash = await bcrypt.hash(password, 12);

    const user = repository.create({
      name: `E2E ${suffix}`,
      email: `${emailPrefix}-${suffix}@example.com`,
      passwordHash,
      role,
    });

    return repository.save(user);
  }

  async function login(user: User): Promise<string> {
    const response = await request(app.getHttpServer())
      .post(loginEndpoint)
      .send({
        email: user.email,
        password,
      })
      .expect(200);

    return response.body.accessToken as string;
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
        'Profile E2E tests require the isolated test database',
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

    const rows = (await dataSource.query(
      'SELECT current_database() AS database',
    )) as { database: string }[];

    if (rows[0]?.database !== 'live_polling_test_db') {
      throw new Error('Unexpected database connection');
    }

    databaseVerified = true;

    participant = await createUser(
      'participant',
      UserRole.PARTICIPANT,
    );

    host = await createUser(
      'host',
      UserRole.HOST,
    );

    admin = await createUser(
      'admin',
      UserRole.ADMIN,
    );

    participantToken = await login(participant);
    hostToken = await login(host);
    adminToken = await login(admin);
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

  // PROFILE-E2E-01: Participant profile

  it('PROFILE-E2E-01: should return participant profile', async () => {
    const response = await request(app.getHttpServer())
      .get(endpoint)
      .set('Authorization', `Bearer ${participantToken}`)
      .expect(200);

    expect(response.body).toEqual({
      id: participant.id,
      name: participant.name,
      email: participant.email,
      role: UserRole.PARTICIPANT,
    });
  });

  // PROFILE-E2E-02: Host profile

  it('PROFILE-E2E-02: should return host profile', async () => {
    const response = await request(app.getHttpServer())
      .get(endpoint)
      .set('Authorization', `Bearer ${hostToken}`)
      .expect(200);

    expect(response.body.id).toBe(host.id);
    expect(response.body.role).toBe(UserRole.HOST);
  });

  // PROFILE-E2E-03: Admin profile

  it('PROFILE-E2E-03: should return admin profile', async () => {
    const response = await request(app.getHttpServer())
      .get(endpoint)
      .set('Authorization', `Bearer ${adminToken}`)
      .expect(200);

    expect(response.body.id).toBe(admin.id);
    expect(response.body.role).toBe(UserRole.ADMIN);
  });

  // PROFILE-E2E-04: Sensitive data protection

  it('PROFILE-E2E-04: should not expose sensitive fields', async () => {
    const response = await request(app.getHttpServer())
      .get(endpoint)
      .set('Authorization', `Bearer ${participantToken}`)
      .expect(200);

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

  // PROFILE-E2E-05: Missing token

  it('PROFILE-E2E-05: should reject missing JWT', async () => {
    await request(app.getHttpServer())
      .get(endpoint)
      .expect(401);
  });

  // PROFILE-E2E-06: Malformed token

  it('PROFILE-E2E-06: should reject malformed JWT', async () => {
    await request(app.getHttpServer())
      .get(endpoint)
      .set('Authorization', 'Bearer invalid-token')
      .expect(401);
  });

  // PROFILE-E2E-07: Invalid authorization scheme

  it('PROFILE-E2E-07: should reject Basic authorization', async () => {
    await request(app.getHttpServer())
      .get(endpoint)
      .set('Authorization', `Basic ${participantToken}`)
      .expect(401);
  });

  // PROFILE-E2E-08: Tampered role claim

  it('PROFILE-E2E-08: should reject modified role claim', async () => {
    const [header, payload, signature] =
      participantToken.split('.');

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
      .get(endpoint)
      .set('Authorization', `Bearer ${tamperedToken}`)
      .expect(401);
  });

  // PROFILE-E2E-09: Modified signature

  it('PROFILE-E2E-09: should reject modified signature', async () => {
    const [header, payload, signature] =
      participantToken.split('.');

    const signatureBytes = Buffer.from(
      signature,
      'base64url',
    );

    signatureBytes[0] ^= 1;

    const modifiedSignature =
      signatureBytes.toString('base64url');

    const tamperedToken =
      `${header}.${payload}.${modifiedSignature}`;

    await request(app.getHttpServer())
      .get(endpoint)
      .set('Authorization', `Bearer ${tamperedToken}`)
      .expect(401);
  });

  // PROFILE-E2E-10: Missing signature

  it('PROFILE-E2E-10: should reject unsigned token', async () => {
    const [header, payload] =
      participantToken.split('.');

    await request(app.getHttpServer())
      .get(endpoint)
      .set(
        'Authorization',
        `Bearer ${header}.${payload}.`,
      )
      .expect(401);
  });

  // PROFILE-E2E-11: Expired token

  it('PROFILE-E2E-11: should reject expired JWT', async () => {
    const expiredToken = await jwtService.signAsync(
      {
        sub: participant.id,
        role: UserRole.PARTICIPANT,
      },
      {
        expiresIn: -60,
      },
    );

    await request(app.getHttpServer())
      .get(endpoint)
      .set('Authorization', `Bearer ${expiredToken}`)
      .expect(401);
  });

  // PROFILE-E2E-12: Invalid issuer

  it('PROFILE-E2E-12: should reject incorrect issuer', async () => {
    const token = await jwtService.signAsync(
      {
        sub: participant.id,
        role: UserRole.PARTICIPANT,
      },
      {
        issuer: 'invalid-issuer',
      },
    );

    await request(app.getHttpServer())
      .get(endpoint)
      .set('Authorization', `Bearer ${token}`)
      .expect(401);
  });

  // PROFILE-E2E-13: Invalid audience

  it('PROFILE-E2E-13: should reject incorrect audience', async () => {
    const token = await jwtService.signAsync(
      {
        sub: participant.id,
        role: UserRole.PARTICIPANT,
      },
      {
        audience: 'invalid-audience',
      },
    );

    await request(app.getHttpServer())
      .get(endpoint)
      .set('Authorization', `Bearer ${token}`)
      .expect(401);
  });

  // PROFILE-E2E-14: Different signing key

  it('PROFILE-E2E-14: should reject JWT signed by another key', async () => {
    const { privateKey } = generateKeyPairSync('rsa', {
      modulusLength: 2048,
      privateKeyEncoding: {
        type: 'pkcs8',
        format: 'pem',
      },
      publicKeyEncoding: {
        type: 'spki',
        format: 'pem',
      },
    });

    const token = await jwtService.signAsync(
      {
        sub: participant.id,
        role: UserRole.PARTICIPANT,
      },
      {
        privateKey,
        algorithm: 'RS256',
      },
    );

    await request(app.getHttpServer())
      .get(endpoint)
      .set('Authorization', `Bearer ${token}`)
      .expect(401);
  });

  // PROFILE-E2E-15: Invalid user ID claim

  it('PROFILE-E2E-15: should reject invalid subject claim', async () => {
    const token = await jwtService.signAsync({
      sub: 'invalid-user-id',
      role: UserRole.PARTICIPANT,
    });

    await request(app.getHttpServer())
      .get(endpoint)
      .set('Authorization', `Bearer ${token}`)
      .expect(401);
  });

  // PROFILE-E2E-16: Invalid role claim

  it('PROFILE-E2E-16: should reject invalid role claim', async () => {
    const token = await jwtService.signAsync({
      sub: participant.id,
      role: 'SUPER_ADMIN',
    });

    await request(app.getHttpServer())
      .get(endpoint)
      .set('Authorization', `Bearer ${token}`)
      .expect(401);
  });

  // PROFILE-E2E-17: Deleted user

  it('PROFILE-E2E-17: should reject token of deleted user', async () => {
    const user = await createUser(
      'deleted',
      UserRole.PARTICIPANT,
    );

    const token = await login(user);

    await dataSource
      .getRepository(User)
      .delete(user.id);

    await request(app.getHttpServer())
      .get(endpoint)
      .set('Authorization', `Bearer ${token}`)
      .expect(401);
  }, 15000);

  // PROFILE-E2E-18: Stale role claim

  it('PROFILE-E2E-18: should reject outdated user role', async () => {
    const user = await createUser(
      'role-changed',
      UserRole.HOST,
    );

    const oldToken = await login(user);

    await dataSource
      .getRepository(User)
      .update(user.id, {
        role: UserRole.PARTICIPANT,
      });

    await request(app.getHttpServer())
      .get(endpoint)
      .set('Authorization', `Bearer ${oldToken}`)
      .expect(401);
  }, 15000);

  // PROFILE-E2E-19: Fresh token after role change

  it('PROFILE-E2E-19: should accept fresh token after role change', async () => {
    const user = await createUser(
      'fresh-role',
      UserRole.HOST,
    );

    await dataSource
      .getRepository(User)
      .update(user.id, {
        role: UserRole.PARTICIPANT,
      });

    const freshToken = await login(user);

    const response = await request(app.getHttpServer())
      .get(endpoint)
      .set('Authorization', `Bearer ${freshToken}`)
      .expect(200);

    expect(response.body.id).toBe(user.id);
    expect(response.body.role).toBe(
      UserRole.PARTICIPANT,
    );
  }, 15000);

  // PROFILE-E2E-20: Valid token regression

  it('PROFILE-E2E-20: should continue accepting valid tokens', async () => {
    await request(app.getHttpServer())
      .get(endpoint)
      .set('Authorization', `Bearer ${participantToken}`)
      .expect(200);
  });
});
