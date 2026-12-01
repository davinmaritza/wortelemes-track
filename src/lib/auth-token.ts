import { createHash, createHmac, timingSafeEqual } from 'node:crypto';

export const SESSION_DURATION_MS = 8 * 60 * 60 * 1000;

export function hashPin(pin: string): Buffer {
  return createHash('sha256').update(pin).digest();
}

export function verifyPinValue(input: string, expected: string): boolean {
  if (!input || !expected) return false;
  return timingSafeEqual(hashPin(input), hashPin(expected));
}

export function createSessionToken(secret: string, nowMs: number = Date.now()): string {
  const expiresAt = nowMs + SESSION_DURATION_MS;
  const payload = `admin.${expiresAt}`;
  const signature = createHmac('sha256', secret).update(payload).digest('base64url');
  return `${payload}.${signature}`;
}

export function verifySessionToken(token: string | undefined, secret: string, nowMs: number = Date.now()): boolean {
  if (!token || !secret) return false;

  const separator = token.lastIndexOf('.');
  if (separator <= 0 || separator === token.length - 1) return false;
  const payload = token.slice(0, separator);
  const signature = token.slice(separator + 1);

  const expected = createHmac('sha256', secret).update(payload).digest('base64url');
  const receivedBuffer = Buffer.from(signature);
  const expectedBuffer = Buffer.from(expected);
  if (receivedBuffer.length !== expectedBuffer.length) return false;
  if (!timingSafeEqual(receivedBuffer, expectedBuffer)) return false;

  const expiresAt = Number(payload.split('.')[1]);
  return Number.isFinite(expiresAt) && expiresAt > nowMs;
}
