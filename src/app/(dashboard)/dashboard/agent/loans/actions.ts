'use server';

import type { LoanEnquiryStatus } from '@prisma/client';
import { Prisma } from '@prisma/client';
import { revalidatePath } from 'next/cache';
import { redirect } from 'next/navigation';
import { getCurrentUser } from '@/lib/auth';
import { LOAN_STATUS_LABELS, normalizeMobileInput, normalizeOptionalTextInput } from '@/lib/agent-mvp-modules';
import { prisma } from '@/lib/prisma';

function redirectWithError(message: string): never {
  const params = new URLSearchParams({ error: message });
  redirect(`/dashboard/agent/loans?${params.toString()}`);
}

async function requireCyberAgent() {
  const user = await getCurrentUser();

  if (!user || user.role !== 'CYBER_AGENT') {
    redirect('/login');
  }

  return user;
}

function parseOptionalDate(value: FormDataEntryValue | null) {
  const raw = String(value ?? '').trim();
  if (!raw) return null;
  const parsed = new Date(raw);
  return Number.isNaN(parsed.getTime()) ? null : parsed;
}

export async function createLoanEnquiry(formData: FormData) {
  const user = await requireCyberAgent();
  const customerProfileId = normalizeOptionalTextInput(formData.get('customerProfileId'));
  const customerName = String(formData.get('customerName') ?? '').trim();
  const mobile = normalizeMobileInput(formData.get('mobile'));
  const amount = Number(String(formData.get('loanAmount') ?? '').trim());
  const loanType = String(formData.get('loanType') ?? '').trim();
  const preferredProvider = String(formData.get('preferredProvider') ?? '').trim();
  const requiredDocumentsStatus = String(formData.get('requiredDocumentsStatus') ?? '').trim();
  const followUpDate = parseOptionalDate(formData.get('followUpDate'));
  const status = String(formData.get('status') ?? 'NEW').trim().toUpperCase() as LoanEnquiryStatus;
  const notes = normalizeOptionalTextInput(formData.get('notes'));

  if (!customerName || !mobile || Number.isNaN(amount) || amount <= 0 || !loanType || !preferredProvider || !requiredDocumentsStatus) {
    redirectWithError('Customer name, mobile, amount, loan type, provider and document status are required.');
  }

  if (!Object.keys(LOAN_STATUS_LABELS).includes(status)) {
    redirectWithError('Select a valid enquiry status.');
  }

  let linkedCustomerId: string | null = null;
  if (customerProfileId) {
    const customer = await prisma.customerProfile.findFirst({
      where: { id: customerProfileId, agentId: user.id },
      select: { id: true },
    });
    linkedCustomerId = customer?.id ?? null;
  }

  await prisma.loanEnquiry.create({
    data: {
      agentId: user.id,
      customerProfileId: linkedCustomerId,
      customerName,
      mobile,
      loanAmount: new Prisma.Decimal(amount),
      loanType,
      preferredProvider,
      requiredDocumentsStatus,
      followUpDate,
      status,
      notes,
    },
  });

  revalidatePath('/dashboard/agent/loans');
  redirect('/dashboard/agent/loans');
}

export async function updateLoanEnquiryStatus(formData: FormData) {
  const user = await requireCyberAgent();
  const enquiryId = String(formData.get('enquiryId') ?? '').trim();
  const status = String(formData.get('status') ?? '').trim().toUpperCase() as LoanEnquiryStatus;

  if (!enquiryId || !Object.keys(LOAN_STATUS_LABELS).includes(status)) {
    redirect('/dashboard/agent/loans');
  }

  await prisma.loanEnquiry.updateMany({
    where: { id: enquiryId, agentId: user.id },
    data: { status },
  });

  revalidatePath('/dashboard/agent/loans');
}
