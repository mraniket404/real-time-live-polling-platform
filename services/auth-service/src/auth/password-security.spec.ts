import * as bcrypt from 'bcrypt';

describe('Password Security', () => {
  const password = 'ExamplePassword@123';
  const saltRounds = 12;

  let passwordHash: string;

  beforeAll(async () => {
    passwordHash = await bcrypt.hash(
      password,
      saltRounds,
    );
  }, 15000);

  it('should not store plaintext password', () => {
    expect(passwordHash).not.toBe(password);
  });

  it('should generate a valid bcrypt hash', () => {
    expect(passwordHash).toHaveLength(60);
  });

  it('should use the configured cost factor', () => {
    expect(bcrypt.getRounds(passwordHash)).toBe(12);
  });

  it('should verify the correct password', async () => {
    const result = await bcrypt.compare(
      password,
      passwordHash,
    );

    expect(result).toBe(true);
  }, 15000);

  it('should reject an incorrect password', async () => {
    const result = await bcrypt.compare(
      'IncorrectPassword@123',
      passwordHash,
    );

    expect(result).toBe(false);
  }, 15000);

  it('should generate different hashes for the same password', async () => {
    const secondHash = await bcrypt.hash(
      password,
      saltRounds,
    );

    expect(secondHash).not.toBe(passwordHash);

    expect(
      await bcrypt.compare(password, secondHash),
    ).toBe(true);
  }, 15000);

  it('should preserve password case sensitivity', async () => {
    const result = await bcrypt.compare(
      password.toLowerCase(),
      passwordHash,
    );

    expect(result).toBe(false);
  }, 15000);

  it('should preserve password whitespace', async () => {
    const result = await bcrypt.compare(
      `${password} `,
      passwordHash,
    );

    expect(result).toBe(false);
  }, 15000);
});