import { ConfigService } from '@nestjs/config';
import { TypeOrmModuleOptions } from '@nestjs/typeorm';

export function getDatabaseConfig(
  configService: ConfigService,
): TypeOrmModuleOptions {
  const port = Number(
    configService.getOrThrow<string>('DB_PORT'),
  );

  if (!Number.isInteger(port) || port < 1 || port > 65535) {
    throw new Error('Invalid database port');
  }

  return {
    type: 'postgres',

    host: configService.getOrThrow<string>('DB_HOST'),

    port,

    database: configService.getOrThrow<string>('DB_NAME'),

    username: configService.getOrThrow<string>('DB_USERNAME'),

    password: configService.getOrThrow<string>('DB_PASSWORD'),

    schema: configService.getOrThrow<string>('DB_SCHEMA'),

    autoLoadEntities: true,

    synchronize: false,
    installExtensions: false,
    uuidExtension: 'pgcrypto',

    logging: false,

    retryAttempts: 5,

    retryDelay: 3000,
  };
}