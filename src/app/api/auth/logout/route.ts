import { NextResponse } from 'next/server';
import { getSessionCookieAttributes } from '@/lib/auth';
import { AUTH_COOKIE_NAME } from '@/lib/session';

export async function POST() {
  const response = NextResponse.json({ message: 'Logged out.' }, { status: 200 });

  response.cookies.set({
    name: AUTH_COOKIE_NAME,
    value: '',
    maxAge: 0,
    ...getSessionCookieAttributes(),
  });

  return response;
}
