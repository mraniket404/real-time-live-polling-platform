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
    count: jest.fn(),
    createQueryBuilder: jest.fn(),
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

  it('should calculate user role statistics', async () => {
    repositoryMock.count
      .mockResolvedValueOnce(10)
      .mockResolvedValueOnce(2)
      .mockResolvedValueOnce(3)
      .mockResolvedValueOnce(5);

    await expect(service.getStatistics()).resolves.toEqual({
      total: 10,
      admin: 2,
      host: 3,
      participant: 5,
    });
  });

  it('should paginate and return safe user fields', async () => {
    const queryBuilderMock = {
      andWhere: jest.fn().mockReturnThis(),
      select: jest.fn().mockReturnThis(),
      orderBy: jest.fn().mockReturnThis(),
      addOrderBy: jest.fn().mockReturnThis(),
      skip: jest.fn().mockReturnThis(),
      take: jest.fn().mockReturnThis(),
      getManyAndCount: jest.fn().mockResolvedValue([
        [{
          id: 'user-id',
          name: 'Test User',
          email: 'test@example.com',
          role: UserRole.PARTICIPANT,
          createdAt: new Date('2026-12-19T00:00:00.000Z'),
        }],
        1,
      ]),
    };

    repositoryMock.createQueryBuilder.mockReturnValue(
      queryBuilderMock,
    );

    const result = await service.findUsers({
      page: 1,
      limit: 10,
      search: 'test',
      role: UserRole.PARTICIPANT,
    });

    expect(result.data).toEqual([
      {
        id: 'user-id',
        name: 'Test User',
        email: 'test@example.com',
        role: UserRole.PARTICIPANT,
        createdAt: new Date('2026-12-19T00:00:00.000Z'),
      },
    ]);
    expect(result.meta.total).toBe(1);
  });
});