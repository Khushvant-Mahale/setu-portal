'use server';

import { AgentLedgerEntryType, PaymentMode, Prisma } from '@prisma/client';
import { revalidatePath } from 'next/cache';
import { redirect } from 'next/navigation';
import { getCurrentUser } from '@/lib/auth';
import { prisma } from '@/lib/prisma';

function normalizePhone(value: string) {
  const digits = value.replace(/\D/g, '');
  return digits.length === 10 ? digits : null;
}

function parseAmount(value: FormDataEntryValue | null) {
  if (typeof value !== 'string') {
    return null;
  }

  const parsed = Number(value);
  return Number.isFinite(parsed) && parsed >= 0 ? parsed : null;
}

function parseEntryType(value: FormDataEntryValue | null) {
  const raw = typeof value === 'string' ? value.trim().toUpperCase() : '';
  return raw === 'PAYMENT' ? 'PAYMENT' : 'DUE';
}

function parseMode(value: FormDataEntryValue | null) {
  const raw = typeof value === 'string' ? value.trim().toUpperCase() : '';
  const valid: PaymentMode[] = ['CASH', 'UPI', 'BANK_TRANSFER', 'CARD', 'OTHER'];
  return valid.includes(raw as PaymentMode) ? (raw as PaymentMode) : null;
}

function parseDate(value: FormDataEntryValue | null) {
  if (typeof value !== 'string' || !value.trim()) {
    return new Date();
  }

  const date = new Date(value);
  if (Number.isNaN(date.getTime())) {
    return null;
  }

  return date;
}

function withLedgerStatus(pathname: string, status: 'success' | 'error', message: string) {
  const params = new URLSearchParams();
  params.set('status', status);
  params.set('message', message);
  return `${pathname}?${params.toString()}`;
}

export async function recordAgentLedgerEntry(formData: FormData) {
  const user = await getCurrentUser();

  if (!user || user.role !== 'CYBER_AGENT') {
    redirect('/login');
  }

  const redirectTo = String(formData.get('redirectTo') ?? '/dashboard/agent/payment-ledger').trim() || '/dashboard/agent/payment-ledger';
  const partyId = String(formData.get('partyId') ?? '').trim();
  const name = String(formData.get('name') ?? '').trim();
  const mobile = normalizePhone(String(formData.get('mobile') ?? ''));
  const notes = String(formData.get('notes') ?? '').trim() || null;
  const entryType = parseEntryType(formData.get('entryType')) as AgentLedgerEntryType;
  const amount = parseAmount(formData.get('amount'));
  const mode = parseMode(formData.get('mode'));
  const entryDate = parseDate(formData.get('entryDate'));

  if (!name || !mobile || amount === null || !entryDate) {
    redirect(withLedgerStatus(redirectTo, 'error', 'Name, 10 digit mobile, amount and date are required'));
  }

  let resolvedPartyId = partyId;

  try {
    await prisma.$transaction(async (tx) => {
      if (resolvedPartyId) {
        const existingParty = await tx.agentLedgerParty.findFirst({
          where: {
            id: resolvedPartyId,
            agentId: user.id,
          },
          select: { id: true },
        });

        if (!existingParty) {
          throw new Error('Selected ledger party was not found');
        }

        await tx.agentLedgerParty.update({
          where: { id: resolvedPartyId },
          data: {
            name,
            mobile,
            notes,
            isActive: true,
          },
        });
      } else {
        const party = await tx.agentLedgerParty.upsert({
          where: {
            agentId_mobile: {
              agentId: user.id,
              mobile,
            },
          },
          create: {
            agentId: user.id,
            name,
            mobile,
            notes,
            isActive: true,
          },
          update: {
            name,
            notes,
            isActive: true,
          },
          select: { id: true },
        });

        resolvedPartyId = party.id;
      }

      await tx.agentLedgerEntry.create({
        data: {
          partyId: resolvedPartyId,
          agentId: user.id,
          entryType,
          amount: new Prisma.Decimal(amount),
          mode,
          note: notes,
          entryDate,
        },
      });
    });
  } catch (error) {
    const message = error instanceof Error ? error.message : 'Unable to save ledger entry';
    redirect(withLedgerStatus(redirectTo, 'error', message));
  }

  revalidatePath('/dashboard/agent/payment-ledger');
  if (resolvedPartyId) {
    revalidatePath(`/dashboard/agent/payment-ledger/${resolvedPartyId}`);
  }
  redirect(withLedgerStatus(redirectTo, 'success', 'Ledger entry saved successfully'));
}
