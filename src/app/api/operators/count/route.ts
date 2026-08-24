import { NextRequest, NextResponse } from 'next/server';
import { getCurrentUser } from '@/lib/auth';
import { prisma } from '@/lib/prisma';

export async function GET(request: NextRequest) {
  const user = await getCurrentUser();
  if (!user || user.role !== 'CYBER_AGENT') {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  const { searchParams } = new URL(request.url);
  const district = (searchParams.get('district') ?? '').trim();
  const taluka = (searchParams.get('taluka') ?? '').trim();
  const village = (searchParams.get('village') ?? '').trim();

  const whereCondition: Record<string, unknown> = {
    isActive: true,
  };

  if (district) {
    whereCondition.district = { equals: district, mode: 'insensitive' };
  }

  if (taluka) {
    whereCondition.taluka = { equals: taluka, mode: 'insensitive' };
  }

  if (village) {
    whereCondition.villageTown = { equals: village, mode: 'insensitive' };
  }

  const count = await prisma.user.count({
    where: whereCondition,
  });

  return NextResponse.json({ count, district, taluka, village });
}
