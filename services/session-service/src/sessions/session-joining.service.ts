import {
  Injectable,
  NotFoundException,
  ConflictException,
} from '@nestjs/common';

import { InjectRepository } from '@nestjs/typeorm';

import {
  Repository,
  In,
  EntityManager,
} from 'typeorm';

import { Session } from './entities/session.entity';
import { SessionStatus } from './enums/session-status.enum';

import { Poll } from '../polls/entities/poll.entity';
import { PollStatus } from '../polls/enums/poll-status.enum';

import { Option } from '../options/entities/option.entity';

import { SessionParticipant } from '../session-participants/entities/session-participant.entity';

import { JoinSessionDto } from './dto/join-session.dto';

import {
  JoinSessionResponseDto,
  ParticipantPollDto,
  ParticipantOptionDto,
  ParticipantSessionDto,
} from './dto/join-session-response.dto';

import { SessionStateResponseDto } from './dto/session-state-response.dto';

@Injectable()
export class SessionJoiningService {
  constructor(
    @InjectRepository(Session)
    private readonly sessionRepository: Repository<Session>,
  ) {}

  // JOIN LIVE SESSION

  async join(
    participantId: string,
    dto: JoinSessionDto,
  ): Promise<JoinSessionResponseDto> {
    return this.sessionRepository.manager.transaction(
      'READ COMMITTED',
      async (manager) => {
        const sessionRepository =
          manager.getRepository(Session);

        const participantRepository =
          manager.getRepository(SessionParticipant);

        const session = await sessionRepository.findOne({
          where: {
            joinCode: dto.joinCode,
          },
          lock: {
            mode: 'pessimistic_read',
          },
        });

        if (!session) {
          throw new NotFoundException(
            'Session not found',
          );
        }

        if (session.status !== SessionStatus.LIVE) {
          throw new ConflictException(
            'Only live sessions can be joined',
          );
        }

        const insertedRows = await manager.query<
          { id: string }[]
        >(
          `
            INSERT INTO session.session_participants (
              session_id,
              participant_id
            )
            VALUES ($1, $2)
            ON CONFLICT (session_id, participant_id)
            DO NOTHING
            RETURNING id
          `,
          [
            session.id,
            participantId,
          ],
        );

        const alreadyJoined =
          insertedRows.length === 0;

        const membership =
          await participantRepository.findOneOrFail({
            where: {
              sessionId: session.id,
              participantId,
            },
          });

        const activePolls =
          await this.getActivePolls(
            manager,
            session.id,
          );

        return {
          message: alreadyJoined
            ? 'Participant already joined this session'
            : 'Session joined successfully',

          alreadyJoined,
          participantId,
          joinedAt: membership.joinedAt,

          session:
            this.toParticipantSession(session),

          activePolls,
        };
      },
    );
  }

  // GET PARTICIPANT SESSION STATE

  async getState(
    participantId: string,
    sessionId: string,
  ): Promise<SessionStateResponseDto> {
    return this.sessionRepository.manager.transaction(
      'READ COMMITTED',
      async (manager) => {
        const sessionRepository =
          manager.getRepository(Session);

        const participantRepository =
          manager.getRepository(SessionParticipant);

        // Verify session existence.

        const session = await sessionRepository.findOne({
          where: {
            id: sessionId,
          },
          lock: {
            mode: 'pessimistic_read',
          },
        });

        if (!session) {
          throw new NotFoundException(
            'Session not found',
          );
        }

        // Verify participant membership.

        const membership =
          await participantRepository.findOne({
            where: {
              sessionId,
              participantId,
            },
          });

        if (!membership) {
          throw new NotFoundException(
            'Session not found',
          );
        }

        // Draft sessions are not accessible
        // through the participant endpoint.

        if (session.status === SessionStatus.DRAFT) {
          throw new NotFoundException(
            'Session not found',
          );
        }

        // Fetch active polls only for live sessions.

        const activePolls =
          session.status === SessionStatus.LIVE
            ? await this.getActivePolls(
                manager,
                session.id,
              )
            : [];

        return {
          participantId,

          joinedAt: membership.joinedAt,

          session:
            this.toParticipantSession(session),

          activePolls,
        };
      },
    );
  }

  // PARTICIPANT-SAFE SESSION MAPPING

  private toParticipantSession(
    session: Session,
  ): ParticipantSessionDto {
    return {
      id: session.id,
      title: session.title,
      description: session.description,
      status: session.status,
      startedAt: session.startedAt,
    };
  }

  // FETCH ACTIVE POLLS WITH SAFE OPTIONS

  private async getActivePolls(
    manager: EntityManager,
    sessionId: string,
  ): Promise<ParticipantPollDto[]> {
    const pollRepository =
      manager.getRepository(Poll);

    const optionRepository =
      manager.getRepository(Option);

    const polls = await pollRepository.find({
      where: {
        sessionId,
        status: PollStatus.OPEN,
      },
      order: {
        position: 'ASC',
        id: 'ASC',
      },
    });

    if (polls.length === 0) {
      return [];
    }

    const pollIds = polls.map(
      (poll) => poll.id,
    );

    const options = await optionRepository.find({
      select: {
        id: true,
        pollId: true,
        text: true,
        position: true,
      },
      where: {
        pollId: In(pollIds),
      },
      order: {
        position: 'ASC',
        id: 'ASC',
      },
    });

    const optionsByPoll =
      new Map<string, ParticipantOptionDto[]>();

    for (const option of options) {
      const pollOptions =
        optionsByPoll.get(option.pollId) ?? [];

      pollOptions.push({
        id: option.id,
        text: option.text,
        position: option.position,
      });

      optionsByPoll.set(
        option.pollId,
        pollOptions,
      );
    }

    return polls.map((poll) => ({
      id: poll.id,
      question: poll.question,
      type: poll.type,
      status: poll.status,
      isQuiz: poll.isQuiz,
      points: poll.points,
      position: poll.position,
      ratingMin: poll.ratingMin,
      ratingMax: poll.ratingMax,
      openedAt: poll.openedAt,
      options: optionsByPoll.get(poll.id) ?? [],
    }));
  }
}