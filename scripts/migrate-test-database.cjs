const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { spawnSync } = require('node:child_process');
const root = path.resolve(__dirname, '..');
const services = [
  {
    name: 'auth-service',
    schema: 'auth',
    username: 'auth_user',
  },
  {
    name: 'session-service',
    schema: 'session',
    username: 'session_service_user',
  },
  {
    name: 'response-service',
    schema: 'response',
    username: 'response_user',
  },
];
const DATABASE = 'live_polling_test_db';
const PORT = '5433';
function loadConfig(service) {
  const servicePath = path.join(
    root,
    'services',
    service.name,
  );
  const envPath = path.join(
    servicePath,
    '.env.test',
  );
  assert.ok(
    fs.existsSync(envPath),
    `${service.name}: .env.test missing`,
  );
  const dotenv = require(
    path.join(
      servicePath,
      'node_modules/dotenv',
    ),
  );
  const config = dotenv.parse(
    fs.readFileSync(envPath),
  );
  assert.equal(config.DB_NAME, DATABASE);
  assert.equal(String(config.DB_PORT), PORT);
  assert.equal(config.DB_SCHEMA, service.schema);
  assert.equal(config.DB_USERNAME, service.username);
  assert.ok(
    ['localhost', '127.0.0.1'].includes(
      config.DB_HOST,
    ),
  );
  assert.ok(
    config.DB_PASSWORD,
    `${service.name}: DB_PASSWORD missing`,
  );
  return {
    ...service,
    servicePath,
    envPath,
    config,
  };
}
async function verifyConnection(service) {
  const { Client } = require(
    path.join(
      service.servicePath,
      'node_modules/pg',
    ),
  );
  const client = new Client({
    host: service.config.DB_HOST,
    port: Number(PORT),
    database: DATABASE,
    user: service.username,
    password: service.config.DB_PASSWORD,
    connectionTimeoutMillis: 5000,
  });
  await client.connect();
  try {
    const result = await client.query(`
      SELECT
        current_database() AS database,
        current_user AS username
    `);
    assert.equal(
      result.rows[0].database,
      DATABASE,
    );
    assert.equal(
      result.rows[0].username,
      service.username,
    );
    console.log(
      `Verified: ${service.name} -> ${DATABASE}`,
    );
  } finally {
    await client.end();
  }
}
function runMigration(service, command) {
  console.log(
    `\n[${service.name}] ${command}`,
  );
  const result = spawnSync(
    process.platform === 'win32'
      ? 'npm.cmd'
      : 'npm',
    ['run', command],
    {
      cwd: service.servicePath,
      env: {
        ...process.env,
        ...service.config,
        NODE_ENV: 'test',
        DB_NAME: DATABASE,
        DB_PORT: PORT,
        DOTENV_CONFIG_PATH: service.envPath,
        DOTENV_CONFIG_OVERRIDE: 'false',
      },
      stdio: 'inherit',
      shell: process.platform === 'win32',
    },
  );
  if (result.error) {
    throw result.error;
  }
  assert.equal(
    result.status,
    0,
    `${service.name}: ${command} failed`,
  );
}
async function main() {
  console.log(
    '\n=== TEST DATABASE MIGRATIONS ===',
  );
  const configurations = services.map(
    loadConfig,
  );
  // Verify all connections before migrations.
  for (const service of configurations) {
    await verifyConnection(service);
  }
  // Execute migrations in dependency order.
  for (const service of configurations) {
    runMigration(service, 'migration:show');
    runMigration(service, 'migration:run');
    runMigration(service, 'migration:show');
  }
  console.log('\n====================================');
  console.log('ALL TEST DATABASE MIGRATIONS APPLIED');
  console.log('====================================');
}
main().catch((error) => {
  console.error(
    '\nMIGRATION FAILED:',
    error.message,
  );
  process.exitCode = 1;
});
