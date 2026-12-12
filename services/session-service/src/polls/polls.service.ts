import { LifecycleEventService } from '../kafka/lifecycle-event.service';
import {
  BadRequestException,
  ConflictException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';

import {
  DataSource,
  EntityManager,
  In,
  QueryFailedError,
} from 'typeorm';

import { Session } from '../sessions/entities/session.entity';
import { SessionStatus } from '../sessions/enums/session-status.enum';
import { Option } from '../options/entities/option.entity';

import { Poll } from './entities/poll.entity';
import { PollStatus } from './enums/poll-status.enum';
import { PollType } from './enums/poll-type.enum';

import { CreatePollDto } from './dto/create-poll.dto';
import { UpdatePollDto } from './dto/update-poll.dto';
import { PollResponseDto } from './dto/poll-response.dto';
import { PollQueryDto } from './dto/poll-query.dto';
import { PaginatedPollResponseDto } from './dto/paginated-poll-response.dto';

import { validatePollConfiguration } from './utils/poll-validation.util';

@Injectable()
export class PollsService {
  constructor(
    private readonly lifecycle: LifecycleEventService,
    private readonly dataSource: DataSource,
  ) {}

  // Create a new poll.
  async create(
    hostId: string,
    sessionId: string,
    dto: CreatePollDto,
  ): Promise<PollResponseDto> {
    validatePollConfiguration(dto);

    return this.dataSource.transaction(
      'READ COMMITTED',
      async (manager) => {
        const sessionRepository =
          manager.getRepository(Session);

        const pollRepository =
          manager.getRepository(Poll);

        const optionRepository =
          manager.getRepository(Option);

        const session =
          await sessionRepository.findOne({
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

        if (session.status === SessionStatus.ENDED) {
          throw new ConflictException(
            'Cannot create polls in an ended session',
          );
        }

        const result = await pollRepository
          .createQueryBuilder('poll')
          .select(
            'COALESCE(MAX(poll.position), 0)',
            'maxPosition',
          )
          .where(
            'poll.sessionId = :sessionId',
            { sessionId },
          )
          .getRawOne<{
            maxPosition: string | number;
          }>();

        const nextPosition =
          Number(result?.maxPosition ?? 0) + 1;

        const poll = pollRepository.create({
          sessionId,
          question: dto.question,
          type: dto.type,
          status: PollStatus.DRAFT,
          isQuiz: dto.isQuiz ?? false,
          points: dto.points ?? 0,
          position: nextPosition,
          ratingMin: dto.ratingMin ?? null,
          ratingMax: dto.ratingMax ?? null,
          openedAt: null,
          closedAt: null,
        });

        const savedPoll =
          await pollRepository.save(poll);

        const optionEntities = (
          dto.options ?? []
        ).map((option, index) =>
          optionRepository.create({
            pollId: savedPoll.id,
            text: option.text,
            isCorrect: option.isCorrect ?? false,
            position: index + 1,
          }),
        );

        const savedOptions =
          optionEntities.length > 0
            ? await optionRepository.save(
                optionEntities,
              )
            : [];

        return this.toPollResponse(
          savedPoll,
          savedOptions,
        );
      },
    );
  }

  // Retrieve filtered and paginated polls.
  async findAll(
    hostId: string,
    sessionId: string,
    query: PollQueryDto,
  ): Promise<PaginatedPollResponseDto> {
    return this.dataSource.transaction(
      'REPEATABLE READ',
      async (manager) => {
        const sessionRepository =
          manager.getRepository(Session);

        const pollRepository =
          manager.getRepository(Poll);

        const optionRepository =
          manager.getRepository(Option);

        // Verify session ownership.
        const session =
          await sessionRepository.findOne({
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

        const { page, limit } = query;

        const queryBuilder = pollRepository
          .createQueryBuilder('poll')
          .where(
            'poll.sessionId = :sessionId',
            { sessionId },
          );

        // Search by question.
        if (query.search) {
          queryBuilder.andWhere(
            'STRPOS(LOWER(poll.question), LOWER(:search)) > 0',
            {
              search: query.search,
            },
          );
        }

        // Filter by poll type.
        if (query.type !== undefined) {
          queryBuilder.andWhere(
            'poll.type = :type',
            {
              type: query.type,
            },
          );
        }

        // Filter by poll status.
        if (query.status !== undefined) {
          queryBuilder.andWhere(
            'poll.status = :status',
            {
              status: query.status,
            },
          );
        }

        // Filter quiz or normal polls.
        if (query.isQuiz !== undefined) {
          queryBuilder.andWhere(
            'poll.isQuiz = :isQuiz',
            {
              isQuiz: query.isQuiz,
            },
          );
        }

        // Apply stable ordering and pagination.
        const [polls, total] = await queryBuilder
          .orderBy('poll.position', 'ASC')
          .addOrderBy('poll.id', 'ASC')
          .skip((page - 1) * limit)
          .take(limit)
          .getManyAndCount();

        const totalPages =
          Math.ceil(total / limit);

        const meta = {
          page,
          limit,
          total,
          totalPages,
          hasNextPage: page < totalPages,
          hasPreviousPage: page > 1,
        };

        // Return an empty paginated response.
        if (polls.length === 0) {
          return {
            data: [],
            meta,
          };
        }

        const pollIds = polls.map(
          (poll) => poll.id,
        );

        // Fetch options only for the current page.
        const options =
          await optionRepository.find({
            where: {
              pollId: In(pollIds),
            },
            order: {
              position: 'ASC',
              id: 'ASC',
            },
          });

        const optionsByPollId =
          new Map<string, Option[]>();

        for (const option of options) {
          const existing =
            optionsByPollId.get(option.pollId);

          if (existing) {
            existing.push(option);
          } else {
            optionsByPollId.set(
              option.pollId,
              [option],
            );
          }
        }

        const data = polls.map((poll) =>
          this.toPollResponse(
            poll,
            optionsByPollId.get(poll.id) ?? [],
          ),
        );

        return {
          data,
          meta,
        };
      },
    );
  }

  // Retrieve one poll owned by the host.
  async findOne(
    hostId: string,
    pollId: string,
  ): Promise<PollResponseDto> {
    return this.dataSource.transaction(
      'REPEATABLE READ',
      async (manager) => {
        const pollRepository =
          manager.getRepository(Poll);

        const poll = await pollRepository
          .createQueryBuilder('poll')
          .innerJoin(
            Session,
            'session',
            'session.id = poll.sessionId',
          )
          .where('poll.id = :pollId', {
            pollId,
          })
          .andWhere(
            'session.hostId = :hostId',
            { hostId },
          )
          .getOne();

        if (!poll) {
          throw new NotFoundException(
            'Poll not found',
          );
        }

        const options =
          await this.findPollOptions(
            manager,
            poll.id,
          );

        return this.toPollResponse(
          poll,
          options,
        );
      },
    );
  }

  // Update an owned draft poll.
  async update(
    hostId: string,
    pollId: string,
    dto: UpdatePollDto,
  ): Promise<PollResponseDto> {
    if (
      !Object.values(dto).some(
        (value) => value !== undefined,
      )
    ) {
      throw new BadRequestException(
        'At least one field must be provided',
      );
    }

    return this.dataSource.transaction(
      'READ COMMITTED',
      async (manager) => {
        const { session, poll } =
          await this.lockOwnedPoll(
            manager,
            hostId,
            pollId,
          );

        this.assertEditablePoll(
          session,
          poll,
        );

        const pollRepository =
          manager.getRepository(Poll);

        const optionRepository =
          manager.getRepository(Option);

        const existingOptions =
          await this.findPollOptions(
            manager,
            pollId,
          );

        const nextType =
          dto.type ?? poll.type;

        const typeChanged =
          nextType !== poll.type;

        const isChoicePoll =
          nextType === PollType.SINGLE_CHOICE ||
          nextType === PollType.MULTIPLE_CHOICE;

        const nextIsQuiz =
          dto.isQuiz ??
          (isChoicePoll ? poll.isQuiz : false);

        const nextPoints =
          dto.points ??
          (nextIsQuiz ? poll.points : 0);

        const nextOptions =
          dto.options ??
          (
            isChoicePoll
              ? existingOptions.map(
                  (option) => ({
                    text: option.text,
                    isCorrect: nextIsQuiz
                      ? option.isCorrect
                      : false,
                  }),
                )
              : []
          );

        // Merge existing and incoming configuration.
        const configuration: CreatePollDto = {
          question:
            dto.question ?? poll.question,

          type: nextType,

          isQuiz: nextIsQuiz,

          points: nextPoints,

          ratingMin:
            dto.ratingMin ??
            (
              nextType === PollType.RATING
                ? poll.ratingMin ?? undefined
                : undefined
            ),

          ratingMax:
            dto.ratingMax ??
            (
              nextType === PollType.RATING
                ? poll.ratingMax ?? undefined
                : undefined
            ),

          options: nextOptions,
        };

        // Validate the resulting configuration.
        validatePollConfiguration(
          configuration,
        );

        poll.question =
          configuration.question;

        poll.type =
          configuration.type;

        poll.isQuiz =
          configuration.isQuiz ?? false;

        poll.points =
          configuration.points ?? 0;

        poll.ratingMin =
          configuration.ratingMin ?? null;

        poll.ratingMax =
          configuration.ratingMax ?? null;

        const savedPoll =
          await pollRepository.save(poll);

        let savedOptions = existingOptions;

        const replaceOptions =
          dto.options !== undefined ||
          typeChanged;

        if (replaceOptions) {
          await optionRepository.delete({
            pollId,
          });

          const newOptions =
            nextOptions.map(
              (option, index) =>
                optionRepository.create({
                  pollId,
                  text: option.text,
                  isCorrect:
                    option.isCorrect ?? false,
                  position: index + 1,
                }),
            );

          savedOptions =
            newOptions.length > 0
              ? await optionRepository.save(
                  newOptions,
                )
              : [];
        } else if (
          !nextIsQuiz &&
          existingOptions.some(
            (option) => option.isCorrect,
          )
        ) {
          await optionRepository.update(
            { pollId },
            { isCorrect: false },
          );

          savedOptions =
            existingOptions.map((option) => {
              option.isCorrect = false;
              return option;
            });
        }

        return this.toPollResponse(
          savedPoll,
          savedOptions,
        );
      },
    );
  }

  // Delete an owned draft poll.
  async remove(
    hostId: string,
    pollId: string,
  ): Promise<void> {
    try {
      await this.dataSource.transaction(
        'READ COMMITTED',
        async (manager) => {
          const { session, poll } =
            await this.lockOwnedPoll(
              manager,
              hostId,
              pollId,
            );

          this.assertEditablePoll(
            session,
            poll,
          );

          const optionRepository =
            manager.getRepository(Option);

          const pollRepository =
            manager.getRepository(Poll);

          // Delete dependent options first.
          await optionRepository.delete({
            pollId,
          });

          await pollRepository.delete({
            id: pollId,
          });
        },
      );
    } catch (error) {
      if (
        error instanceof QueryFailedError &&
        error.driverError?.code === '23503'
      ) {
        throw new ConflictException(
          'Poll cannot be deleted because dependent records exist',
        );
      }

      throw error;
    }
  }

  // Open an owned draft poll.
  async open(
    hostId: string,
    pollId: string,
  ): Promise<PollResponseDto> {
    return this.dataSource.transaction(
      'READ COMMITTED',
      async (manager) => {
        const { session, poll } =
          await this.lockOwnedPoll(
            manager,
            hostId,
            pollId,
          );

        if (
          session.status !== SessionStatus.LIVE
        ) {
          throw new ConflictException(
            'Poll can only be opened in a live session',
          );
        }

        if (poll.status !== PollStatus.DRAFT) {
          throw new ConflictException(
            'Only draft polls can be opened',
          );
        }

        const options =
          await this.findPollOptions(
            manager,
            pollId,
          );

        // Revalidate configuration before going live.
        validatePollConfiguration({
          question: poll.question,
          type: poll.type,
          isQuiz: poll.isQuiz,
          points: poll.points,
          ratingMin:
            poll.ratingMin ?? undefined,
          ratingMax:
            poll.ratingMax ?? undefined,
          options: options.map((option) => ({
            text: option.text,
            isCorrect: option.isCorrect,
          })),
        });

        poll.status = PollStatus.OPEN;
        poll.openedAt = new Date();
        poll.closedAt = null;

        const savedPoll =
          await manager
            .getRepository(Poll)
            .save(poll);

        await this.lifecycle.publishPollEvent(manager, 'poll.opened', session.id, poll.id);

        return this.toPollResponse(
          savedPoll,
          options,
        );
      },
    );
  }

  // Close an owned open poll.
  async close(
    hostId: string,
    pollId: string,
  ): Promise<PollResponseDto> {
    return this.dataSource.transaction(
      'READ COMMITTED',
      async (manager) => {
        const { session, poll } =
          await this.lockOwnedPoll(
            manager,
            hostId,
            pollId,
          );

        if (
          session.status !== SessionStatus.LIVE
        ) {
          throw new ConflictException(
            'Poll can only be closed in a live session',
          );
        }

        if (poll.status !== PollStatus.OPEN) {
          throw new ConflictException(
            'Only open polls can be closed',
          );
        }

        poll.status = PollStatus.CLOSED;
        poll.closedAt = new Date();

        const savedPoll =
          await manager
            .getRepository(Poll)
            .save(poll);

        const options =
          await this.findPollOptions(
            manager,
            pollId,
          );

        await this.lifecycle.publishPollEvent(manager, 'poll.closed', session.id, poll.id);

        return this.toPollResponse(
          savedPoll,
          options,
        );
      },
    );
  }

  // Retrieve ordered options.
  private async findPollOptions(
    manager: EntityManager,
    pollId: string,
  ): Promise<Option[]> {
    return manager
      .getRepository(Option)
      .find({
        where: {
          pollId,
        },
        order: {
          position: 'ASC',
          id: 'ASC',
        },
      });
  }

  // Lock the session first, followed by the poll.
  private async lockOwnedPoll(
    manager: EntityManager,
    hostId: string,
    pollId: string,
  ): Promise<{
    session: Session;
    poll: Poll;
  }> {
    const pollRepository =
      manager.getRepository(Poll);

    const sessionRepository =
      manager.getRepository(Session);

    const existingPoll =
      await pollRepository.findOne({
        where: {
          id: pollId,
        },
      });

    if (!existingPoll) {
      throw new NotFoundException(
        'Poll not found',
      );
    }

    const session =
      await sessionRepository.findOne({
        where: {
          id: existingPoll.sessionId,
          hostId,
        },
        lock: {
          mode: 'pessimistic_write',
        },
      });

    if (!session) {
      throw new NotFoundException(
        'Poll not found',
      );
    }

    // Re-read the poll after acquiring the session lock.
    const poll =
      await pollRepository.findOne({
        where: {
          id: pollId,
          sessionId: session.id,
        },
        lock: {
          mode: 'pessimistic_write',
        },
      });

    if (!poll) {
      throw new NotFoundException(
        'Poll not found',
      );
    }

    return {
      session,
      poll,
    };
  }

  // Only draft polls are editable.
  private assertEditablePoll(
    session: Session,
    poll: Poll,
  ): void {
    if (
      session.status === SessionStatus.ENDED
    ) {
      throw new ConflictException(
        'Cannot modify polls in an ended session',
      );
    }

    if (poll.status !== PollStatus.DRAFT) {
      throw new ConflictException(
        'Only draft polls can be modified',
      );
    }
  }

  // Convert database entities to a host response.
  private toPollResponse(
    poll: Poll,
    options: Option[],
  ): PollResponseDto {
    return {
      id: poll.id,
      sessionId: poll.sessionId,
      question: poll.question,
      type: poll.type,
      status: poll.status,
      isQuiz: poll.isQuiz,
      points: poll.points,
      position: poll.position,
      ratingMin: poll.ratingMin,
      ratingMax: poll.ratingMax,
      openedAt: poll.openedAt,
      closedAt: poll.closedAt,
      createdAt: poll.createdAt,
      updatedAt: poll.updatedAt,

      options: [...options]
        .sort(
          (a, b) => a.position - b.position,
        )
        .map((option) => ({
          id: option.id,
          text: option.text,
          isCorrect: option.isCorrect,
          position: option.position,
        })),
    };
  }
}
