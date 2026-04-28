import { NextResponse } from 'next/server';
import { getActiveDistricts } from '@/lib/master-data';

export const dynamic = 'force-dynamic';

export async function GET() {
  const districts = await getActiveDistricts();
  return NextResponse.json({ districts });
}
