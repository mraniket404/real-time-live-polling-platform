import { Test, TestingModule } from '@nestjs/testing';
import { getRepositoryToken } from '@nestjs/typeorm';

import { UsersService } from './users.service';
import { User } from './entities/user.entity';
import { UserRole } from './enums/user-role.enum';

describe('UsersService', () => {
  let service: UsersService;

  const repositoryMock = {
    findOne: jest.fn(),
    create: jest.fn(),
    save: jest.fn(),
  };

  beforeEach(async () => {
    jest.resetAllMocks();

    const module: TestingModule =
      await Test.createTestingModule({
        providers: [
          UsersService,
          {
            provide: getRepositoryToken(User),
            useValue: repositoryMock,
          },
        ],
      }).compile();

    service = module.get<UsersService>(UsersService);
  });

  it('should be defined', () => {
    expect(service).toBeDefined();
  });

  it('should find a user by email', async () => {
    const email = 'test@example.com';

    repositoryMock.findOne.mockResolvedValue({
      email,
    });

    const result = await service.findByEmail(email);

    expect(repositoryMock.findOne).toHaveBeenCalledWith({
      where: { email },
    });

    expect(result).toEqual({ email });
  });

  it('should assign PARTICIPANT role during creation', async () => {
    const data = {
      name: 'Test User',
      email: 'test@example.com',
      passwordHash: 'hashed-password',
    };

    const user = {
      ...data,
      role: UserRole.PARTICIPANT,
    };

    repositoryMock.create.mockReturnValue(user);
    repositoryMock.save.mockResolvedValue(user);

    const result = await service.create(data);

    expect(repositoryMock.create).toHaveBeenCalledWith({
      ...data,
      role: UserRole.PARTICIPANT,
    });

    expect(repositoryMock.save).toHaveBeenCalledWith(user);

    expect(result).toEqual(user);
  });
});