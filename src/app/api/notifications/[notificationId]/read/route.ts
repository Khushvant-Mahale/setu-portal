import { NextResponse } from 'next/server';
import { getCurrentUser } from '@/lib/auth';
import { markNotificationRead } from '@/lib/notifications';

type RouteContext = {
  params: Promise<{
    notificationId: string;
  }>;
};

export async function POST(_request: Request, context: RouteContext) {
  const user = await getCurrentUser();

  if (!user) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  const { notificationId } = await context.params;
  await markNotificationRead(user.id, notificationId);

  return NextResponse.json({ ok: true });
}
