import 'reflect-metadata';
import 'dotenv/config';

import { DataSource } from 'typeorm';
import { join } from 'node:path';

import { Response } from '../responses/entities/response.entity';
import { ResponseOption } from '../response-options/entities/response-option.entity';

function getRequiredEnv(key: string): string {
  const value = process.env[key];

  if (!value || !value.trim()) {
    throw new Error(
      `Missing required environment variable: ${key}`,
    );
  }

  return value;
}

const port = Number(getRequiredEnv('DB_PORT'));

if (
  !Number.isInteger(port) ||
  port < 1 ||
  port > 65535
) {
  throw new Error('Invalid DB_PORT');
}

const AppDataSource = new DataSource({
  type: 'postgres',

  host: getRequiredEnv('DB_HOST'),

  port,

  username: getRequiredEnv('DB_USERNAME'),

  password: getRequiredEnv('DB_PASSWORD'),

  database: getRequiredEnv('DB_NAME'),

  schema: getRequiredEnv('DB_SCHEMA'),

  entities: [
    Response,
    ResponseOption,
  ],

  migrations: [
    join(__dirname, 'migrations', '*.{ts,js}'),
  ],

  migrationsTableName: 'typeorm_migrations',

  synchronize: false,

  migrationsRun: false,

  logging: false,

  uuidExtension: 'pgcrypto',

  installExtensions: false,
});

export default AppDataSource;