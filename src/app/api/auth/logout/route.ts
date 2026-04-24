import { NextResponse } from 'next/server';
import { AUTH_COOKIE_NAME } from '@/lib/session';

export async function POST() {
  const response = NextResponse.json({ message: 'Logged out.' }, { status: 200 });

  response.cookies.set({
    name: AUTH_COOKIE_NAME,
    value: '',
    maxAge: 0,
    path: '/',
    httpOnly: true,
    sameSite: 'lax',
    secure: process.env.NODE_ENV === 'production',
  });

  return response;
}
