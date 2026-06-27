import { NextResponse } from 'next/server';
import { createCyberAgentApplication } from '@/app/(dashboard)/dashboard/agent/new/actions';
import { getCurrentUser } from '@/lib/auth';
import { getCyberAgentApplications } from '@/lib/cyber-agent';
import { prisma } from '@/lib/prisma';

export async function GET() {
  const user = await getCurrentUser();

  if (!user) {
    // If unauthenticated in public demo mode, return latest public sample applications
    const applications = await prisma.application.findMany({
      take: 20,
      orderBy: { createdAt: 'desc' },
      include: {
        service: { select: { id: true, name: true } },
        applicant: { select: { name: true, phone: true } },
        assignments: { select: { id: true } },
      },
    });
    return NextResponse.json({ applications });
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
