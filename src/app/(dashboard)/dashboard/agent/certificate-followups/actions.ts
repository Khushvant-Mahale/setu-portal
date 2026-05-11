'use server';

import { getCurrentUser } from '@/lib/auth';
import { prisma } from '@/lib/prisma';
import { redirect } from 'next/navigation';

export type CertificateFollowUpInput = {
  certificateType: string;
  customerName: string;
  customerMobile: string;
  expiryDate: string;
  reminderDaysBefore: number;
  note?: string;
};

export async function createCertificateFollowUp(input: CertificateFollowUpInput) {
  const user = await getCurrentUser();

  if (!user || user.role !== 'CYBER_AGENT') {
    redirect('/login');
  }

  try {
    const expiryDate = new Date(input.expiryDate);
    
    const record = await prisma.certificateRecord.create({
      data: {
        agentId: user.id,
        certificateType: input.certificateType,
        customerName: input.customerName,
        customerMobile: input.customerMobile,
        expiresAt: expiryDate,
        reminderDaysBefore: input.reminderDaysBefore,
        note: input.note || null,
        reminderStatus: 'PENDING',
        serviceName: input.certificateType,
      },
    });

    return { success: true, data: record };
  } catch (error) {
    console.error('Failed to create certificate follow-up:', error);
    return { success: false, error: 'Failed to create certificate follow-up' };
  }
}

export async function updateCertificateFollowUpStatus(
  recordId: string,
  status: 'PENDING' | 'SENT' | 'DISMISSED'
) {
  const user = await getCurrentUser();

  if (!user || user.role !== 'CYBER_AGENT') {
    redirect('/login');
  }

  try {
    const record = await prisma.certificateRecord.findUnique({
      where: { id: recordId },
    });

    if (!record || record.agentId !== user.id) {
      return { success: false, error: 'Record not found or unauthorized' };
    }

    const updatedRecord = await prisma.certificateRecord.update({
      where: { id: recordId },
      data: {
        reminderStatus: status,
        lastReminderAt: status === 'SENT' ? new Date() : record.lastReminderAt,
      },
    });

    return { success: true, data: updatedRecord };
  } catch (error) {
    console.error('Failed to update certificate follow-up:', error);
    return { success: false, error: 'Failed to update certificate follow-up' };
  }
}

export async function deleteCertificateFollowUp(recordId: string) {
  const user = await getCurrentUser();

  if (!user || user.role !== 'CYBER_AGENT') {
    redirect('/login');
  }

  try {
    const record = await prisma.certificateRecord.findUnique({
      where: { id: recordId },
    });

    if (!record || record.agentId !== user.id) {
      return { success: false, error: 'Record not found or unauthorized' };
    }

    await prisma.certificateRecord.delete({
      where: { id: recordId },
    });

    return { success: true };
  } catch (error) {
    console.error('Failed to delete certificate follow-up:', error);
    return { success: false, error: 'Failed to delete certificate follow-up' };
  }
}

export async function getCertificateFollowUps() {
  const user = await getCurrentUser();

  if (!user || user.role !== 'CYBER_AGENT') {
    redirect('/login');
  }

  try {
    const records = await prisma.certificateRecord.findMany({
      where: { agentId: user.id },
      orderBy: { expiresAt: 'asc' },
    });

    return { success: true, data: records };
  } catch (error) {
    console.error('Failed to fetch certificate follow-ups:', error);
    return { success: false, error: 'Failed to fetch certificate follow-ups' };
  }
}
