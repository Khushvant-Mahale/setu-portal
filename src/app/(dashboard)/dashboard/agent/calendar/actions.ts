'use server';

import type { AgentReminderStatus, AgentReminderType } from '@prisma/client';
import { revalidatePath } from 'next/cache';
import { redirect } from 'next/navigation';
import { getCurrentUser } from '@/lib/auth';
import { REMINDER_TYPE_LABELS, normalizeMobileInput, normalizeOptionalTextInput } from '@/lib/agent-mvp-modules';
import { prisma } from '@/lib/prisma';

function redirectWithError(message: string): never {
  const params = new URLSearchParams({ error: message });
  redirect(`/dashboard/agent/calendar?${params.toString()}`);
}

async function requireCyberAgent() {
  const user = await getCurrentUser();

  if (!user || user.role !== 'CYBER_AGENT') {
    redirect('/login');
  }

  return user;
}

function buildReminderDate(dateValue: FormDataEntryValue | null, timeValue: FormDataEntryValue | null) {
  const date = String(dateValue ?? '').trim();
  const time = String(timeValue ?? '').trim();
  if (!date) return null;

  const parsed = new Date(`${date}T${time || '09:00'}:00`);
  return Number.isNaN(parsed.getTime()) ? null : parsed;
}

export async function createAgentReminder(formData: FormData) {
  const user = await requireCyberAgent();
  const title = String(formData.get('title') ?? '').trim();
  const customerProfileId = normalizeOptionalTextInput(formData.get('customerProfileId'));
  const customerName = normalizeOptionalTextInput(formData.get('customerName'));
  const mobile = formData.get('mobile') ? normalizeMobileInput(formData.get('mobile')) : null;
  const reminderTime = normalizeOptionalTextInput(formData.get('reminderTime'));
  const reminderAt = buildReminderDate(formData.get('reminderDate'), formData.get('reminderTime'));
  const type = String(formData.get('type') ?? '').trim().toUpperCase() as AgentReminderType;
  const notes = normalizeOptionalTextInput(formData.get('notes'));

  if (!title || !reminderAt || !Object.keys(REMINDER_TYPE_LABELS).includes(type)) {
    redirectWithError('Title, reminder date and reminder type are required.');
  }

  if (formData.get('mobile') && !mobile) {
    redirectWithError('Enter a valid 10 digit mobile number.');
  }

  let linkedCustomerId: string | null = null;
  if (customerProfileId) {
    const customer = await prisma.customerProfile.findFirst({
      where: { id: customerProfileId, agentId: user.id },
      select: { id: true },
    });
    linkedCustomerId = customer?.id ?? null;
  }

  await prisma.agentReminder.create({
    data: {
      agentId: user.id,
      customerProfileId: linkedCustomerId,
      title,
      customerName,
      mobile,
      reminderAt,
      reminderTime,
      type,
      notes,
    },
  });

  revalidatePath('/dashboard/agent/calendar');
  redirect('/dashboard/agent/calendar');
}

export async function updateAgentReminderStatus(formData: FormData) {
  const user = await requireCyberAgent();
  const reminderId = String(formData.get('reminderId') ?? '').trim();
  const status = String(formData.get('status') ?? '').trim().toUpperCase() as AgentReminderStatus;

  if (!reminderId || !['PENDING', 'COMPLETED', 'CANCELLED'].includes(status)) {
    redirect('/dashboard/agent/calendar');
  }

  await prisma.agentReminder.updateMany({
    where: { id: reminderId, agentId: user.id },
    data: { status },
  });

  revalidatePath('/dashboard/agent/calendar');
}
