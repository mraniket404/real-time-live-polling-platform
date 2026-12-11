const { generateKeyPairSync } = require('node:crypto');

const {
  existsSync,
  mkdirSync,
  writeFileSync,
} = require('node:fs');

const { resolve } = require('node:path');

const keysDirectory = resolve(__dirname, '../keys');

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

if (
  existsSync(privateKeyPath) ||
  existsSync(publicKeyPath)
) {
  throw new Error(
    'JWT key files already exist. Refusing to overwrite.',
  );
}

const { privateKey, publicKey } = generateKeyPairSync(
  'rsa',
  {
    modulusLength: 2048,

    privateKeyEncoding: {
      type: 'pkcs8',
      format: 'pem',
    },

    publicKeyEncoding: {
      type: 'spki',
      format: 'pem',
    },
  },
);

writeFileSync(privateKeyPath, privateKey, {
  flag: 'wx',
  mode: 0o600,
});

writeFileSync(publicKeyPath, publicKey, {
  flag: 'wx',
  mode: 0o644,
});

console.log('RSA key pair generated successfully.');
console.log('Private key: keys/private.pem');
console.log('Public key: keys/public.pem');