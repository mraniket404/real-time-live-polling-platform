import { randomInt } from 'node:crypto';

const JOIN_CODE_CHARACTERS =
  'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';

export const JOIN_CODE_LENGTH = 6;

export function generateJoinCode(): string {
  let joinCode = '';

  for (let index = 0; index < JOIN_CODE_LENGTH; index++) {
    const randomIndex = randomInt(
      JOIN_CODE_CHARACTERS.length,
    );

    joinCode += JOIN_CODE_CHARACTERS[randomIndex];
  }

  return joinCode;
}