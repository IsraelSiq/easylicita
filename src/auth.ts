import { randomBytes, scryptSync, timingSafeEqual } from 'node:crypto';

export interface PasswordHash {
  salt: string;
  digest: string;
}

export function hashPassword(password: string): PasswordHash {
  if (!password || password.length < 8) {
    throw new Error('Senha deve ter pelo menos 8 caracteres.');
  }
  const salt = randomBytes(16).toString('hex');
  const digest = scryptSync(password, salt, 64).toString('hex');
  return { salt, digest };
}

export function verifyPassword(password: string, passwordHash: PasswordHash): boolean {
  try {
    const expected = Buffer.from(passwordHash.digest, 'hex');
    const actual = scryptSync(password, passwordHash.salt, 64);
    return expected.length === actual.length && timingSafeEqual(expected, actual);
  } catch {
    return false;
  }
}

export function createSessionToken(): string {
  return randomBytes(32).toString('base64url');
}
