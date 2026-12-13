import { UnauthorizedException } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { JwtService } from '@nestjs/jwt';

import {
  generateKeyPairSync,
  randomUUID,
} from 'node:crypto';

import {
  mkdtempSync,
  writeFileSync,
  rmSync,
} from 'node:fs';

import { tmpdir } from 'node:os';
import { join } from 'node:path';

import { TokenVerificationService }
  from './token-verification.service';

import { UserRole }
  from '../enums/user-role.enum';

describe('TokenVerificationService', () => {
  const issuer = 'live-polling-auth';
  const audience = 'live-polling-platform';
  const userId = randomUUID();

  const jwtService = new JwtService();

  let service: TokenVerificationService;
  let directory: string;
  let privateKey: string;
  let otherPrivateKey: string;

  beforeAll(() => {
    const keys = generateKeyPairSync('rsa', {
      modulusLength: 2048,
      publicKeyEncoding: {
        type: 'spki',
        format: 'pem',
      },
      privateKeyEncoding: {
        type: 'pkcs8',
        format: 'pem',
      },
    });

    const otherKeys = generateKeyPairSync('rsa', {
      modulusLength: 2048,
      publicKeyEncoding: {
        type: 'spki',
        format: 'pem',
      },
      privateKeyEncoding: {
        type: 'pkcs8',
        format: 'pem',
      },
    });

    privateKey = keys.privateKey;
    otherPrivateKey = otherKeys.privateKey;

    directory = mkdtempSync(
      join(tmpdir(), 'response-auth-test-'),
    );

    const publicKeyPath = join(
      directory,
      'public.pem',
    );

    writeFileSync(
      publicKeyPath,
      keys.publicKey,
      'utf8',
    );

    const configService = new ConfigService({
      JWT_PUBLIC_KEY_PATH: publicKeyPath,
      JWT_ISSUER: issuer,
      JWT_AUDIENCE: audience,
    });

    service = new TokenVerificationService(
      jwtService,
      configService,
    );
  });

  afterAll(() => {
    if (directory) {
      rmSync(directory, {
        recursive: true,
        force: true,
      });
    }
  });

  function createToken(
    overrides: Record<string, unknown> = {},
    signingKey = privateKey,
  ): string {
    return jwtService.sign(
      {
        sub: userId,
        role: UserRole.PARTICIPANT,
        iss: issuer,
        aud: audience,
        exp: Math.floor(Date.now() / 1000) + 900,
        ...overrides,
      },
      {
        privateKey: signingKey,
        algorithm: 'RS256',
      },
    );
  }

  it('AUTH01: accepts a valid HOST token', async () => {
    const token = createToken({
      role: UserRole.HOST,
    });

    const result = await service.verify(token);

    expect(result.userId).toBe(userId);
    expect(result.role).toBe(UserRole.HOST);
    expect(result.expiresAt).toBeGreaterThan(
      Date.now(),
    );
  });

  it('AUTH02: accepts a valid PARTICIPANT token', async () => {
    const token = createToken();

    const result = await service.verify(token);

    expect(result.userId).toBe(userId);
    expect(result.role).toBe(
      UserRole.PARTICIPANT,
    );
  });

  it('AUTH03: authenticates a valid ADMIN token', async () => {
    const token = createToken({
      role: UserRole.ADMIN,
    });

    const result = await service.verify(token);

    expect(result.role).toBe(UserRole.ADMIN);
  });

  it('AUTH04: rejects an expired token', async () => {
    const token = createToken({
      exp: Math.floor(Date.now() / 1000) - 60,
    });

    await expect(
      service.verify(token),
    ).rejects.toBeInstanceOf(
      UnauthorizedException,
    );
  });

  it('AUTH05: rejects an incorrect issuer', async () => {
    const token = createToken({
      iss: 'invalid-issuer',
    });

    await expect(
      service.verify(token),
    ).rejects.toBeInstanceOf(
      UnauthorizedException,
    );
  });

  it('AUTH06: rejects an incorrect audience', async () => {
    const token = createToken({
      aud: 'invalid-audience',
    });

    await expect(
      service.verify(token),
    ).rejects.toBeInstanceOf(
      UnauthorizedException,
    );
  });

  it('AUTH07: rejects an invalid signature', async () => {
    const token = createToken(
      {},
      otherPrivateKey,
    );

    await expect(
      service.verify(token),
    ).rejects.toBeInstanceOf(
      UnauthorizedException,
    );
  });

  it('AUTH08: rejects an invalid role', async () => {
    const token = createToken({
      role: 'SUPER_ADMIN',
    });

    await expect(
      service.verify(token),
    ).rejects.toBeInstanceOf(
      UnauthorizedException,
    );
  });

  it('AUTH09: rejects an invalid user UUID', async () => {
    const token = createToken({
      sub: 'invalid-user-id',
    });

    await expect(
      service.verify(token),
    ).rejects.toBeInstanceOf(
      UnauthorizedException,
    );
  });

  it('AUTH10: rejects a token without expiration', async () => {
    const token = jwtService.sign(
      {
        sub: userId,
        role: UserRole.PARTICIPANT,
        iss: issuer,
        aud: audience,
      },
      {
        privateKey,
        algorithm: 'RS256',
      },
    );

    await expect(
      service.verify(token),
    ).rejects.toBeInstanceOf(
      UnauthorizedException,
    );
  });

  it('AUTH11: rejects an empty token', async () => {
    await expect(
      service.verify(''),
    ).rejects.toBeInstanceOf(
      UnauthorizedException,
    );
  });

  it('AUTH12: rejects an oversized token', async () => {
    await expect(
      service.verify('a'.repeat(8193)),
    ).rejects.toBeInstanceOf(
      UnauthorizedException,
    );
  });

  it('AUTH13: rejects an unsupported signing algorithm', async () => {
    const token = jwtService.sign(
      {
        sub: userId,
        role: UserRole.PARTICIPANT,
        iss: issuer,
        aud: audience,
        exp: Math.floor(Date.now() / 1000) + 900,
      },
      {
        privateKey,
        algorithm: 'RS384',
      },
    );

    await expect(
      service.verify(token),
    ).rejects.toBeInstanceOf(
      UnauthorizedException,
    );
  });

  it('AUTH14: rejects a malformed token', async () => {
    await expect(
      service.verify('invalid.jwt.token'),
    ).rejects.toBeInstanceOf(
      UnauthorizedException,
    );
  });
});