import { NextResponse } from 'next/server';
import { createCyberAgentApplication } from '@/app/(dashboard)/dashboard/agent/new/actions';
import { getCurrentUser } from '@/lib/auth';
import { getCyberAgentApplications } from '@/lib/cyber-agent';

export async function GET() {
  const user = await getCurrentUser();

  if (!user) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  const { applications, services } = await getCyberAgentApplications(user.id, {});
  return NextResponse.json({ applications, services });
}

export async function POST(request: Request) {
  const formData = await request.formData();

  try {
    await createCyberAgentApplication(formData);
    return NextResponse.json({ ok: true });
  } catch (error) {
    throw error;
  }
}
