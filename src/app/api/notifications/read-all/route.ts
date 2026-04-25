import { NextResponse } from 'next/server';
import { getCurrentUser } from '@/lib/auth';
import { markAllNotificationsRead } from '@/lib/notifications';

export async function POST() {
  const user = await getCurrentUser();

  if (!user) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  await markAllNotificationsRead(user.id);

  return NextResponse.json({ ok: true });
}
