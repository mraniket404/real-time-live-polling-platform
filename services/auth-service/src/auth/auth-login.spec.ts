import { UnauthorizedException } from '@nestjs/common';

import { JwtService } from '@nestjs/jwt';

import { ConfigService } from '@nestjs/config';

import * as bcrypt from 'bcrypt';

import { AuthService } from './auth.service';

import { UsersService } from '../users/users.service';

import { UserRole } from '../users/enums/user-role.enum';

describe('AuthService Login', () => {
  let service: AuthService;

  let passwordHash: string;

  const password = 'ExamplePassword@123';

  const usersServiceMock = {
    findByEmail: jest.fn(),
    findByEmailWithPassword: jest.fn(),
    create: jest.fn(),
  };

  const jwtServiceMock = {
    signAsync: jest.fn(),
  };

  const configService = new ConfigService({
    JWT_ACCESS_TOKEN_TTL: '900',
  });

  const loginDto = {
    email: 'test@example.com',
    password,
  };

  beforeAll(async () => {
    passwordHash = await bcrypt.hash(password, 12);

    service = new AuthService(
      usersServiceMock as unknown as UsersService,
      jwtServiceMock as unknown as JwtService,
      configService,
    );

    await service.onModuleInit();
  }, 15000);

  beforeEach(() => {
    jest.resetAllMocks();

    jwtServiceMock.signAsync.mockResolvedValue(
      'mock-signed-jwt',
    );
  });

  it.each([
    UserRole.ADMIN,
    UserRole.HOST,
    UserRole.PARTICIPANT,
  ])(
    'should issue a JWT for %s',
    async (role) => {
      usersServiceMock.findByEmailWithPassword
        .mockResolvedValue({
          id: 'test-user-id',
          name: 'Test User',
          email: loginDto.email,
          passwordHash,
          role,
        });

      const result = await service.login(loginDto);

      expect(jwtServiceMock.signAsync)
        .toHaveBeenCalledWith({
          sub: 'test-user-id',
          role,
        });

      expect(result).toEqual({
        accessToken: 'mock-signed-jwt',
        tokenType: 'Bearer',
        expiresIn: 900,

        user: {
          id: 'test-user-id',
          name: 'Test User',
          email: loginDto.email,
          role,
        },
      });

      expect(result.user)
        .not.toHaveProperty('passwordHash');

      expect(result.user)
        .not.toHaveProperty('password');
    },
    15000,
  );

  it('should reject incorrect password', async () => {
    usersServiceMock.findByEmailWithPassword
      .mockResolvedValue({
        id: 'test-user-id',
        passwordHash,
        role: UserRole.PARTICIPANT,
      });

    await expect(
      service.login({
        email: loginDto.email,
        password: 'WrongPassword@123',
      }),
    ).rejects.toBeInstanceOf(
      UnauthorizedException,
    );

    expect(jwtServiceMock.signAsync)
      .not.toHaveBeenCalled();
  }, 15000);

  it('should reject unknown email', async () => {
    usersServiceMock.findByEmailWithPassword
      .mockResolvedValue(null);

    await expect(
      service.login(loginDto),
    ).rejects.toBeInstanceOf(
      UnauthorizedException,
    );

    expect(jwtServiceMock.signAsync)
      .not.toHaveBeenCalled();
  }, 15000);

  it('should preserve password case sensitivity', async () => {
    usersServiceMock.findByEmailWithPassword
      .mockResolvedValue({
        id: 'test-user-id',
        passwordHash,
        role: UserRole.PARTICIPANT,
      });

    await expect(
      service.login({
        email: loginDto.email,
        password: password.toLowerCase(),
      }),
    ).rejects.toBeInstanceOf(
      UnauthorizedException,
    );

    expect(jwtServiceMock.signAsync)
      .not.toHaveBeenCalled();
  }, 15000);
});