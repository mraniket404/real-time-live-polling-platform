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
  const configService = app.get(ConfigService);

  const corsOrigins = getCorsOrigins(
    configService,
  );

  app.use(
    helmet({
      contentSecurityPolicy: {
        directives: {
          upgradeInsecureRequests: null,
        },
      },
    }),
  );

  app.enableCors({
    origin: corsOrigins,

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

  app.useGlobalPipes(
    new ValidationPipe({
      whitelist: true,
      forbidNonWhitelisted: true,
      transform: true,
    }),
  );

  app.useGlobalFilters(
    new HttpExceptionFilter(),
  );
}