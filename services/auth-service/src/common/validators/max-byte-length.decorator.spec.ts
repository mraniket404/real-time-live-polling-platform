import { validate } from 'class-validator';
import { MaxByteLength } from './max-byte-length.decorator';

class TestDto {
  @MaxByteLength(72)
  password!: string;
}

describe('MaxByteLength', () => {
  it.each([
    ['a'.repeat(72), true],
    ['a'.repeat(73), false],
    ['😀'.repeat(18), true],
    ['😀'.repeat(19), false],
  ])('validates UTF-8 byte length correctly', async (value, expected) => {
    const dto = new TestDto();

    dto.password = value;

    const errors = await validate(dto);

    expect(errors.length === 0).toBe(expected);
  });

  it('rejects non-string values', async () => {
    const dto = Object.assign(new TestDto(), {
      password: 12345,
    });

    const errors = await validate(dto);

    expect(errors.length).toBeGreaterThan(0);
  });
});