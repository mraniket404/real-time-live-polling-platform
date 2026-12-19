import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';

import { User } from './entities/user.entity';
import { UserRole } from './enums/user-role.enum';
import { UserQueryDto } from './dto/user-query.dto';
import { UserStatisticsDto } from './dto/user-statistics.dto';
import { PaginatedUserResponseDto } from './dto/paginated-user-response.dto';
import { AdminUserResponseDto } from './dto/admin-user-response.dto';

interface CreateUserData {
  name: string;
  email: string;
  passwordHash: string;
}

@Injectable()
export class UsersService {
  constructor(
    @InjectRepository(User)
    private readonly usersRepository: Repository<User>,
  ) {}

  async findByEmail(email: string): Promise<User | null> {
    return this.usersRepository.findOne({
      where: { email },
    });
  }

  async findByEmailWithPassword(
    email: string,
  ): Promise<User | null> {
    return this.usersRepository
      .createQueryBuilder('user')
      .addSelect('user.passwordHash')
      .where('user.email = :email', { email })
      .getOne();
  }

  async findById(id: string): Promise<User | null> {
    return this.usersRepository.findOne({
      where: { id },
    });
  }

  async getStatistics(): Promise<UserStatisticsDto> {
    const [total, admins, hosts, participants] =
      await Promise.all([
        this.usersRepository.count(),
        this.usersRepository.count({
          where: { role: UserRole.ADMIN },
        }),
        this.usersRepository.count({
          where: { role: UserRole.HOST },
        }),
        this.usersRepository.count({
          where: { role: UserRole.PARTICIPANT },
        }),
      ]);

    return {
      total,
      admin: admins,
      host: hosts,
      participant: participants,
    };
  }

  async findUsers(
    query: UserQueryDto,
  ): Promise<PaginatedUserResponseDto> {
    const { search, role, page, limit } = query;

    const queryBuilder =
      this.usersRepository.createQueryBuilder('user');

    if (role) {
      queryBuilder.andWhere(
        'user.role = :role',
        { role },
      );
    }

    if (search) {
      queryBuilder.andWhere(
        `(
          STRPOS(LOWER(user.name), LOWER(:search)) > 0
          OR
          STRPOS(LOWER(user.email), LOWER(:search)) > 0
        )`,
        { search },
      );
    }

    queryBuilder
      .select([
        'user.id',
        'user.name',
        'user.email',
        'user.role',
        'user.createdAt',
      ])
      .orderBy('user.createdAt', 'DESC')
      .addOrderBy('user.id', 'DESC')
      .skip((page - 1) * limit)
      .take(limit);

    const [users, total] =
      await queryBuilder.getManyAndCount();

    const totalPages =
      total === 0 ? 0 : Math.ceil(total / limit);

    return {
      data: users.map((user) =>
        this.toAdminResponse(user),
      ),
      meta: {
        page,
        limit,
        total,
        totalPages,
        hasNextPage: page < totalPages,
        hasPreviousPage: page > 1,
      },
    };
  }

  private toAdminResponse(
    user: User,
  ): AdminUserResponseDto {
    return {
      id: user.id,
      name: user.name,
      email: user.email,
      role: user.role,
      createdAt: user.createdAt,
    };
  }

  async create(data: CreateUserData): Promise<User> {
    const user = this.usersRepository.create({
      name: data.name,
      email: data.email,
      passwordHash: data.passwordHash,
      role: UserRole.PARTICIPANT,
    });

    return this.usersRepository.save(user);
  }
}