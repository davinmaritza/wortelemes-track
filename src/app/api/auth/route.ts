import { NextRequest, NextResponse } from 'next/server';
import { isAdminRequest, verifyAdminPin, withAdminCookie, withoutAdminCookie } from '@/lib/auth';
import { AUTH_RATE_LIMIT, consumeRateLimit } from '@/lib/rate-limit';

export async function GET(req: NextRequest) {
  return NextResponse.json({ authenticated: isAdminRequest(req) });
}

export async function POST(req: NextRequest) {
  try {
    const limit = await consumeRateLimit(req, 'auth', AUTH_RATE_LIMIT.max, AUTH_RATE_LIMIT.windowMs);
    if (!limit.allowed) {
      const retryAfter = Math.max(1, Math.ceil((new Date(limit.resetAt).getTime() - Date.now()) / 1000));
      return NextResponse.json(
        { error: 'Terlalu banyak percobaan login. Coba lagi nanti.' },
        { status: 429, headers: { 'Retry-After': String(retryAfter) } }
      );
    }

    if (!process.env.ADMIN_PIN || !process.env.ADMIN_SESSION_SECRET) {
      return NextResponse.json({ error: 'Admin authentication is not configured' }, { status: 503 });
    }

    const body = await req.json();
    const pin = typeof body?.pin === 'string' ? body.pin : '';
    if (pin.length === 0 || pin.length > 32) {
      return NextResponse.json({ error: 'Invalid PIN' }, { status: 401 });
    }

    if (!verifyAdminPin(pin)) {
      return NextResponse.json({ error: 'Invalid PIN' }, { status: 401 });
    }

    return withAdminCookie(NextResponse.json({ authenticated: true }));
  } catch {
    return NextResponse.json({ error: 'Invalid request' }, { status: 400 });
  }
}

export async function DELETE() {
  return withoutAdminCookie(NextResponse.json({ authenticated: false }));
}
