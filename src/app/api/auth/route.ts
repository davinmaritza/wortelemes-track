import { NextRequest, NextResponse } from 'next/server';
import { isAdminRequest, verifyAdminPin, withAdminCookie, withoutAdminCookie } from '@/lib/auth';

export async function GET(req: NextRequest) {
  return NextResponse.json({ authenticated: isAdminRequest(req) });
}

export async function POST(req: NextRequest) {
  try {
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
