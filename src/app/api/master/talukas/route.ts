import { NextResponse, type NextRequest } from 'next/server';
import { getActiveTalukas } from '@/lib/master-data';

export const dynamic = 'force-dynamic';

export async function GET(request: NextRequest) {
  const districtId = request.nextUrl.searchParams.get('districtId')?.trim() || undefined;
  const districtName = request.nextUrl.searchParams.get('districtName')?.trim() || undefined;

  if (!districtId && !districtName) {
    return NextResponse.json({ talukas: [] });
  }

  const talukas = await getActiveTalukas({ districtId, districtName });
  return NextResponse.json({ talukas });
}
