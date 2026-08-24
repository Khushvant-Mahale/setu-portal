import type { AgentLedgerEntry, Prisma } from '@prisma/client';
import { decimalToNumber, formatMoney } from '@/lib/cyber-agent';

export type AgentLedgerEntryWithType = Pick<AgentLedgerEntry, 'amount' | 'entryType' | 'entryDate'>;

export type AgentLedgerTotals = {
  totalDue: number;
  totalPaid: number;
  balance: number;
};

export function calculateAgentLedgerTotals(entries: AgentLedgerEntryWithType[]): AgentLedgerTotals {
  const totalDue = entries
    .filter((entry) => entry.entryType === 'DUE')
    .reduce((sum, entry) => sum + decimalToNumber(entry.amount), 0);
  const totalPaid = entries
    .filter((entry) => entry.entryType === 'PAYMENT')
    .reduce((sum, entry) => sum + decimalToNumber(entry.amount), 0);

  return {
    totalDue,
    totalPaid,
    balance: totalDue - totalPaid,
  };
}

export function formatLedgerMoney(value: Prisma.Decimal | number | string | null | undefined) {
  return formatMoney(value);
}

export function formatLedgerDate(value: Date | string | null | undefined) {
  if (!value) {
    return '-';
  }

  return new Intl.DateTimeFormat('en-IN', {
    dateStyle: 'medium',
    timeStyle: 'short',
  }).format(new Date(value));
}

export function getLedgerReminderMessage(name: string, balance: number, upiVpa?: string | null) {
  const upiText = upiVpa ? ` You can pay via UPI to: ${upiVpa}` : '';
  return `Hello ${name}, your pending balance is ₹${Math.max(balance, 0).toFixed(2)}.${upiText}. Please confirm once paid.`;
}

export function buildLedgerModeOptions() {
  return ['CASH', 'UPI', 'BANK_TRANSFER', 'CARD', 'OTHER'] as const;
}
