import {
  INestApplication,
  RequestMethod,
  ValidationPipe,
} from '@nestjs/common';
import { HttpExceptionFilter } from './filters/http-exception.filter';

export function configureApp(
  app: INestApplication,
): void {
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

  app.useGlobalFilters(new HttpExceptionFilter());
}