import { NestFactory } from '@nestjs/core';

import { ConfigService } from '@nestjs/config';

import {
  DocumentBuilder,
  SwaggerModule,
} from '@nestjs/swagger';

import { AppModule } from './app.module';

import { configureApp } from './common/configure-app';

async function bootstrap(): Promise<void> {
  const app =
    await NestFactory.create(AppModule);

  const configService =
    app.get(ConfigService);

  const port = Number(
    configService.getOrThrow<string>('PORT'),
  );

  // 01 - GLOBAL APPLICATION CONFIGURATION

  configureApp(app);

  // 02 - SWAGGER API DOCUMENTATION

  const swaggerConfig =
    new DocumentBuilder()
      .setTitle('Session Service API')
      .setDescription(
        'Session lifecycle, host session management, participant joining and session state recovery for the Real-Time Live Polling & Feedback Platform.',
      )
      .setVersion('1.0.0')
      .addServer(
        `http://localhost:${port}`,
        'Local development server',
      )
      .addTag(
        'Sessions',
        'Session management and participant operations',
      )
      .addBearerAuth({
        type: 'http',
        scheme: 'bearer',
        bearerFormat: 'JWT',
        description: 'Enter the RS256 access token issued by Auth Service.',
      })
      .build();

  const document =
    SwaggerModule.createDocument(
      app,
      swaggerConfig,
    );

  SwaggerModule.setup(
    'docs',
    app,
    document,
    {
      swaggerOptions: {
        persistAuthorization: false,
        displayRequestDuration: true,
        filter: true,
        docExpansion: 'list',
      },
    },
  );

  // 03 - START APPLICATION

  await app.listen(port);
}

void bootstrap();