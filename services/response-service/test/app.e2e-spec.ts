import { Test, TestingModule } from '@nestjs/testing';
import { INestApplication } from '@nestjs/common';
import request from 'supertest';
import type { App } from 'supertest/types';
import { AppModule } from '../src/app.module';
import { configureApp } from '../src/common/configure-app';

describe('Response Service (e2e)', () => {
  let app: INestApplication<App>;

  beforeAll(async () => {
    const moduleFixture: TestingModule =
      await Test.createTestingModule({
        imports: [AppModule],
      }).compile();

    app = moduleFixture.createNestApplication();

    configureApp(app);

    await app.init();
  });

  afterAll(async () => {
    await app.close();
  });

  it('GET /api/v1 returns Hello World', () => {
    return request(app.getHttpServer())
      .get('/api/v1')
      .expect(200)
      .expect('Hello World!');
  });

  it('GET /health/live returns service status', () => {
    return request(app.getHttpServer())
      .get('/health/live')
      .expect(200)
      .expect({
        status: 'ok',
        service: 'response-service',
      });
  });

  it('GET /health/ready returns readiness status', () => {
    return request(app.getHttpServer())
      .get('/health/ready')
      .expect(200)
      .expect({
        status: 'ok',
        info: {},
        error: {},
        details: {},
      });
  });

  it('GET /api/v1/not-found returns structured error', async () => {
    const response = await request(app.getHttpServer())
      .get('/api/v1/not-found')
      .expect(404)
      .expect('Content-Type', /json/);

    expect(response.body).toEqual({
      statusCode: 404,
      errorCode: 'NOT_FOUND',
      message: 'Cannot GET /api/v1/not-found',
      timestamp: expect.any(String),
      path: '/not-found',
      requestId: expect.any(String),
    });
  });
});