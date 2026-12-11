import {
  generateJoinCode,
  JOIN_CODE_LENGTH,
} from './join-code.util';

describe('generateJoinCode', () => {
  it('should generate a six-character code', () => {
    expect(generateJoinCode()).toHaveLength(
      JOIN_CODE_LENGTH,
    );
  });

  it('should contain only allowed characters', () => {
    for (let index = 0; index < 100; index++) {
      expect(generateJoinCode()).toMatch(
        /^[ABCDEFGHJKLMNPQRSTUVWXYZ23456789]{6}$/,
      );
    }
  });

  it('should exclude confusing characters', () => {
    for (let index = 0; index < 100; index++) {
      expect(generateJoinCode()).not.toMatch(/[O0I1]/);
    }
  });

  it('should return a string', () => {
    expect(typeof generateJoinCode()).toBe('string');
  });
});