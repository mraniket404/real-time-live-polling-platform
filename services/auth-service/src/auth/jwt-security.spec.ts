import { JwtService } from '@nestjs/jwt';

import { generateKeyPairSync } from 'node:crypto';

describe('RS256 JWT Security', () => {
  let jwtService: JwtService;

  let token: string;

  const payload = {
    sub: 'test-user-id',
    role: 'PARTICIPANT',
  };

  const issuer = 'live-polling-auth';

  const audience = 'live-polling-platform';

  beforeAll(async () => {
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

    jwtService = new JwtService({
      privateKey,
      publicKey,

      signOptions: {
        algorithm: 'RS256',
        expiresIn: 900,
        issuer,
        audience,
      },

      verifyOptions: {
        algorithms: ['RS256'],
        issuer,
        audience,
      },
    });

    token = await jwtService.signAsync(payload);
  }, 15000);

  it('should generate a valid JWT', () => {
    expect(token.split('.')).toHaveLength(3);
  });

  it('should verify a valid RSA signature', async () => {
    const decoded =
      await jwtService.verifyAsync(token);

    expect(decoded.sub).toBe(payload.sub);
    expect(decoded.role).toBe(payload.role);
  });

  it('should contain correct issuer and audience', async () => {
    const decoded =
      await jwtService.verifyAsync(token);

    expect(decoded.iss).toBe(issuer);
    expect(decoded.aud).toBe(audience);
  });

  it('should expire after 900 seconds', async () => {
    const decoded =
      await jwtService.verifyAsync(token);

    expect(decoded.exp - decoded.iat).toBe(900);
  });

  it('should reject an expired token', async () => {
    const expiredToken =
      await jwtService.signAsync(payload, {
        expiresIn: -1,
      });

    await expect(
      jwtService.verifyAsync(expiredToken),
    ).rejects.toThrow('jwt expired');
  });

  it('should reject a modified payload', async () => {
    const [header, , signature] = token.split('.');

    const modifiedPayload = Buffer.from(
      JSON.stringify({
        ...payload,
        role: 'ADMIN',
      }),
    ).toString('base64url');

    const modifiedToken =
      `${header}.${modifiedPayload}.${signature}`;

    await expect(
      jwtService.verifyAsync(modifiedToken),
    ).rejects.toThrow('invalid signature');
  });

  it('should reject an incorrect issuer', async () => {
    const invalidToken =
      await jwtService.signAsync(payload, {
        issuer: 'incorrect-issuer',
      });

    await expect(
      jwtService.verifyAsync(invalidToken),
    ).rejects.toThrow();
  });

  it('should reject an incorrect audience', async () => {
    const invalidToken =
      await jwtService.signAsync(payload, {
        audience: 'incorrect-audience',
      });

    await expect(
      jwtService.verifyAsync(invalidToken),
    ).rejects.toThrow();
  });

  it('should reject a token signed by another RSA key', async () => {
    const { privateKey } =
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

    const otherService = new JwtService({
      privateKey,

      signOptions: {
        algorithm: 'RS256',
        issuer,
        audience,
        expiresIn: 900,
      },
    });

    const invalidToken =
      await otherService.signAsync(payload);

    await expect(
      jwtService.verifyAsync(invalidToken),
    ).rejects.toThrow('invalid signature');
  }, 15000);

  it('should reject an HS256 token', async () => {
    const otherService = new JwtService({
      secret: 'local-test-secret-not-for-production',

      signOptions: {
        algorithm: 'HS256',
        issuer,
        audience,
        expiresIn: 900,
      },
    });

    const invalidToken =
      await otherService.signAsync(payload);

    await expect(
      jwtService.verifyAsync(invalidToken),
    ).rejects.toThrow();
  });
});