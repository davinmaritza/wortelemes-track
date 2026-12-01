import test from 'node:test';
import assert from 'node:assert/strict';
import {
  createSessionToken,
  verifySessionToken,
  verifyPinValue,
  SESSION_DURATION_MS,
} from '../src/lib/auth-token.ts';

test('verifyPinValue accepts the expected PIN only', () => {
  assert.equal(verifyPinValue('secret-pin', 'secret-pin'), true);
  assert.equal(verifyPinValue('wrong-pin', 'secret-pin'), false);
  assert.equal(verifyPinValue('', 'secret-pin'), false);
});

test('session token round-trips with the same secret', () => {
  const now = 1_700_000_000_000;
  const token = createSessionToken('unit-secret', now);
  assert.equal(verifySessionToken(token, 'unit-secret', now), true);
});

test('session token rejects a different secret', () => {
  const token = createSessionToken('unit-secret');
  assert.equal(verifySessionToken(token, 'other-secret'), false);
});

test('session token rejects expiry', () => {
  const now = 1_700_000_000_000;
  const token = createSessionToken('unit-secret', now);
  assert.equal(verifySessionToken(token, 'unit-secret', now + SESSION_DURATION_MS + 1), false);
});

test('session token rejects malformed values', () => {
  assert.equal(verifySessionToken(undefined, 'unit-secret'), false);
  assert.equal(verifySessionToken('broken', 'unit-secret'), false);
  assert.equal(verifySessionToken('admin.1.bad', 'unit-secret'), false);
});
