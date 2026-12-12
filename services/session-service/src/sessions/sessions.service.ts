import { LifecycleEventService } from '../kafka/lifecycle-event.service';
import {
  Injectable,
  BadRequestException,
  NotFoundException,
  ConflictException,
  ServiceUnavailableException,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import {
  Repository,
  QueryFailedError,
} from 'typeorm';

import { Session } from './entities/session.entity';
import { SessionStatus } from './enums/session-status.enum';
import { CreateSessionDto } from './dto/create-session.dto';
import { UpdateSessionDto } from './dto/update-session.dto';
import { SessionQueryDto } from './dto/session-query.dto';
import { SessionResponseDto } from './dto/session-response.dto';
import { PaginatedSessionResponseDto } from './dto/paginated-session-response.dto';
import { generateJoinCode } from './utils/join-code.util';
import { Poll } from '../polls/entities/poll.entity';
import { PollStatus } from '../polls/enums/poll-status.enum';

interface PostgreSqlError {
  code?: string;
  detail?: string;
  constraint?: string;
}

@Injectable()
export class SessionsService {
  private readonly maxJoinCodeAttempts = 5;

  constructor(
    private readonly lifecycle: LifecycleEventService,
    @InjectRepository(Session)
    private readonly sessionRepository: Repository<Session>,
  ) {}

  // CREATE SESSION

  async create(
    hostId: string,
    dto: CreateSessionDto,
  ): Promise<SessionResponseDto> {
    const scheduledAt = this.parseScheduledAt(
      dto.scheduledAt,
    );

    for (
      let attempt = 0;
      attempt < this.maxJoinCodeAttempts;
      attempt++
    ) {
      const session = this.sessionRepository.create({
        hostId,
        title: dto.title,
        description: dto.description ?? null,
        joinCode: generateJoinCode(),
        status: SessionStatus.DRAFT,
        scheduledAt,
        startedAt: null,
        endedAt: null,
      });

      try {
        const savedSession =
          await this.sessionRepository.save(session);

        return this.toResponse(savedSession);
      } catch (error: unknown) {
        if (this.isJoinCodeCollision(error)) {
          continue;
        }

        throw error;
      }
    }

    throw new ServiceUnavailableException(
      'Unable to generate a unique join code. Please try again.',
    );
  }

  // LIST, SEARCH, FILTER AND PAGINATION

  async findAll(
    hostId: string,
    query: SessionQueryDto,
  ): Promise<PaginatedSessionResponseDto> {
    const { search, status, page, limit } = query;

    const queryBuilder = this.sessionRepository
      .createQueryBuilder('session')
      .where('session.hostId = :hostId', {
        hostId,
      });

    if (status) {
      queryBuilder.andWhere(
        'session.status = :status',
        { status },
      );
    }

    if (search) {
      queryBuilder.andWhere(
        `(
          STRPOS(LOWER(session.title), LOWER(:search)) > 0
          OR
          STRPOS(
            LOWER(COALESCE(session.description, '')),
            LOWER(:search)
          ) > 0
        )`,
        { search },
      );
    }

    queryBuilder
      .orderBy('session.createdAt', 'DESC')
      .addOrderBy('session.id', 'DESC')
      .skip((page - 1) * limit)
      .take(limit);

    const [sessions, total] =
      await queryBuilder.getManyAndCount();

    const totalPages = Math.ceil(total / limit);

    return {
      data: sessions.map((session) =>
        this.toResponse(session),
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

  // GET SESSION DETAILS

  async findOne(
    hostId: string,
    sessionId: string,
  ): Promise<SessionResponseDto> {
    const session = await this.sessionRepository.findOne({
      where: {
        id: sessionId,
        hostId,
      },
    });

    if (!session) {
      throw new NotFoundException(
        'Session not found',
      );
    }

    return this.toResponse(session);
  }

  // UPDATE DRAFT SESSION

  async update(
    hostId: string,
    sessionId: string,
    dto: UpdateSessionDto,
  ): Promise<SessionResponseDto> {
    if (
      dto.title === undefined &&
      dto.description === undefined &&
      dto.scheduledAt === undefined
    ) {
      throw new BadRequestException(
        'At least one field must be provided',
      );
    }

    return this.sessionRepository.manager.transaction(
      async (manager) => {
        const repository =
          manager.getRepository(Session);

        const session = await repository.findOne({
          where: {
            id: sessionId,
            hostId,
          },
          lock: {
            mode: 'pessimistic_write',
          },
        });

        if (!session) {
          throw new NotFoundException(
            'Session not found',
          );
        }

        if (session.status !== SessionStatus.DRAFT) {
          throw new ConflictException(
            'Only draft sessions can be updated',
          );
        }

        if (dto.title !== undefined) {
          session.title = dto.title;
        }

        if (dto.description !== undefined) {
          session.description = dto.description;
        }

        if (dto.scheduledAt !== undefined) {
          session.scheduledAt =
            this.parseScheduledAt(dto.scheduledAt);
        }

        const updatedSession =
          await repository.save(session);

        return this.toResponse(updatedSession);
      },
    );
  }

  // DELETE DRAFT SESSION

  async remove(
    hostId: string,
    sessionId: string,
  ): Promise<void> {
    try {
      await this.sessionRepository.manager.transaction(
        async (manager) => {
          const repository =
            manager.getRepository(Session);

          const session = await repository.findOne({
            where: {
              id: sessionId,
              hostId,
            },
            lock: {
              mode: 'pessimistic_write',
            },
          });

          if (!session) {
            throw new NotFoundException(
              'Session not found',
            );
          }

          if (session.status !== SessionStatus.DRAFT) {
            throw new ConflictException(
              'Only draft sessions can be deleted',
            );
          }

          await repository.delete({
            id: sessionId,
            hostId,
          });
        },
      );
    } catch (error: unknown) {
      if (error instanceof QueryFailedError) {
        const driverError =
          error.driverError as PostgreSqlError;

        if (driverError.code === '23503') {
          throw new ConflictException(
            'Session contains dependent records and cannot be deleted',
          );
        }
      }

      throw error;
    }
  }

  // START SESSION

  async start(
    hostId: string,
    sessionId: string,
  ): Promise<SessionResponseDto> {
    return this.sessionRepository.manager.transaction(
      async (manager) => {
        const repository =
          manager.getRepository(Session);

        const session = await repository.findOne({
          where: {
            id: sessionId,
            hostId,
          },
          lock: {
            mode: 'pessimistic_write',
          },
        });

        if (!session) {
          throw new NotFoundException(
            'Session not found',
          );
        }

        if (session.status !== SessionStatus.DRAFT) {
          throw new ConflictException(
            'Only draft sessions can be started',
          );
        }

        session.status = SessionStatus.LIVE;
        session.startedAt = new Date();

        const updatedSession =
          await repository.save(session);

        await this.lifecycle.publishSessionEvent(manager, 'session.started', session.id);

        return this.toResponse(updatedSession);
      },
    );
  }

  // END SESSION

  async end(
    hostId: string,
    sessionId: string,
  ): Promise<SessionResponseDto> {
    return this.sessionRepository.manager.transaction(
      async (manager) => {
        const repository =
          manager.getRepository(Session);

        const pollRepository =
          manager.getRepository(Poll);

        const session = await repository.findOne({
          where: {
            id: sessionId,
            hostId,
          },
          lock: {
            mode: 'pessimistic_write',
          },
        });

        if (!session) {
          throw new NotFoundException(
            'Session not found',
          );
        }

        if (session.status !== SessionStatus.LIVE) {
          throw new ConflictException(
            'Only live sessions can be ended',
          );
        }

        const endedAt = new Date();

        const openPolls = await pollRepository.find({
          where: { sessionId: session.id, status: PollStatus.OPEN },
          order: { id: 'ASC' },
        });

        // Close all currently open polls.

        await pollRepository.update(
          {
            sessionId: session.id,
            status: PollStatus.OPEN,
          },
          {
            status: PollStatus.CLOSED,
            closedAt: endedAt,
          },
        );

        for (const poll of openPolls) {
          await this.lifecycle.publishPollEvent(manager, 'poll.closed', session.id, poll.id);
        }

        // End the session.

        session.status = SessionStatus.ENDED;
        session.endedAt = endedAt;

        const updatedSession =
          await repository.save(session);

        await this.lifecycle.publishSessionEvent(manager, 'session.ended', session.id);

        return this.toResponse(updatedSession);
      },
    );
  }

  // DATE VALIDATION

  private parseScheduledAt(
    value?: string | null,
  ): Date | null {
    if (value === undefined || value === null) {
      return null;
    }

    const date = new Date(value);

    if (
      !/(Z|[+-]\d{2}:\d{2})$/i.test(value) ||
      Number.isNaN(date.getTime())
    ) {
      throw new BadRequestException(
        'scheduledAt must be a valid date-time with timezone',
      );
    }

    if (date.getTime() <= Date.now()) {
      throw new BadRequestException(
        'Scheduled time must be in the future',
      );
    }

    return date;
  }

  // JOIN CODE COLLISION CHECK

  private isJoinCodeCollision(
    error: unknown,
  ): boolean {
    if (!(error instanceof QueryFailedError)) {
      return false;
    }

    const driverError =
      error.driverError as PostgreSqlError;

    return (
      driverError.code === '23505' &&
      driverError.detail?.includes('(join_code)=') === true
    );
  }

  // RESPONSE MAPPING

  private toResponse(
    session: Session,
  ): SessionResponseDto {
    return {
      id: session.id,
      hostId: session.hostId,
      title: session.title,
      description: session.description,
      joinCode: session.joinCode,
      status: session.status,
      scheduledAt: session.scheduledAt,
      startedAt: session.startedAt,
      endedAt: session.endedAt,
      createdAt: session.createdAt,
      updatedAt: session.updatedAt,
    };
  }
}
