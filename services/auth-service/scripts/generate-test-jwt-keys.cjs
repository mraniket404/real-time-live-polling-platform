
const { generateKeyPairSync } = require('node:crypto');
const {
  mkdirSync,
  writeFileSync,
  existsSync,
} = require('node:fs');
const { resolve } = require('node:path');

const keysDirectory = resolve(
  __dirname,
  '../keys/test',
);

const privateKeyPath = resolve(
  keysDirectory,
  'private.pem',
);

const publicKeyPath = resolve(
  keysDirectory,
  'public.pem',
);

mkdirSync(keysDirectory, {
  recursive: true,
});

const privateExists = existsSync(privateKeyPath);
const publicExists = existsSync(publicKeyPath);

if (privateExists && publicExists) {
  console.log('Test JWT keys already exist.');
  process.exit(0);
}

if (privateExists || publicExists) {
  throw new Error(
    'Incomplete test key pair. Inspect existing keys before continuing.',
  );
}

const { privateKey, publicKey } =
  generateKeyPairSync('rsa', {
    modulusLength: 2048,

    privateKeyEncoding: {
      type: 'pkcs8',
      format: 'pem',
    },

    publicKeyEncoding: {
      type: 'spki',
      format: 'pem',
    },
  });

writeFileSync(privateKeyPath, privateKey, {
  flag: 'wx',
  mode: 0o600,
});

writeFileSync(publicKeyPath, publicKey, {
  flag: 'wx',
  mode: 0o644,
});

console.log('Isolated JWT test keys generated.');
