import test from 'node:test';
import assert from 'node:assert/strict';
import { createSessionToken, hashPassword, verifyPassword } from '../src/auth';

test('hashes and verifies passwords without storing the plaintext', () => {
  const password = 'senha-segura-123';
  const hash = hashPassword(password);
  assert.notEqual(hash.digest, password);
  assert.equal(verifyPassword(password, hash), true);
  assert.equal(verifyPassword('senha-incorreta', hash), false);
});

test('rejects passwords shorter than eight characters', () => {
  assert.throws(() => hashPassword('curta'), /8 caracteres/);
});

test('creates high-entropy opaque session tokens', () => {
  const first = createSessionToken();
  const second = createSessionToken();
  assert.equal(first.length, 43);
  assert.notEqual(first, second);
});
