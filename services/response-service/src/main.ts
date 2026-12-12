import { NestFactory } from '@nestjs/core';
import { ConfigService } from '@nestjs/config';

import {
  DocumentBuilder,
  SwaggerModule,
} from '@nestjs/swagger';

import { AppModule } from './app.module';
import { configureApp } from './common/configure-app';

import { SecureIoAdapter } from './realtime/adapters/secure-io.adapter';

async function bootstrap() {
  const app = await NestFactory.create(AppModule);

  const configService = app.get(ConfigService);

  const port = Number(
    configService.get('PORT', '3003'),
  );

  // Configure global HTTP settings
  configureApp(app);

  // Enable graceful application shutdown
  app.enableShutdownHooks();

  // Configure secure Socket.IO adapter
  app.useWebSocketAdapter(
    new SecureIoAdapter(app, configService),
  );

  // Configure Swagger API documentation
  const swaggerConfig = new DocumentBuilder()
    .setTitle('Response Service API')
    .setDescription(
      'Poll results, leaderboard, analytics and real-time communication service',
    )
    .setVersion('1.0')
    .addBearerAuth()
    .build();

  const document = SwaggerModule.createDocument(
    app,
    swaggerConfig,
  );

  SwaggerModule.setup('docs', app, document);

  // Start Response Service
  await app.listen(port);
}

void bootstrap();