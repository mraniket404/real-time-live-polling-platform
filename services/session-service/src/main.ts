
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
    configService.getOrThrow<string>('PORT'),
  );

  // GLOBAL APPLICATION CONFIGURATION

  configureApp(app);

  // GRACEFUL SHUTDOWN

  app.enableShutdownHooks();

  // SWAGGER DOCUMENTATION

  const swaggerConfig = new DocumentBuilder()
    .setTitle('Session Service API')
    .setDescription(
      'Session management, poll and quiz management, participant joining, response submission and submission status tracking.',
    )
    .setVersion('1.0.0')
    .addServer(`http://localhost:${port}`)
    .addTag(
      'Sessions',
      'Session lifecycle and participant management',
    )
    .addTag(
      'Polls',
      'Poll and quiz management',
    )
    .addTag(
      'Submissions',
      'Participant response submission and processing status',
    )
    .addBearerAuth({
      type: 'http',
      scheme: 'bearer',
      bearerFormat: 'JWT RS256',
    })
    .build();

  const document = SwaggerModule.createDocument(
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

  await app.listen(port);
}

void bootstrap();
