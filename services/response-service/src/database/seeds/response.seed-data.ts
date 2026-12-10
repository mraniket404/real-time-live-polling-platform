export function createId(
  group: number,
  number: number,
): string {
  return `${String(group).padStart(8, '0')}-0000-4000-8000-${String(
    number,
  ).padStart(12, '0')}`;
}

export interface SeedAnswer {
  id: string;
  eventId: string;
  pollId: string;
  participantId: string;
  optionIds: string[];
  ratingValue: number | null;
  textAnswer: string | null;
  score: number;
  responseDelaySeconds: number;
}

export const seedAnswers: SeedAnswer[] = [];

const feedbackMessages = [
  'More practical examples.',
  'Include additional coding exercises.',
  'The session was very helpful.',
  'Provide detailed documentation.',
  'More time for questions.',
  'Include real-world projects.',
];

const frameworkOptions = [1, 1, 2, 1, 3, 4];

let responseNumber = 1;

for (const pollNumber of [1, 3, 4, 5, 6]) {
  for (let index = 0; index < 6; index++) {
    const answer: SeedAnswer = {
      id: createId(5, responseNumber),
      eventId: createId(6, responseNumber),
      pollId: createId(2, pollNumber),
      participantId: createId(0, index + 4),
      optionIds: [],
      ratingValue: null,
      textAnswer: null,
      score: 0,
      responseDelaySeconds: 10 + index * 5,
    };

    switch (pollNumber) {
      case 1:
        answer.optionIds = [
          createId(3, frameworkOptions[index]),
        ];
        break;

      case 3:
        answer.ratingValue = [5, 4, 3, 5, 4, 5][index];
        break;

      case 4: {
        const correct = index % 3 !== 0;

        answer.optionIds = [
          createId(3, correct ? 10 : 9),
        ];

        answer.score = correct ? 10 : 0;
        break;
      }

      case 5: {
        const correct = index % 2 === 0;

        answer.optionIds = correct
          ? [createId(3, 13), createId(3, 14)]
          : [createId(3, 13), createId(3, 15)];

        answer.score = correct ? 20 : 0;
        break;
      }

      case 6:
        answer.textAnswer = feedbackMessages[index];
        break;
    }

    seedAnswers.push(answer);
    responseNumber++;
  }
}