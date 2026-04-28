import { NextResponse, type NextRequest } from 'next/server';
import { getActiveVillages } from '@/lib/master-data';

export const dynamic = 'force-dynamic';

export async function GET(request: NextRequest) {
  const talukaId = request.nextUrl.searchParams.get('talukaId')?.trim() || undefined;
  const talukaName = request.nextUrl.searchParams.get('talukaName')?.trim() || undefined;
  const districtId = request.nextUrl.searchParams.get('districtId')?.trim() || undefined;
  const districtName = request.nextUrl.searchParams.get('districtName')?.trim() || undefined;

  if (!talukaId && !talukaName) {
    return NextResponse.json({ villages: [] });
  }

  const villages = await getActiveVillages({ talukaId, talukaName, districtId, districtName });
  return NextResponse.json({ villages });
}
