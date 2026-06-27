import type { AgentReminderStatus, AgentReminderType, CustomerDocumentType, LoanEnquiryStatus, Prisma } from '@prisma/client';
import { prisma } from '@/lib/prisma';

export const CUSTOMER_DOCUMENT_TYPES: Array<{ value: CustomerDocumentType; label: string }> = [
  { value: 'AADHAAR_CARD', label: 'Aadhaar Card' },
  { value: 'PAN_CARD', label: 'PAN Card' },
  { value: 'PHOTO', label: 'Photo' },
  { value: 'SIGNATURE', label: 'Signature' },
  { value: 'INCOME_CERTIFICATE', label: 'Income Certificate' },
  { value: 'CASTE_CERTIFICATE', label: 'Caste Certificate' },
  { value: 'DOMICILE_CERTIFICATE', label: 'Domicile Certificate' },
  { value: 'NON_CREAMY_LAYER_CERTIFICATE', label: 'Non-Creamy Layer Certificate' },
  { value: 'RATION_CARD', label: 'Ration Card' },
  { value: 'MARKSHEET', label: 'Marksheet' },
  { value: 'LEAVING_CERTIFICATE', label: 'Leaving Certificate' },
  { value: 'OTHER', label: 'Other' },
];

export const LOAN_STATUS_LABELS: Record<LoanEnquiryStatus, string> = {
  NEW: 'New',
  DOCUMENTS_PENDING: 'Documents Pending',
  SUBMITTED: 'Submitted',
  APPROVED: 'Approved',
  REJECTED: 'Rejected',
  DISBURSED: 'Disbursed',
  CANCELLED: 'Cancelled',
};

export const REMINDER_TYPE_LABELS: Record<AgentReminderType, string> = {
  BIRTHDAY: 'Birthday',
  FORM_FOLLOW_UP: 'Form Follow-up',
  PAYMENT_FOLLOW_UP: 'Payment Follow-up',
  CERTIFICATE_EXPIRY: 'Certificate Expiry',
  LOAN_FOLLOW_UP: 'Loan Follow-up',
  GENERAL_TASK: 'General Task',
};

export const REMINDER_STATUS_LABELS: Record<AgentReminderStatus, string> = {
  PENDING: 'Pending',
  COMPLETED: 'Completed',
  CANCELLED: 'Cancelled',
};

export function formatModuleDate(date: Date | null | undefined) {
  if (!date) return '-';
  return new Intl.DateTimeFormat('en-IN', { dateStyle: 'medium' }).format(date);
}

export function formatModuleDateTime(date: Date | null | undefined) {
  if (!date) return '-';
  return new Intl.DateTimeFormat('en-IN', { dateStyle: 'medium', timeStyle: 'short' }).format(date);
}

export function normalizeMobileInput(value: FormDataEntryValue | null) {
  const digits = String(value ?? '').replace(/\D/g, '');
  return digits.length === 10 ? digits : null;
}

export function normalizeOptionalTextInput(value: FormDataEntryValue | null) {
  const text = String(value ?? '').trim();
  return text || null;
}

export function getCustomerDocumentTypeLabel(type: CustomerDocumentType, customType?: string | null) {
  if (type === 'OTHER' && customType) {
    return customType;
  }

  return CUSTOMER_DOCUMENT_TYPES.find((item) => item.value === type)?.label ?? type;
}

export async function getAgentDocumentFolder(agentId: string, search?: string, customerId?: string) {
  const normalizedSearch = search?.trim();
  const customerWhere: Prisma.CustomerProfileWhereInput = {
    agentId,
    ...(normalizedSearch
      ? {
          OR: [
            { name: { contains: normalizedSearch, mode: 'insensitive' } },
            { mobile: { contains: normalizedSearch.replace(/\D/g, '') || normalizedSearch } },
          ],
        }
      : {}),
  };

  const customers = await prisma.customerProfile.findMany({
    where: customerWhere,
    select: {
      id: true,
      name: true,
      mobile: true,
      email: true,
      district: true,
      taluka: true,
      villageTown: true,
    },
    orderBy: { updatedAt: 'desc' },
    take: 20,
  });

  const selectedCustomerId = customerId || customers[0]?.id || null;
  const selectedCustomer = selectedCustomerId
    ? await prisma.customerProfile.findFirst({
        where: { id: selectedCustomerId, agentId },
        include: {
          customerDocuments: {
            include: {
              uploadedBy: { select: { name: true } },
            },
            orderBy: { createdAt: 'desc' },
          },
        },
      })
    : null;

  return {
    customers,
    selectedCustomer,
  };
}

export async function getAgentLoanEnquiries(agentId: string, status?: string) {
  const normalizedStatus = status?.trim().toUpperCase() as LoanEnquiryStatus | undefined;
  const validStatus = normalizedStatus && Object.keys(LOAN_STATUS_LABELS).includes(normalizedStatus) ? normalizedStatus : undefined;

  return prisma.loanEnquiry.findMany({
    where: {
      agentId,
      ...(validStatus ? { status: validStatus } : {}),
    },
    include: {
      customerProfile: { select: { id: true, name: true, mobile: true } },
    },
    orderBy: [{ followUpDate: 'asc' }, { createdAt: 'desc' }],
    take: 80,
  });
}

export async function getAgentReminderDashboard(agentId: string) {
  const startOfToday = new Date();
  startOfToday.setHours(0, 0, 0, 0);
  const endOfToday = new Date(startOfToday);
  endOfToday.setHours(23, 59, 59, 999);

  const reminders = await prisma.agentReminder.findMany({
    where: { agentId },
    include: {
      customerProfile: { select: { id: true, name: true, mobile: true } },
    },
    orderBy: [{ reminderAt: 'asc' }, { createdAt: 'desc' }],
    take: 120,
  });

  return {
    today: reminders.filter((reminder) => reminder.status === 'PENDING' && reminder.reminderAt >= startOfToday && reminder.reminderAt <= endOfToday),
    overdue: reminders.filter((reminder) => reminder.status === 'PENDING' && reminder.reminderAt < startOfToday),
    upcoming: reminders.filter((reminder) => reminder.status === 'PENDING' && reminder.reminderAt > endOfToday),
    completed: reminders.filter((reminder) => reminder.status === 'COMPLETED'),
  };
}
