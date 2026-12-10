import { Test, TestingModule } from '@nestjs/testing';
import { INestApplication } from '@nestjs/common';
import request from 'supertest';
import { App } from 'supertest/types';
import { DataSource } from 'typeorm';

import { AppModule } from '../src/app.module';
import { configureApp } from '../src/common/configure-app';

interface DatabaseIdentity {
  database_name: string;
  role_name: string;
}

describe('Auth Service (e2e)', () => {
  let app: INestApplication<App>;
  let dataSource: DataSource;

  const serviceName = 'auth-service';
  const databaseRole = 'auth_user';
  const databaseSchema = 'auth';
  const expectedTables = ['users'];

  beforeAll(async () => {
    if (
      process.env.DB_NAME !== 'live_polling_test_db' ||
      process.env.DB_PORT !== '5433' ||
      process.env.DB_HOST !== '127.0.0.1' ||
      process.env.DB_USERNAME !== databaseRole ||
      process.env.DB_SCHEMA !== databaseSchema
    ) {
      throw new Error(
        'Unsafe database configuration: E2E tests aborted',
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
  }, 30000);

  afterAll(async () => {
    if (app) {
      await app.close();
    }
  });

  // E2E-01: Root API

  it('GET /api/v1 returns HTTP 200', async () => {
    await request(app.getHttpServer())
      .get('/api/v1')
      .expect(200)
      .expect('Hello World!');
  });

  // E2E-02: Liveness

  it('GET /health/live returns service status', async () => {
    await request(app.getHttpServer())
      .get('/health/live')
      .expect(200)
      .expect({
        status: 'ok',
        service: serviceName,
      });
  });

  // E2E-03: Database readiness

  it('GET /health/ready confirms database connectivity', async () => {
    await request(app.getHttpServer())
      .get('/health/ready')
      .expect(200)
      .expect(
        (res: { body: unknown }) => {
          expect(res.body).toEqual({
            status: 'ok',
            info: {
              database: {
                status: 'up',
                responseTime: expect.any(Number),
              },
            },
            error: {},
            details: {
              database: {
                status: 'up',
                responseTime: expect.any(Number),
              },
            },
          });
        },
      );
  });

  // E2E-04: Global exception handling

  it('GET /api/v1/not-found returns structured HTTP 404', async () => {
    await request(app.getHttpServer())
      .get('/api/v1/not-found')
      .expect(404)
      .expect(
        (res: { body: unknown }) => {
          expect(res.body).toEqual(
            expect.objectContaining({
              statusCode: 404,
              errorCode: 'NOT_FOUND',
              message: 'Cannot GET /api/v1/not-found',
              path: '/not-found',
              timestamp: expect.any(String),
              requestId: expect.any(String),
            }),
          );
        },
      );
  });

  // E2E-05: TypeORM connection

  it('initializes the TypeORM DataSource', () => {
    expect(dataSource.isInitialized).toBe(true);
  });

  // E2E-06: Database identity

  it('connects using the expected database and role', async () => {
    const rows: DatabaseIdentity[] =
      await dataSource.query(`
        SELECT
          current_database() AS database_name,
          current_user AS role_name
      `);

    expect(rows).toEqual([
      {
        database_name: 'live_polling_test_db',
        role_name: databaseRole,
      },
    ]);
  });

  // E2E-07: Entity registration

  it('registers all expected service entities', () => {
    const registeredTables = dataSource.entityMetadatas
      .filter(
        (metadata) => metadata.schema === databaseSchema,
      )
      .map((metadata) => metadata.tableName)
      .sort();

    expect(registeredTables).toEqual(
      [...expectedTables].sort(),
    );
  });

  // E2E-08: Database table access

  it('can query all owned business tables', async () => {
    for (const table of expectedTables) {
      const rows: unknown = await dataSource.query(`
        SELECT COUNT(*)::integer AS total
        FROM "${databaseSchema}"."${table}"
      `);

      expect(rows).toEqual([
        {
          total: expect.any(Number),
        },
      ]);
    }
  });
});