
import { Test, TestingModule } from '@nestjs/testing';
import { INestApplication } from '@nestjs/common';
import {
  DocumentBuilder,
  SwaggerModule,
  OpenAPIObject,
} from '@nestjs/swagger';
import request from 'supertest';
import { App } from 'supertest/types';
import { DataSource } from 'typeorm';

import { AppModule } from '../src/app.module';
import { configureApp } from '../src/common/configure-app';

describe('Swagger API Contract (E2E)', () => {
  let app: INestApplication<App>;
  let document: OpenAPIObject;

  const registerPath = '/api/v1/auth/register';
  const loginPath = '/api/v1/auth/login';
  const profilePath = '/api/v1/auth/me';

  function getSchema(name: string) {
    const schema = document.components?.schemas?.[name];

    if (!schema || '$ref' in schema) {
      throw new Error(`Missing OpenAPI schema: ${name}`);
    }

    return schema;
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
        'Swagger E2E tests require the isolated test database',
      );
    }

    const moduleFixture: TestingModule =
      await Test.createTestingModule({
        imports: [AppModule],
      }).compile();

    app = moduleFixture.createNestApplication();

    configureApp(app);

    const swaggerConfig = new DocumentBuilder()
      .setTitle('Auth Service API')
      .setDescription(
        'Authentication and authorization service',
      )
      .setVersion('1.0.0')
      .addTag('Authentication')
      .addBearerAuth({
        type: 'http',
        scheme: 'bearer',
        bearerFormat: 'JWT',
      })
      .build();

    document = SwaggerModule.createDocument(
      app,
      swaggerConfig,
    );

    SwaggerModule.setup('docs', app, document, {
      swaggerOptions: {
        persistAuthorization: false,
      },
    });

    await app.init();

    const dataSource = app.get(DataSource);

    const rows = (await dataSource.query(
      'SELECT current_database() AS database',
    )) as { database: string }[];

    if (rows[0]?.database !== 'live_polling_test_db') {
      throw new Error('Unexpected database connection');
    }
  }, 30000);

  afterAll(async () => {
    if (app) {
      await app.close();
    }
  }, 30000);

  // DOC-E2E-01: Swagger UI

  it('DOC-E2E-01: should expose Swagger UI', async () => {
    const response = await request(app.getHttpServer())
      .get('/docs/')
      .expect(200);

    expect(response.headers['content-type']).toContain(
      'text/html',
    );

    expect(response.text).toContain('Swagger UI');
  });

  // DOC-E2E-02: OpenAPI JSON

  it('DOC-E2E-02: should expose OpenAPI JSON', async () => {
    const response = await request(app.getHttpServer())
      .get('/docs-json')
      .expect(200);

    expect(response.body.openapi).toMatch(/^3\./);

    expect(response.body.paths).toBeDefined();

    expect(response.body.components).toBeDefined();
  });

  // DOC-E2E-03: API metadata

  it('DOC-E2E-03: should document API title and version', () => {
    expect(document.info.title).toBe(
      'Auth Service API',
    );

    expect(document.info.version).toBe('1.0.0');
  });

  // DOC-E2E-04: Registration endpoint

  it('DOC-E2E-04: should document registration endpoint', () => {
    expect(
      document.paths[registerPath]?.post,
    ).toBeDefined();
  });

  // DOC-E2E-05: Login endpoint

  it('DOC-E2E-05: should document login endpoint', () => {
    expect(
      document.paths[loginPath]?.post,
    ).toBeDefined();
  });

  // DOC-E2E-06: Profile endpoint

  it('DOC-E2E-06: should document profile endpoint', () => {
    expect(
      document.paths[profilePath]?.get,
    ).toBeDefined();
  });

  // DOC-E2E-07: Bearer authentication

  it('DOC-E2E-07: should define Bearer authentication scheme', () => {
    const scheme =
      document.components?.securitySchemes?.bearer;

    expect(scheme).toMatchObject({
      type: 'http',
      scheme: 'bearer',
      bearerFormat: 'JWT',
    });
  });

  // DOC-E2E-08: Protected endpoint

  it('DOC-E2E-08: should require Bearer authentication for profile', () => {
    const operation =
      document.paths[profilePath]?.get;

    expect(operation?.security).toEqual(
      expect.arrayContaining([
        { bearer: [] },
      ]),
    );
  });

  // DOC-E2E-09: Registration DTO

  it('DOC-E2E-09: should document registration request schema', () => {
    const schema = getSchema('RegisterDto');

    expect(schema.properties).toHaveProperty('name');
    expect(schema.properties).toHaveProperty('email');
    expect(schema.properties).toHaveProperty('password');

    expect(schema.required).toEqual(
      expect.arrayContaining([
        'name',
        'email',
        'password',
      ]),
    );

    expect(schema.properties).not.toHaveProperty('role');
  });

  // DOC-E2E-10: Login DTO

  it('DOC-E2E-10: should document login request schema', () => {
    const schema = getSchema('LoginDto');

    expect(schema.properties).toHaveProperty('email');

    expect(schema.properties).toHaveProperty('password');

    expect(schema.required).toEqual(
      expect.arrayContaining([
        'email',
        'password',
      ]),
    );

    expect(schema.properties).not.toHaveProperty('role');
  });

  // DOC-E2E-11: Safe user response

  it('DOC-E2E-11: should document only safe user fields', () => {
    const schema = getSchema('UserResponseDto');

    expect(
      Object.keys(schema.properties ?? {}).sort(),
    ).toEqual([
      'email',
      'id',
      'name',
      'role',
    ]);

    expect(schema.properties).not.toHaveProperty(
      'password',
    );

    expect(schema.properties).not.toHaveProperty(
      'passwordHash',
    );

    expect(schema.properties).not.toHaveProperty(
      'password_hash',
    );
  });

  // DOC-E2E-12: Login response

  it('DOC-E2E-12: should document login response schema', () => {
    const schema = getSchema('LoginResponseDto');

    expect(
      Object.keys(schema.properties ?? {}).sort(),
    ).toEqual([
      'accessToken',
      'expiresIn',
      'tokenType',
      'user',
    ]);

    expect(schema.properties?.user).toMatchObject({
      $ref: '#/components/schemas/UserResponseDto',
    });
  });

  // DOC-E2E-13: Registration status codes

  it('DOC-E2E-13: should document registration response codes', () => {
    const responses =
      document.paths[registerPath]?.post?.responses;

    expect(Object.keys(responses ?? {})).toEqual(
      expect.arrayContaining([
        '201',
        '400',
        '409',
        '429',
        '500',
      ]),
    );
  });

  // DOC-E2E-14: Login status codes

  it('DOC-E2E-14: should document login response codes', () => {
    const responses =
      document.paths[loginPath]?.post?.responses;

    expect(Object.keys(responses ?? {})).toEqual(
      expect.arrayContaining([
        '200',
        '400',
        '401',
        '429',
        '500',
      ]),
    );
  });

  // DOC-E2E-15: Profile status codes

  it('DOC-E2E-15: should document profile response codes', () => {
    const responses =
      document.paths[profilePath]?.get?.responses;

    expect(Object.keys(responses ?? {})).toEqual(
      expect.arrayContaining([
        '200',
        '401',
        '429',
        '500',
      ]),
    );
  });

  // DOC-E2E-16: Password security

  it('DOC-E2E-16: should document passwords as write-only fields', () => {
    const registerSchema = getSchema('RegisterDto');

    const loginSchema = getSchema('LoginDto');

    expect(
      registerSchema.properties?.password,
    ).toMatchObject({
      type: 'string',
      format: 'password',
      writeOnly: true,
    });

    expect(
      loginSchema.properties?.password,
    ).toMatchObject({
      type: 'string',
      format: 'password',
      writeOnly: true,
    });
  });
});
