import { ConfigService } from '@nestjs/config';

import { JwtModuleOptions } from '@nestjs/jwt';

import { readFileSync } from 'node:fs';

import { resolve } from 'node:path';

import {
  createPrivateKey,
  createPublicKey,
} from 'node:crypto';

export function getJwtConfig(
  configService: ConfigService,
): JwtModuleOptions {
  const privateKeyPath =
    configService.getOrThrow<string>(
      'JWT_PRIVATE_KEY_PATH',
    );

  const publicKeyPath =
    configService.getOrThrow<string>(
      'JWT_PUBLIC_KEY_PATH',
    );

  const expiresIn = Number(
    configService.getOrThrow<string>(
      'JWT_ACCESS_TOKEN_TTL',
    ),
  );

  if (
    !Number.isSafeInteger(expiresIn) ||
    expiresIn <= 0
  ) {
    throw new Error(
      'JWT_ACCESS_TOKEN_TTL must be a positive integer',
    );
  }

  const privateKey = readFileSync(
    resolve(privateKeyPath),
    'utf8',
  );

  const publicKey = readFileSync(
    resolve(publicKeyPath),
    'utf8',
  );

  const privateKeyObject =
    createPrivateKey(privateKey);

  const publicKeyObject =
    createPublicKey(publicKey);

  if (
    privateKeyObject.asymmetricKeyType !== 'rsa' ||
    publicKeyObject.asymmetricKeyType !== 'rsa'
  ) {
    throw new Error('JWT keys must be RSA keys');
  }

  const derivedPublicKey = createPublicKey(
    privateKeyObject,
  ).export({
    type: 'spki',
    format: 'der',
  });

  const configuredPublicKey =
    publicKeyObject.export({
      type: 'spki',
      format: 'der',
    });

  if (
    !derivedPublicKey.equals(configuredPublicKey)
  ) {
    throw new Error(
      'JWT private and public keys do not match',
    );
  }

  const issuer =
    configService.getOrThrow<string>('JWT_ISSUER');

  const audience =
    configService.getOrThrow<string>('JWT_AUDIENCE');

  return {
    privateKey,
    publicKey,

    signOptions: {
      algorithm: 'RS256',
      expiresIn,
      issuer,
      audience,
    },

    verifyOptions: {
      algorithms: ['RS256'],
      issuer,
      audience,
    },
  };
}