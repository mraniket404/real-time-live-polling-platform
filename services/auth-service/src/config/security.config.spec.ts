import { ConfigService } from '@nestjs/config';

import {
  getPositiveInteger,
  getCorsOrigins,
} from './security.config';

describe('Security Configuration', () => {
  describe('getPositiveInteger', () => {
    it('should return a configured positive integer', () => {
      const config = new ConfigService({
        RATE_LIMIT_MAX: '100',
      });

      expect(
        getPositiveInteger(
          config,
          'RATE_LIMIT_MAX',
          50,
        ),
      ).toBe(100);
    });

    it('should return the default value when missing', () => {
      const config = new ConfigService({
        TEST_MISSING_RATE_LIMIT: undefined,
      });

      expect(
        getPositiveInteger(
          config,
          'TEST_MISSING_RATE_LIMIT',
          100,
        ),
      ).toBe(100);
    });

    it.each([
      '0',
      '-5',
      '1.5',
      'invalid',
      '',
      'Infinity',
      '9007199254740992',
    ])(
      'should reject invalid value: %s',
      (value) => {
        const config = new ConfigService({
          TEST_RATE_LIMIT: value,
        });

        expect(() =>
          getPositiveInteger(
            config,
            'TEST_RATE_LIMIT',
            100,
          ),
        ).toThrow(
          'TEST_RATE_LIMIT must be a positive integer',
        );
      },
    );
  });

  describe('getCorsOrigins', () => {
    it('should accept a valid HTTP origin', () => {
      const config = new ConfigService({
        CORS_ORIGINS: 'http://localhost:5173',
      });

      expect(getCorsOrigins(config)).toEqual([
        'http://localhost:5173',
      ]);
    });

    it('should accept a valid HTTPS origin', () => {
      const config = new ConfigService({
        CORS_ORIGINS: 'https://app.example.com',
      });

      expect(getCorsOrigins(config)).toEqual([
        'https://app.example.com',
      ]);
    });

    it('should support multiple origins', () => {
      const config = new ConfigService({
        CORS_ORIGINS:
          'http://localhost:5173,https://app.example.com',
      });

      expect(getCorsOrigins(config)).toEqual([
        'http://localhost:5173',
        'https://app.example.com',
      ]);
    });

    it('should trim whitespace', () => {
      const config = new ConfigService({
        CORS_ORIGINS:
          ' http://localhost:5173 , https://app.example.com ',
      });

      expect(getCorsOrigins(config)).toEqual([
        'http://localhost:5173',
        'https://app.example.com',
      ]);
    });

    it('should remove duplicate origins', () => {
      const config = new ConfigService({
        CORS_ORIGINS:
          'http://localhost:5173,http://localhost:5173',
      });

      expect(getCorsOrigins(config)).toEqual([
        'http://localhost:5173',
      ]);
    });

    it.each([
      '',
      '   ',
      '*',
      'invalid-origin',
      'ftp://example.com',
      'https://example.com/path',
      'https://example.com?query=1',
      'https://example.com#section',
      'https://user:password@example.com',
    ])(
      'should reject invalid origin: %s',
      (origin) => {
        const config = new ConfigService({
          CORS_ORIGINS: origin,
        });

        expect(() =>
          getCorsOrigins(config),
        ).toThrow();
      },
    );
  });
});