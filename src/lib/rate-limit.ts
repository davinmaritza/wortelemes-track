import { createHash } from 'node:crypto';
import { NextRequest, NextResponse } from 'next/server';
import { supabaseAdmin } from '@/lib/supabase/server';

export const AUTH_RATE_LIMIT = { max: 10, windowMs: 15 * 60 * 1000 };
export const WRITE_RATE_LIMIT = { max: 60, windowMs: 15 * 60 * 1000 };

type RateLimitResult = {
  allowed: boolean;
  remaining: number;
  resetAt: string;
};

type RpcRow = {
  allowed: boolean;
  remaining: number;
  reset_at: string;
};

type Counter = {
  attempts: number;
  windowStart: number;
};

const memoryCounters = new Map<string, Counter>();

function clientKey(req: NextRequest, scope: string): string {
  const forwarded = req.headers.get('x-forwarded-for');
  const address = forwarded?.split(',')[0]?.trim()
    || req.headers.get('x-real-ip')
    || 'unknown';
  const hash = createHash('sha256').update(address).digest('hex').slice(0, 24);
  return `${scope}:${hash}`;
}

function checkMemory(key: string, max: number, windowMs: number, now: number): RateLimitResult {
  const current = memoryCounters.get(key);
  const resetAt = new Date(now + windowMs).toISOString();

  if (!current || now - current.windowStart >= windowMs) {
    memoryCounters.set(key, { attempts: 1, windowStart: now });
    return { allowed: true, remaining: max - 1, resetAt };
  }

  if (current.attempts >= max) {
    return {
      allowed: false,
      remaining: 0,
      resetAt: new Date(current.windowStart + windowMs).toISOString(),
    };
  }

  current.attempts += 1;
  return {
    allowed: true,
    remaining: max - current.attempts,
    resetAt: new Date(current.windowStart + windowMs).toISOString(),
  };
}

export async function rejectIfWriteRateLimited(req: NextRequest): Promise<NextResponse | null> {
  const limit = await consumeRateLimit(req, 'write', WRITE_RATE_LIMIT.max, WRITE_RATE_LIMIT.windowMs);
  if (limit.allowed) return null;

  const retryAfter = Math.max(1, Math.ceil((new Date(limit.resetAt).getTime() - Date.now()) / 1000));
  return NextResponse.json(
    { error: 'Terlalu banyak perubahan. Coba lagi nanti.' },
    { status: 429, headers: { 'Retry-After': String(retryAfter) } }
  );
}

export async function consumeRateLimit(
  req: NextRequest,
  scope: string,
  max: number,
  windowMs: number
): Promise<RateLimitResult> {
  const key = clientKey(req, scope);

  if (!supabaseAdmin) {
    return checkMemory(key, max, windowMs, Date.now());
  }

  const { data, error } = await supabaseAdmin.rpc('consume_rate_limit', {
    p_key: key,
    p_max: max,
    p_window_ms: windowMs,
  });

  if (error || !data?.length) {
    console.error('Rate limit store error, using local counter:', error);
    return checkMemory(key, max, windowMs, Date.now());
  }

  const row = data[0] as RpcRow;
  return {
    allowed: row.allowed,
    remaining: row.remaining,
    resetAt: row.reset_at,
  };
}
