import { UnauthorizedException } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { JwtService } from '@nestjs/jwt';

import { AuthService } from './auth.service';

import { UsersService } from '../users/users.service';
import { UserRole } from '../users/enums/user-role.enum';

describe('AuthService - Profile', () => {
  let authService: AuthService;

  const usersService = {
    findById: jest.fn(),
  };

  const userId =
    '00000000-0000-4000-8000-000000000004';

  const mockUser = {
    id: userId,
    name: 'Test Participant',
    email: 'participant@example.com',
    passwordHash: 'sensitive-password-hash',
    role: UserRole.PARTICIPANT,
    createdAt: new Date(),
    updatedAt: new Date(),
  };

  beforeEach(() => {
    jest.resetAllMocks();

    authService = new AuthService(
      usersService as unknown as UsersService,
      {} as JwtService,
      new ConfigService(),
    );
  });

  it('should be defined', () => {
    expect(authService).toBeDefined();
  });

  it.each([
    UserRole.ADMIN,
    UserRole.HOST,
    UserRole.PARTICIPANT,
  ])(
    'should return profile for %s',
    async (role) => {
      usersService.findById.mockResolvedValue({
        ...mockUser,
        role,
      });

      const result = await authService.getProfile({
        userId,
        role,
      });

      expect(result).toEqual({
        id: userId,
        name: mockUser.name,
        email: mockUser.email,
        role,
      });
    },
  );

  it('should query using authenticated user ID', async () => {
    usersService.findById.mockResolvedValue(mockUser);

    await authService.getProfile({
      userId,
      role: UserRole.PARTICIPANT,
    });

    expect(
      usersService.findById,
    ).toHaveBeenCalledWith(userId);
  });

  it('should reject a deleted or missing account', async () => {
    usersService.findById.mockResolvedValue(null);

    await expect(
      authService.getProfile({
        userId,
        role: UserRole.PARTICIPANT,
      }),
    ).rejects.toThrow(UnauthorizedException);
  });

  it('should reject outdated role claims', async () => {
    usersService.findById.mockResolvedValue({
      ...mockUser,
      role: UserRole.PARTICIPANT,
    });

    await expect(
      authService.getProfile({
        userId,
        role: UserRole.HOST,
      }),
    ).rejects.toThrow(UnauthorizedException);
  });

  it('should not expose password hash', async () => {
    usersService.findById.mockResolvedValue(mockUser);

    const result = await authService.getProfile({
      userId,
      role: UserRole.PARTICIPANT,
    });

    expect(result).not.toHaveProperty('passwordHash');
    expect(result).not.toHaveProperty('password');
  });

  it('should return only approved response fields', async () => {
    usersService.findById.mockResolvedValue(mockUser);

    const result = await authService.getProfile({
      userId,
      role: UserRole.PARTICIPANT,
    });

    expect(Object.keys(result).sort()).toEqual(
      ['id', 'name', 'email', 'role'].sort(),
    );
  });

  it('should propagate unexpected database errors', async () => {
    usersService.findById.mockRejectedValue(
      new Error('Database unavailable'),
    );

    await expect(
      authService.getProfile({
        userId,
        role: UserRole.PARTICIPANT,
      }),
    ).rejects.toThrow('Database unavailable');
  });
});