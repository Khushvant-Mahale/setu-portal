import { NextResponse } from 'next/server';
import { createCyberAgentApplication } from '@/app/(dashboard)/dashboard/agent/new/actions';

export async function POST(request: Request) {
  const formData = await request.formData();

  try {
    await createCyberAgentApplication(formData);
    return NextResponse.json({ ok: true });
  } catch (error) {
    throw error;
  }
}
