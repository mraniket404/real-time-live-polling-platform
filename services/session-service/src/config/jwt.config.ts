import { ConfigService } from '@nestjs/config';
import { createPublicKey } from 'node:crypto';
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';

export interface JwtVerificationConfig {
  publicKey: string;
  issuer: string;
  audience: string;
}

export function getJwtVerificationConfig(
  configService: ConfigService,
): JwtVerificationConfig {
  const publicKeyPath = configService.getOrThrow<string>(
    'JWT_PUBLIC_KEY_PATH',
  );

  const issuer = configService.getOrThrow<string>(
    'JWT_ISSUER',
  );

  const audience = configService.getOrThrow<string>(
    'JWT_AUDIENCE',
  );

  const publicKey = readFileSync(
    resolve(publicKeyPath),
    'utf8',
  );

  if (!publicKey.includes('-----BEGIN PUBLIC KEY-----')) {
    throw new Error('JWT verification requires a public key');
  }

  const keyObject = createPublicKey(publicKey);

  if (keyObject.asymmetricKeyType !== 'rsa') {
    throw new Error('JWT public key must be an RSA key');
  }

  return {
    publicKey,
    issuer,
    audience,
  };
}