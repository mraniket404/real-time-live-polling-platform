import {
  INestApplication,
  RequestMethod,
  ValidationPipe,
} from '@nestjs/common';

import { ConfigService } from '@nestjs/config';

import helmet from 'helmet';

import { HttpExceptionFilter } from './filters/http-exception.filter';

import { getCorsOrigins } from '../config/security.config';

export function configureApp(
  app: INestApplication,
): void {
  const configService =
    app.get(ConfigService);

  // 01 - HELMET SECURITY HEADERS

  app.use(
    helmet({
      contentSecurityPolicy: {
        directives: {
          upgradeInsecureRequests: null,
        },
      },
    }),
  );

  // 02 - CORS CONFIGURATION

  app.enableCors({
    origin: getCorsOrigins(configService),

    methods: [
      'GET',
      'POST',
      'PATCH',
      'PUT',
      'DELETE',
      'OPTIONS',
    ],

    allowedHeaders: [
      'Content-Type',
      'Authorization',
    ],

    credentials: false,

    maxAge: 600,
  });

  // 03 - GLOBAL API PREFIX

  app.setGlobalPrefix('api/v1', {
    exclude: [
      {
        path: 'health/live',
        method: RequestMethod.GET,
      },
      {
        path: 'health/ready',
        method: RequestMethod.GET,
      },
    ],
  });

  // 04 - GLOBAL VALIDATION

  app.useGlobalPipes(
    new ValidationPipe({
      whitelist: true,
      forbidNonWhitelisted: true,
      transform: true,
    }),
  );

  // 05 - GLOBAL EXCEPTION HANDLING

  app.useGlobalFilters(
    new HttpExceptionFilter(),
  );
}