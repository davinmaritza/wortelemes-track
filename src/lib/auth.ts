import { NextRequest, NextResponse } from 'next/server';
import { verifyPinValue, verifySessionToken, SESSION_DURATION_MS, createSessionToken } from '@/lib/auth-token';

export const ADMIN_COOKIE = 'wortelemes_admin';

export function isAdminRequest(req: NextRequest): boolean {
  return verifySessionToken(req.cookies.get(ADMIN_COOKIE)?.value, process.env.ADMIN_SESSION_SECRET || '');
}

export function verifyAdminPin(pin: string): boolean {
  return verifyPinValue(pin, process.env.ADMIN_PIN || '');
}

export function withAdminCookie(response: NextResponse): NextResponse {
  response.cookies.set(ADMIN_COOKIE, createSessionToken(process.env.ADMIN_SESSION_SECRET || ''), {
    httpOnly: true,
    secure: process.env.NODE_ENV === 'production',
    sameSite: 'strict',
    maxAge: Math.floor(SESSION_DURATION_MS / 1000),
    path: '/',
  });
  return response;
}

export function withoutAdminCookie(response: NextResponse): NextResponse {
  response.cookies.set(ADMIN_COOKIE, '', {
    httpOnly: true,
    secure: process.env.NODE_ENV === 'production',
    sameSite: 'strict',
    maxAge: 0,
    path: '/',
  });
  return response;
}
