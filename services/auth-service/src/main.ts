import { NestFactory } from '@nestjs/core';
import { ConfigService } from '@nestjs/config';

import {
  DocumentBuilder,
  SwaggerModule,
} from '@nestjs/swagger';

import { AppModule } from './app.module';
import { configureApp } from './common/configure-app';

async function bootstrap(): Promise<void> {
  const app = await NestFactory.create(AppModule);

  const configService = app.get(ConfigService);

  const port = Number(
    configService.get('PORT', '3001'),
  );

  configureApp(app);

  const swaggerConfig = new DocumentBuilder()
    .setTitle('Auth Service API')
    .setDescription(
      [
        'Real-Time Live Polling & Feedback Platform',
        '',
        'Authentication and user management service.',
        '',
        'Features:',
        '- Participant registration',
        '- Secure login using bcrypt',
        '- RS256 JWT authentication',
        '- Role-based access control',
        '- Protected user profile',
        '- Request validation and rate limiting',
        '',
        'Public registration creates PARTICIPANT accounts.',
        'Protected endpoints require a valid Bearer token.',
        '',
        'Default development rate limits:',
        '- Login: 5 requests per minute per IP',
        '- Registration: 5 requests per minute per IP',
        '- Profile: 100 requests per minute per IP',
        '',
        'Rate limits are environment-configurable.',
      ].join('\n'),
    )
    .setVersion('1.0.0')
    .addServer(
      `http://localhost:${port}`,
      'Local development server',
    )
    .addTag(
      'Authentication',
      'Registration, login and authenticated profile',
    )
    .addBearerAuth({
      type: 'http',
      scheme: 'bearer',
      bearerFormat: 'JWT',
      description: 'Enter the RS256 access token',
    })
    .build();

  const document = SwaggerModule.createDocument(
    app,
    swaggerConfig,
  );

  SwaggerModule.setup('docs', app, document, {
    customSiteTitle: 'Live Polling - Auth API',
    swaggerOptions: {
      persistAuthorization: false,
      displayRequestDuration: true,
      filter: true,
      docExpansion: 'list',
    },
  });

  await app.listen(port);
}

void bootstrap();