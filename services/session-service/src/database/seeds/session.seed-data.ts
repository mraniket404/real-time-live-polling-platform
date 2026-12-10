import { Session } from '../../sessions/entities/session.entity';
import { SessionStatus } from '../../sessions/enums/session-status.enum';
import { Poll } from '../../polls/entities/poll.entity';
import { PollType } from '../../polls/enums/poll-type.enum';
import { PollStatus } from '../../polls/enums/poll-status.enum';
import { Option } from '../../options/entities/option.entity';
import { SessionParticipant } from '../../session-participants/entities/session-participant.entity';

function createId(group: number, number: number): string {
  return `${String(group).padStart(8, '0')}-0000-4000-8000-${String(
    number,
  ).padStart(12, '0')}`;
}

const baseTime = new Date();

const minutesAgo = (minutes: number): Date =>
  new Date(baseTime.getTime() - minutes * 60_000);

const hostOneId = createId(0, 2);
const hostTwoId = createId(0, 3);

export const sessionIds = {
  workshop: createId(1, 1),
  quiz: createId(1, 2),
  webinar: createId(1, 3),
};

export const seedSessions: Partial<Session>[] = [
  {
    id: sessionIds.workshop,
    hostId: hostOneId,
    title: 'JavaScript Workshop',
    description: 'Interactive JavaScript learning session.',
    joinCode: 'JS2026',
    status: SessionStatus.LIVE,
    scheduledAt: minutesAgo(60),
    startedAt: minutesAgo(60),
    endedAt: null,
  },
  {
    id: sessionIds.quiz,
    hostId: hostTwoId,
    title: 'Full Stack Quiz',
    description: 'Full-stack development knowledge assessment.',
    joinCode: 'FS2026',
    status: SessionStatus.ENDED,
    scheduledAt: minutesAgo(180),
    startedAt: minutesAgo(180),
    endedAt: minutesAgo(120),
  },
  {
    id: sessionIds.webinar,
    hostId: hostOneId,
    title: 'Upcoming Tech Webinar',
    description: 'Upcoming technology discussion.',
    joinCode: 'TW2026',
    status: SessionStatus.DRAFT,
    scheduledAt: new Date(
      baseTime.getTime() + 24 * 60 * 60_000,
    ),
    startedAt: null,
    endedAt: null,
  },
];

export const seedPolls: Partial<Poll>[] = [
  {
    id: createId(2, 1),
    sessionId: sessionIds.workshop,
    question: 'Favourite JavaScript framework?',
    type: PollType.SINGLE_CHOICE,
    status: PollStatus.OPEN,
    position: 2,
    isQuiz: false,
    points: 0,
    openedAt: minutesAgo(15),
  },
  {
    id: createId(2, 2),
    sessionId: sessionIds.workshop,
    question: 'Which technologies do you use?',
    type: PollType.MULTIPLE_CHOICE,
    status: PollStatus.DRAFT,
    position: 3,
    isQuiz: false,
    points: 0,
  },
  {
    id: createId(2, 3),
    sessionId: sessionIds.workshop,
    question: 'Rate this workshop',
    type: PollType.RATING,
    status: PollStatus.CLOSED,
    position: 1,
    isQuiz: false,
    points: 0,
    ratingMin: 1,
    ratingMax: 5,
    openedAt: minutesAgo(50),
    closedAt: minutesAgo(20),
  },
  {
    id: createId(2, 4),
    sessionId: sessionIds.quiz,
    question: 'Which HTTP method creates a resource?',
    type: PollType.SINGLE_CHOICE,
    status: PollStatus.CLOSED,
    position: 1,
    isQuiz: true,
    points: 10,
    openedAt: minutesAgo(170),
    closedAt: minutesAgo(160),
  },
  {
    id: createId(2, 5),
    sessionId: sessionIds.quiz,
    question: 'Which are relational databases?',
    type: PollType.MULTIPLE_CHOICE,
    status: PollStatus.CLOSED,
    position: 2,
    isQuiz: true,
    points: 20,
    openedAt: minutesAgo(155),
    closedAt: minutesAgo(145),
  },
  {
    id: createId(2, 6),
    sessionId: sessionIds.quiz,
    question: 'What should we improve?',
    type: PollType.SHORT_TEXT,
    status: PollStatus.CLOSED,
    position: 3,
    isQuiz: false,
    points: 0,
    openedAt: minutesAgo(140),
    closedAt: minutesAgo(130),
  },
];

export const seedOptions: Partial<Option>[] = [
  // Poll 1
  { id: createId(3, 1), pollId: createId(2, 1), text: 'React', position: 1, isCorrect: false },
  { id: createId(3, 2), pollId: createId(2, 1), text: 'Angular', position: 2, isCorrect: false },
  { id: createId(3, 3), pollId: createId(2, 1), text: 'Vue', position: 3, isCorrect: false },
  { id: createId(3, 4), pollId: createId(2, 1), text: 'Svelte', position: 4, isCorrect: false },

  // Poll 2
  { id: createId(3, 5), pollId: createId(2, 2), text: 'JavaScript', position: 1, isCorrect: false },
  { id: createId(3, 6), pollId: createId(2, 2), text: 'TypeScript', position: 2, isCorrect: false },
  { id: createId(3, 7), pollId: createId(2, 2), text: 'Java', position: 3, isCorrect: false },
  { id: createId(3, 8), pollId: createId(2, 2), text: 'Python', position: 4, isCorrect: false },

  // Poll 4
  { id: createId(3, 9), pollId: createId(2, 4), text: 'GET', position: 1, isCorrect: false },
  { id: createId(3, 10), pollId: createId(2, 4), text: 'POST', position: 2, isCorrect: true },
  { id: createId(3, 11), pollId: createId(2, 4), text: 'DELETE', position: 3, isCorrect: false },
  { id: createId(3, 12), pollId: createId(2, 4), text: 'HEAD', position: 4, isCorrect: false },

  // Poll 5
  { id: createId(3, 13), pollId: createId(2, 5), text: 'PostgreSQL', position: 1, isCorrect: true },
  { id: createId(3, 14), pollId: createId(2, 5), text: 'MySQL', position: 2, isCorrect: true },
  { id: createId(3, 15), pollId: createId(2, 5), text: 'MongoDB', position: 3, isCorrect: false },
  { id: createId(3, 16), pollId: createId(2, 5), text: 'Redis', position: 4, isCorrect: false },
];

export const seedParticipants: Partial<SessionParticipant>[] =
  [sessionIds.workshop, sessionIds.quiz].flatMap(
    (sessionId, sessionIndex) =>
      Array.from({ length: 10 }, (_, index) => ({
        id: createId(4, sessionIndex * 10 + index + 1),
        sessionId,
        participantId: createId(0, index + 4),
        joinedAt: minutesAgo(
          sessionIndex === 0 ? 55 : 175,
        ),
      })),
  );