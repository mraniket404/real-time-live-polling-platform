
import {
  ConflictException,
  ForbiddenException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';

import { EntityManager } from 'typeorm';

import { Session } from '../sessions/entities/session.entity';

import { Poll } from '../polls/entities/poll.entity';

import { Option } from '../options/entities/option.entity';

import { SessionParticipant } from '../session-participants/entities/session-participant.entity';

import { SubmitResponseDto } from './dto/submit-response.dto';

import {
  ValidatedPollAnswer,
  validatePollAnswer,
} from './utils/answer-validation.util';

export interface LockedSubmissionContext {
  readonly session: Session;

  readonly poll: Poll;
}

export interface ValidatedSubmissionContext
  extends LockedSubmissionContext {
  readonly participantId: string;

  readonly validatedAnswer: ValidatedPollAnswer;
}

@Injectable()
export class SubmissionValidationService {
  async validateSubmission(
    manager: EntityManager,
    pollId: string,
    participantId: string,
    dto: SubmitResponseDto,
  ): Promise<ValidatedSubmissionContext> {
    const context =
      await this.getLockedSubmissionContext(
        manager,
        pollId,
        participantId,
      );

    const optionIds = await this.getPollOptionIds(
      manager,
      context.poll,
    );

    const validatedAnswer = validatePollAnswer(
      {
        type: context.poll.type,
        ratingMin: context.poll.ratingMin,
        ratingMax: context.poll.ratingMax,
        optionIds,
      },
      dto,
    );

    return {
      ...context,
      participantId,
      validatedAnswer,
    };
  }

  async getLockedSubmissionContext(
    manager: EntityManager,
    pollId: string,
    participantId: string,
  ): Promise<LockedSubmissionContext> {
    if (!manager.queryRunner?.isTransactionActive) {
      throw new Error(
        'Submission validation requires an active transaction',
      );
    }

    const pollReference = await manager
      .getRepository(Poll)
      .findOne({
        where: {
          id: pollId,
        },
        select: {
          id: true,
          sessionId: true,
        },
      });

    if (!pollReference) {
      throw new NotFoundException('Poll not found');
    }

    const session = await manager
      .getRepository(Session)
      .findOne({
        where: {
          id: pollReference.sessionId,
        },
        lock: {
          mode: 'pessimistic_read',
        },
      });

    if (!session) {
      throw new NotFoundException('Session not found');
    }

    const poll = await manager
      .getRepository(Poll)
      .findOne({
        where: {
          id: pollId,
          sessionId: session.id,
        },
        lock: {
          mode: 'pessimistic_read',
        },
      });

    if (!poll) {
      throw new NotFoundException('Poll not found');
    }

    await this.verifyMembership(
      manager,
      session.id,
      participantId,
    );

    if (session.status !== 'LIVE') {
      throw new ConflictException(
        'Session is not live',
      );
    }

    if (poll.status !== 'OPEN') {
      throw new ConflictException(
        'Poll is not open for submissions',
      );
    }

    return {
      session,
      poll,
    };
  }

  async verifyMembership(
    manager: EntityManager,
    sessionId: string,
    participantId: string,
  ): Promise<void> {
    const membership = await manager
      .getRepository(SessionParticipant)
      .findOne({
        where: {
          sessionId,
          participantId,
        },
      });

    if (!membership) {
      throw new ForbiddenException(
        'You must join the session before submitting a response',
      );
    }
  }

  private async getPollOptionIds(
    manager: EntityManager,
    poll: Poll,
  ): Promise<string[]> {
    if (
      poll.type !== 'SINGLE_CHOICE' &&
      poll.type !== 'MULTIPLE_CHOICE'
    ) {
      return [];
    }

    const options = await manager
      .getRepository(Option)
      .find({
        where: {
          pollId: poll.id,
        },
        select: {
          id: true,
        },
      });

    return options.map((option) => option.id);
  }
}
