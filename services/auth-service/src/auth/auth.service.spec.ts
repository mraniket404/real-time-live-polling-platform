import { Test, TestingModule } from '@nestjs/testing';

import { ConflictException } from '@nestjs/common';

import { JwtService } from '@nestjs/jwt';

import { ConfigService } from '@nestjs/config';

import * as bcrypt from 'bcrypt';

import { AuthService } from './auth.service';

import { UsersService } from '../users/users.service';

import { UserRole } from '../users/enums/user-role.enum';

describe('AuthService', () => {
  let service: AuthService;

  const usersServiceMock = {
    findByEmail: jest.fn(),
    create: jest.fn(),
  };

  const jwtServiceMock = {
    signAsync: jest.fn(),
  };

  const registerDto = {
    name: 'Test User',
    email: 'test@example.com',
    password: 'ExamplePassword@123',
  };

  beforeEach(async () => {
    jest.resetAllMocks();

    const module: TestingModule =
      await Test.createTestingModule({
        providers: [
          AuthService,

          {
            provide: UsersService,
            useValue: usersServiceMock,
          },

          {
            provide: JwtService,
            useValue: jwtServiceMock,
          },

          {
            provide: ConfigService,
            useValue: {
              getOrThrow: jest.fn().mockReturnValue('900'),
            },
          },
        ],
      }).compile();

    service = module.get<AuthService>(AuthService);
  });

  it('should be defined', () => {
    expect(service).toBeDefined();
  });

  it('should register a user securely', async () => {
    usersServiceMock.findByEmail.mockResolvedValue(null);

    usersServiceMock.create.mockImplementation(
      (data: {
        name: string;
        email: string;
        passwordHash: string;
      }) => ({
        id: 'test-user-id',
        ...data,
        role: UserRole.PARTICIPANT,
      }),
    );

    const result = await service.register(registerDto);

    expect(result).toEqual({
      id: 'test-user-id',
      name: registerDto.name,
      email: registerDto.email,
      role: UserRole.PARTICIPANT,
    });

    const savedData =
      usersServiceMock.create.mock.calls[0][0] as {
        passwordHash: string;
      };

    expect(savedData.passwordHash).not.toBe(
      registerDto.password,
    );

    expect(
      await bcrypt.compare(
        registerDto.password,
        savedData.passwordHash,
      ),
    ).toBe(true);

    expect(result).not.toHaveProperty('passwordHash');

    expect(jwtServiceMock.signAsync)
      .not.toHaveBeenCalled();
  }, 15000);

  it('should reject duplicate email', async () => {
    usersServiceMock.findByEmail.mockResolvedValue({
      id: 'existing-user-id',
      email: registerDto.email,
    });

    await expect(
      service.register(registerDto),
    ).rejects.toBeInstanceOf(ConflictException);

    expect(usersServiceMock.create)
      .not.toHaveBeenCalled();
  });
});