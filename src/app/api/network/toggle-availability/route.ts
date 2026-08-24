import { NextResponse } from 'next/server';
import { getCurrentUser } from '@/lib/auth';
import { prisma } from '@/lib/prisma';

export async function POST() {
  const user = await getCurrentUser();

  if (!user) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  const currentUser = await prisma.user.findUnique({
    where: { id: user.id },
    select: { isAcceptingWork: true },
  });

  const updatedStatus = !(currentUser?.isAcceptingWork ?? true);

  await prisma.user.update({
    where: { id: user.id },
    data: { isAcceptingWork: updatedStatus },
  });

  return NextResponse.json({ ok: true, isAcceptingWork: updatedStatus });
}
