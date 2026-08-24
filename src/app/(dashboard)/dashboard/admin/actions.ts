'use server';

import { ApplicationStatus, DocumentCategory, FieldType, PayoutMethod, PortalUpdateCategory, Prisma, Role } from '@prisma/client';
import bcrypt from 'bcryptjs';
import { revalidatePath } from 'next/cache';
import { redirect } from 'next/navigation';
import { updateGlobalFeeSplitPercentages } from '@/lib/agent-wallet';
import { getCurrentUser, hashPassword, validateStrongPassword } from '@/lib/auth';
import { prisma } from '@/lib/prisma';
import { persistApplicationWithStatusLog } from '@/lib/services/application-workflow';
import {
  CASTE_CERTIFICATE_DOCUMENTS,
  CASTE_CERTIFICATE_FIELDS,
  CASTE_CERTIFICATE_SERVICE,
} from '@/lib/services/caste-certificate-definition';
import {
  INCOME_CERTIFICATE_DOCUMENTS,
  INCOME_CERTIFICATE_FIELDS,
  INCOME_CERTIFICATE_SERVICE,
} from '@/lib/services/income-certificate-definition';
import {
  DOMICILE_CERTIFICATE_DOCUMENTS,
  DOMICILE_CERTIFICATE_FIELDS,
  DOMICILE_CERTIFICATE_SERVICE,
} from '@/lib/services/domicile-certificate-definition';
import {
  NON_CREAMY_LAYER_DOCUMENTS,
  NON_CREAMY_LAYER_FIELDS,
  NON_CREAMY_LAYER_SERVICE,
} from '@/lib/services/non-creamy-layer-definition';
import { EXPANDED_DEFAULT_SERVICES } from '@/lib/services/expanded-service-definitions';

type ParsedServiceField = {
  id?: string;
  label: string;
  key: string;
  fieldType: FieldType;
  placeholder?: string;
  helpText?: string;
  isRequired: boolean;
  isActive: boolean;
  sortOrder: number;
  defaultValue?: string;
  options?: Prisma.InputJsonValue;
  validation?: Prisma.InputJsonValue;
};

type ParsedDocumentRule = {
  id?: string;
  name: string;
  key: string;
  category: DocumentCategory;
  isRequired: boolean;
  allowMultiple: boolean;
  acceptedTypes: string[];
  maxFiles?: number;
  sortOrder: number;
};

type InternalUserRole = 'PROCESSOR' | 'ADMIN' | 'CYBER_AGENT';

function parsePortalUpdateCategory(value: string | null): PortalUpdateCategory | null {
  if (!value) return null;
  return (Object.values(PortalUpdateCategory) as string[]).includes(value)
    ? (value as PortalUpdateCategory)
    : null;
}

function normalizePhone(value: string) {
  const digits = value.replace(/\D/g, '');
  if (digits.length !== 10) {
    return null;
  }

  return digits;
}

function normalizeEmail(phone: string) {
  return `m${phone}@setu.local`;
}

function isInternalUserRole(value: string): value is InternalUserRole {
  return value === Role.PROCESSOR || value === Role.ADMIN || value === Role.CYBER_AGENT;
}

function normalizeCode(value: string) {
  return value
    .trim()
    .toUpperCase()
    .replace(/[^A-Z0-9]+/g, '_')
    .replace(/^_+|_+$/g, '')
    .slice(0, 40);
}

function parseNumber(value: FormDataEntryValue | null) {
  if (typeof value !== 'string') {
    return undefined;
  }

  const parsed = Number(value);
  if (Number.isNaN(parsed)) {
    return undefined;
  }

  return parsed;
}

function parseFee(value: FormDataEntryValue | null, fallback: number) {
  return parseNumber(value) ?? fallback;
}

function parseMoney(value: FormDataEntryValue | null) {
  if (typeof value !== 'string') {
    return null;
  }
  const parsed = Number(value);
  if (!Number.isFinite(parsed) || parsed < 0) {
    return null;
  }
  return parsed;
}

function validateServiceFeeSplit(serviceCharge: number, adminCut: number, processorEarning: number, agentMargin: number) {
  const splitTotal = adminCut + processorEarning + agentMargin;
  return Math.abs(splitTotal - serviceCharge) <= 0.009;
}

function validatePercentageSplit(adminPercent: number, processorPercent: number, agentPercent: number) {
  const total = adminPercent + processorPercent + agentPercent;
  return adminPercent >= 0 && processorPercent >= 0 && agentPercent >= 0 && Math.abs(total - 100) <= 0.009;
}

function calculateSplitAmount(totalFee: number, percent: number) {
  return Math.round(((totalFee * percent) / 100) * 100) / 100;
}

function parsePayoutMethod(value: FormDataEntryValue | null) {
  const text = normalizeText(value);
  const methods: PayoutMethod[] = ['UPI', 'BANK', 'CASH', 'OTHER'];
  return methods.includes(text as PayoutMethod) ? (text as PayoutMethod) : null;
}

function normalizeText(value: FormDataEntryValue | null) {
  if (typeof value !== 'string') {
    return '';
  }
  return value.trim();
}

function normalizeUrl(value: FormDataEntryValue | null) {
  const text = normalizeText(value);
  if (!text) return null;
  try {
    // Accept both http(s) and short links (will throw if malformed).
    // eslint-disable-next-line no-new
    new URL(text);
    return text;
  } catch {
    return null;
  }
}

export async function createServicePricingRow(formData: FormData) {
  const currentUser = await getCurrentUser();
  if (!currentUser || currentUser.role !== 'ADMIN') {
    redirect('/login');
  }

  const redirectTo = normalizeText(formData.get('redirectTo')) || '/dashboard/admin/pricing';
  const serviceIdRaw = normalizeText(formData.get('serviceId'));
  const serviceName = normalizeText(formData.get('serviceName'));
  const officialFee = parseMoney(formData.get('officialFee'));
  const serviceCharge = parseMoney(formData.get('serviceCharge'));
  const notes = normalizeText(formData.get('notes')) || null;
  const isActive = normalizeText(formData.get('isActive')) !== 'false';

  if (!serviceName) {
    redirect(withStatusMessage(redirectTo, 'error', 'Service name is required'));
  }

  if (officialFee == null || serviceCharge == null) {
    redirect(withStatusMessage(redirectTo, 'error', 'Official fee and service charge must be valid numbers'));
  }

  const serviceId = serviceIdRaw || null;
  if (serviceId) {
    const service = await prisma.service.findUnique({ where: { id: serviceId }, select: { id: true, name: true } });
    if (!service) {
      redirect(withStatusMessage(redirectTo, 'error', 'Selected service was not found'));
    }
  }

  await prisma.servicePricingRow.create({
    data: {
      serviceId,
      serviceName,
      officialFee,
      serviceCharge,
      notes,
      isActive,
    },
  });

  revalidatePath('/dashboard/admin/pricing');
  redirect(withStatusMessage(redirectTo, 'success', 'Pricing row added successfully'));
}

export async function createPortalUpdate(formData: FormData) {
  const user = await getCurrentUser();
  if (!user || user.role !== 'ADMIN') {
    redirect('/login');
  }

  const redirectTo = normalizeText(formData.get('redirectTo')) || '/dashboard/admin/updates';
  const title = normalizeText(formData.get('title'));
  const description = normalizeText(formData.get('description'));
  const category = parsePortalUpdateCategory(normalizeText(formData.get('category')));
  const linkUrl = normalizeUrl(formData.get('linkUrl'));
  const isPublished = normalizeText(formData.get('isPublished')) === 'true';

  if (!title || !description || !category) {
    redirect(`${redirectTo}?status=error&message=${encodeURIComponent('Title, description, and category are required.')}`);
  }

  await prisma.portalUpdate.create({
    data: {
      title,
      description,
      category,
      linkUrl,
      isPublished,
      createdById: user.id,
    },
  });

  revalidatePath('/dashboard/admin/updates');
  redirect(`${redirectTo}?status=success&message=${encodeURIComponent('Update saved successfully.')}`);
}

export async function updatePortalUpdate(formData: FormData) {
  const user = await getCurrentUser();
  if (!user || user.role !== 'ADMIN') {
    redirect('/login');
  }

  const redirectTo = normalizeText(formData.get('redirectTo')) || '/dashboard/admin/updates';
  const updateId = normalizeText(formData.get('updateId'));
  const title = normalizeText(formData.get('title'));
  const description = normalizeText(formData.get('description'));
  const category = parsePortalUpdateCategory(normalizeText(formData.get('category')));
  const linkUrl = normalizeUrl(formData.get('linkUrl'));
  const isPublished = normalizeText(formData.get('isPublished')) === 'true';

  if (!updateId) {
    redirect(`${redirectTo}?status=error&message=${encodeURIComponent('Update id is required.')}`);
  }
  if (!title || !description || !category) {
    redirect(`${redirectTo}?status=error&message=${encodeURIComponent('Title, description, and category are required.')}&edit=${encodeURIComponent(updateId)}`);
  }

  await prisma.portalUpdate.update({
    where: { id: updateId },
    data: {
      title,
      description,
      category,
      linkUrl,
      isPublished,
    },
  });

  revalidatePath('/dashboard/admin/updates');
  redirect(`${redirectTo}?status=success&message=${encodeURIComponent('Update updated successfully.')}`);
}

export async function togglePortalUpdatePublish(formData: FormData) {
  const user = await getCurrentUser();
  if (!user || user.role !== 'ADMIN') {
    redirect('/login');
  }

  const redirectTo = normalizeText(formData.get('redirectTo')) || '/dashboard/admin/updates';
  const updateId = normalizeText(formData.get('updateId'));
  const nextValue = normalizeText(formData.get('nextIsPublished')) === 'true';

  if (!updateId) {
    redirect(`${redirectTo}?status=error&message=${encodeURIComponent('Update id is required.')}`);
  }

  await prisma.portalUpdate.update({
    where: { id: updateId },
    data: { isPublished: nextValue },
  });

  revalidatePath('/dashboard/admin/updates');
  redirect(`${redirectTo}?status=success&message=${encodeURIComponent(nextValue ? 'Update published.' : 'Update unpublished.')}`);
}

export async function deletePortalUpdate(formData: FormData) {
  const user = await getCurrentUser();
  if (!user || user.role !== 'ADMIN') {
    redirect('/login');
  }

  const redirectTo = normalizeText(formData.get('redirectTo')) || '/dashboard/admin/updates';
  const updateId = normalizeText(formData.get('updateId'));
  if (!updateId) {
    redirect(`${redirectTo}?status=error&message=${encodeURIComponent('Update id is required.')}`);
  }

  await prisma.portalUpdate.delete({ where: { id: updateId } });
  revalidatePath('/dashboard/admin/updates');
  redirect(`${redirectTo}?status=success&message=${encodeURIComponent('Update deleted.')}`);
}

export async function updateServicePricingRow(formData: FormData) {
  const currentUser = await getCurrentUser();
  if (!currentUser || currentUser.role !== 'ADMIN') {
    redirect('/login');
  }

  const rowId = normalizeText(formData.get('rowId'));
  const redirectTo = normalizeText(formData.get('redirectTo')) || '/dashboard/admin/pricing';
  const serviceIdRaw = normalizeText(formData.get('serviceId'));
  const serviceName = normalizeText(formData.get('serviceName'));
  const officialFee = parseMoney(formData.get('officialFee'));
  const serviceCharge = parseMoney(formData.get('serviceCharge'));
  const notes = normalizeText(formData.get('notes')) || null;
  const isActive = normalizeText(formData.get('isActive')) !== 'false';

  if (!rowId) {
    redirect(withStatusMessage(redirectTo, 'error', 'Pricing row was not found'));
  }
  if (!serviceName) {
    redirect(withStatusMessage(redirectTo, 'error', 'Service name is required'));
  }
  if (officialFee == null || serviceCharge == null) {
    redirect(withStatusMessage(redirectTo, 'error', 'Official fee and service charge must be valid numbers'));
  }

  const serviceId = serviceIdRaw || null;

  try {
    await prisma.servicePricingRow.update({
      where: { id: rowId },
      data: {
        serviceId,
        serviceName,
        officialFee,
        serviceCharge,
        notes,
        isActive,
      },
    });
  } catch (error) {
    const message = error instanceof Error ? error.message : 'Unable to update pricing row';
    redirect(withStatusMessage(redirectTo, 'error', message));
  }

  revalidatePath('/dashboard/admin/pricing');
  redirect(withStatusMessage(redirectTo, 'success', 'Pricing row updated successfully'));
}

export async function deleteServicePricingRow(formData: FormData) {
  const currentUser = await getCurrentUser();
  if (!currentUser || currentUser.role !== 'ADMIN') {
    redirect('/login');
  }

  const rowId = normalizeText(formData.get('rowId'));
  const redirectTo = normalizeText(formData.get('redirectTo')) || '/dashboard/admin/pricing';

  if (!rowId) {
    redirect(withStatusMessage(redirectTo, 'error', 'Pricing row was not found'));
  }

  await prisma.servicePricingRow.delete({ where: { id: rowId } });

  revalidatePath('/dashboard/admin/pricing');
  redirect(withStatusMessage(redirectTo, 'success', 'Pricing row deleted successfully'));
}

export async function toggleServicePricingRow(formData: FormData) {
  const currentUser = await getCurrentUser();
  if (!currentUser || currentUser.role !== 'ADMIN') {
    redirect('/login');
  }

  const rowId = normalizeText(formData.get('rowId'));
  const redirectTo = normalizeText(formData.get('redirectTo')) || '/dashboard/admin/pricing';
  const nextIsActiveRaw = normalizeText(formData.get('nextIsActive'));

  if (!rowId) {
    redirect(withStatusMessage(redirectTo, 'error', 'Pricing row was not found'));
  }

  const nextIsActive = nextIsActiveRaw ? nextIsActiveRaw === 'true' : true;

  await prisma.servicePricingRow.update({ where: { id: rowId }, data: { isActive: nextIsActive } });

  revalidatePath('/dashboard/admin/pricing');
  redirect(withStatusMessage(redirectTo, 'success', `Pricing row ${nextIsActive ? 'activated' : 'deactivated'} successfully`));
}

function parseJsonArray(raw: string) {
  if (!raw.trim()) {
    return [] as unknown[];
  }

  const parsed = JSON.parse(raw) as unknown;
  if (!Array.isArray(parsed)) {
    throw new Error('JSON must be an array.');
  }

  return parsed;
}

function parseFieldType(raw: unknown) {
  const value = String(raw ?? '').trim().toUpperCase();
  const valid: FieldType[] = ['TEXT', 'TEXTAREA', 'NUMBER', 'EMAIL', 'PHONE', 'DATE', 'SELECT', 'RADIO', 'CHECKBOX', 'FILE'];

  if (!valid.includes(value as FieldType)) {
    throw new Error(`Invalid fieldType: ${value}`);
  }

  return value as FieldType;
}

function parseDocumentCategory(raw: unknown) {
  const value = String(raw ?? '').trim().toUpperCase();
  const valid: DocumentCategory[] = ['REQUIRED', 'OPTIONAL', 'FINAL_OUTPUT'];

  if (!value) {
    return 'REQUIRED' as DocumentCategory;
  }

  if (!valid.includes(value as DocumentCategory)) {
    throw new Error(`Invalid document category: ${value}`);
  }

  return value as DocumentCategory;
}

function parseFieldsJson(raw: string): ParsedServiceField[] {
  return parseJsonArray(raw).map((item, index) => {
    const record = item as Record<string, unknown>;
    const id = typeof record.id === 'string' && record.id.trim() ? record.id.trim() : undefined;
    const label = String(record.label ?? '').trim();
    const key = String(record.key ?? '')
      .trim()
      .toLowerCase()
      .replace(/[^a-z0-9_]+/g, '_')
      .replace(/^_+|_+$/g, '');

    if (!label || !key) {
      throw new Error('Each field requires label and key.');
    }

    return {
      id,
      label,
      key,
      fieldType: parseFieldType(record.fieldType),
      placeholder: record.placeholder ? String(record.placeholder) : undefined,
      helpText: record.helpText ? String(record.helpText) : undefined,
      isRequired: Boolean(record.isRequired),
      isActive: record.isActive === undefined ? true : Boolean(record.isActive),
      sortOrder: typeof record.sortOrder === 'number' ? record.sortOrder : index,
      defaultValue: record.defaultValue ? String(record.defaultValue) : undefined,
      options: record.options == null ? undefined : (record.options as Prisma.InputJsonValue),
      validation: record.validation == null ? undefined : (record.validation as Prisma.InputJsonValue),
    };
  });
}

function parseDocumentsJson(raw: string): ParsedDocumentRule[] {
  return parseJsonArray(raw).map((item, index) => {
    const record = item as Record<string, unknown>;
    const id = typeof record.id === 'string' && record.id.trim() ? record.id.trim() : undefined;
    const name = String(record.name ?? '').trim();
    const key = String(record.key ?? '')
      .trim()
      .toLowerCase()
      .replace(/[^a-z0-9_]+/g, '_')
      .replace(/^_+|_+$/g, '');

    if (!name || !key) {
      throw new Error('Each document rule requires name and key.');
    }

    const acceptedTypes = Array.isArray(record.acceptedTypes)
      ? record.acceptedTypes.map((entry) => String(entry)).filter(Boolean)
      : ['application/pdf', 'image/jpeg', 'image/png'];

    return {
      id,
      name,
      key,
      category: parseDocumentCategory(record.category),
      isRequired: record.isRequired === undefined ? true : Boolean(record.isRequired),
      allowMultiple: Boolean(record.allowMultiple),
      acceptedTypes,
      maxFiles: typeof record.maxFiles === 'number' ? record.maxFiles : undefined,
      sortOrder: typeof record.sortOrder === 'number' ? record.sortOrder : index,
    };
  });
}

function withStatusMessage(redirectTo: string, status: 'success' | 'error', message: string) {
  const [pathname, queryString = ''] = redirectTo.split('?');
  const params = new URLSearchParams(queryString);
  params.set('status', status);
  params.set('message', message);
  return `${pathname}?${params.toString()}`;
}

export async function createAdminService(formData: FormData) {
  const user = await getCurrentUser();

  if (!user || user.role !== 'ADMIN') {
    redirect('/login');
  }

  const redirectTo = String(formData.get('redirectTo') ?? '/dashboard/admin/services').trim() || '/dashboard/admin/services';
  const code = normalizeCode(String(formData.get('code') ?? ''));
  const name = String(formData.get('name') ?? '').trim();
  const description = String(formData.get('description') ?? '').trim() || null;
  const turnaroundDays = parseNumber(formData.get('turnaroundDays'));
  const regularServiceFee = parseFee(formData.get('regularServiceFee'), 100);
  const fastServiceFee = parseFee(formData.get('fastServiceFee'), 200);
  const fieldsJsonRaw = String(formData.get('fieldsJson') ?? '').trim();
  const documentsJsonRaw = String(formData.get('documentsJson') ?? '').trim();

  if (!code || !name) {
    redirect(`${redirectTo}?status=error&message=Code+and+name+are+required`);
  }

  try {
    const fields = fieldsJsonRaw ? parseFieldsJson(fieldsJsonRaw) : [];
    const documents = documentsJsonRaw ? parseDocumentsJson(documentsJsonRaw) : [];

    await prisma.service.create({
      data: {
        code,
        name,
        description,
        turnaroundDays,
        regularServiceFee: new Prisma.Decimal(regularServiceFee),
        fastServiceFee: new Prisma.Decimal(fastServiceFee),
        isActive: true,
        fields: fields.length
          ? {
              create: fields,
            }
          : undefined,
        documents: documents.length
          ? {
              create: documents,
            }
          : undefined,
      },
    });
  } catch (error) {
    const message = error instanceof Error ? error.message : 'Unable to create service';
    redirect(`${redirectTo}?status=error&message=${encodeURIComponent(message)}`);
  }

  revalidatePath('/dashboard/admin');
  revalidatePath('/dashboard/admin/services');
  revalidatePath('/dashboard/agent/new');
  revalidatePath('/dashboard/user/new');
  redirect(`${redirectTo}?status=success&message=Service+created+successfully`);
}

export async function updateAdminService(formData: FormData) {
  const user = await getCurrentUser();

  if (!user || user.role !== 'ADMIN') {
    redirect('/login');
  }

  const serviceId = String(formData.get('serviceId') ?? '').trim();
  const redirectTo = String(formData.get('redirectTo') ?? `/dashboard/admin/services/${serviceId}/edit`).trim() || `/dashboard/admin/services/${serviceId}/edit`;
  const code = normalizeCode(String(formData.get('code') ?? ''));
  const name = String(formData.get('name') ?? '').trim();
  const description = String(formData.get('description') ?? '').trim() || null;
  const turnaroundDays = parseNumber(formData.get('turnaroundDays'));
  const regularServiceFee = parseFee(formData.get('regularServiceFee'), 100);
  const fastServiceFee = parseFee(formData.get('fastServiceFee'), 200);
  const isActive = String(formData.get('isActive') ?? 'true') !== 'false';
  const fieldsJsonRaw = String(formData.get('fieldsJson') ?? '').trim();
  const documentsJsonRaw = String(formData.get('documentsJson') ?? '').trim();

  if (!serviceId || !code || !name) {
    redirect(withStatusMessage(redirectTo, 'error', 'Service code and name are required'));
  }

  const existingService = await prisma.service.findUnique({
    where: {
      id: serviceId,
    },
    include: {
      fields: {
        select: {
          id: true,
          isActive: true,
        },
      },
      documents: {
        select: {
          id: true,
        },
      },
    },
  });

  if (!existingService) {
    redirect(withStatusMessage('/dashboard/admin/services', 'error', 'Selected service was not found'));
  }

  const codeOwner = await prisma.service.findFirst({
    where: {
      code,
      id: {
        not: serviceId,
      },
    },
    select: {
      id: true,
    },
  });

  if (codeOwner) {
    redirect(withStatusMessage(redirectTo, 'error', 'Another service already uses this service code'));
  }

  try {
    const fields = fieldsJsonRaw ? parseFieldsJson(fieldsJsonRaw) : [];
    const documents = documentsJsonRaw ? parseDocumentsJson(documentsJsonRaw) : [];
    const seenFieldKeys = new Set<string>();
    const seenDocumentKeys = new Set<string>();

    fields.forEach((field) => {
      if (seenFieldKeys.has(field.key)) {
        throw new Error(`Duplicate field key found: ${field.key}`);
      }
      seenFieldKeys.add(field.key);
    });

    documents.forEach((document) => {
      if (seenDocumentKeys.has(document.key)) {
        throw new Error(`Duplicate document key found: ${document.key}`);
      }
      seenDocumentKeys.add(document.key);
    });

    await prisma.$transaction(async (transaction) => {
      await transaction.service.update({
        where: {
          id: serviceId,
        },
        data: {
          code,
          name,
          description,
          turnaroundDays,
          regularServiceFee: new Prisma.Decimal(regularServiceFee),
          fastServiceFee: new Prisma.Decimal(fastServiceFee),
          isActive,
        },
      });

      const existingFieldIds = new Set(existingService.fields.map((field) => field.id));
      const submittedExistingFieldIds = new Set<string>();

      for (const field of fields) {
        const { id, ...fieldData } = field;

        if (id && existingFieldIds.has(id)) {
          submittedExistingFieldIds.add(id);
          await transaction.serviceField.update({
            where: {
              id,
            },
            data: {
              ...fieldData,
              isActive: true,
            },
          });
        } else {
          await transaction.serviceField.create({
            data: {
              serviceId,
              ...fieldData,
              isActive: true,
            },
          });
        }
      }

      const removedActiveFieldIds = existingService.fields
        .filter((field) => field.isActive && !submittedExistingFieldIds.has(field.id))
        .map((field) => field.id);

      if (removedActiveFieldIds.length > 0) {
        await transaction.serviceField.updateMany({
          where: {
            serviceId,
            id: {
              in: removedActiveFieldIds,
            },
          },
          data: {
            isActive: false,
          },
        });
      }

      const existingDocumentIds = new Set(existingService.documents.map((document) => document.id));

      for (const document of documents) {
        const { id, ...documentData } = document;

        if (id && existingDocumentIds.has(id)) {
          await transaction.serviceDocumentRule.update({
            where: {
              id,
            },
            data: documentData,
          });
        } else {
          await transaction.serviceDocumentRule.create({
            data: {
              serviceId,
              ...documentData,
            },
          });
        }
      }
    });
  } catch (error) {
    if (error instanceof Prisma.PrismaClientKnownRequestError && error.code === 'P2002') {
      redirect(withStatusMessage(redirectTo, 'error', 'A field or document key already exists for this service'));
    }

    const message = error instanceof Error ? error.message : 'Unable to update service';
    redirect(withStatusMessage(redirectTo, 'error', message));
  }

  revalidatePath('/dashboard/admin');
  revalidatePath('/dashboard/admin/services');
  revalidatePath(`/dashboard/admin/services/${serviceId}`);
  revalidatePath(`/dashboard/admin/services/${serviceId}/edit`);
  revalidatePath('/dashboard/agent/new');
  revalidatePath('/dashboard/user/new');
  redirect(withStatusMessage(`/dashboard/admin/services/${serviceId}/edit`, 'success', 'Service updated successfully'));
}

export async function updateAdminServicePricing(formData: FormData) {
  const user = await getCurrentUser();

  if (!user || user.role !== 'ADMIN') {
    redirect('/login');
  }

  const serviceId = String(formData.get('serviceId') ?? '').trim();
  const redirectTo = String(formData.get('redirectTo') ?? `/dashboard/admin/services/${serviceId}/edit`).trim() || `/dashboard/admin/services/${serviceId}/edit`;
  const regularServiceFee = parseFee(formData.get('regularServiceFee'), 100);
  const fastServiceFee = parseFee(formData.get('fastServiceFee'), 200);
  const useGlobalSplit = formData.get('useGlobalSplit') === 'on';
  const adminPercent = parseFee(formData.get('adminPercent'), 100);
  const processorPercent = parseFee(formData.get('processorPercent'), 0);
  const agentPercent = parseFee(formData.get('agentPercent'), 0);
  const processorEarning = useGlobalSplit ? 0 : calculateSplitAmount(regularServiceFee, processorPercent);
  const agentMargin = useGlobalSplit ? 0 : calculateSplitAmount(regularServiceFee, agentPercent);
  const adminCut = useGlobalSplit ? 0 : Math.round((regularServiceFee - processorEarning - agentMargin) * 100) / 100;

  if (!serviceId) {
    redirect(withStatusMessage('/dashboard/admin/services', 'error', 'Selected service was not found'));
  }

  if (regularServiceFee < 0 || fastServiceFee < 0 || adminPercent < 0 || processorPercent < 0 || agentPercent < 0) {
    redirect(withStatusMessage(redirectTo, 'error', 'Service fees cannot be negative'));
  }

  if (!useGlobalSplit && !validatePercentageSplit(adminPercent, processorPercent, agentPercent)) {
    redirect(withStatusMessage(redirectTo, 'error', 'Settlement split percentages must total 100%.'));
  }

  if (!useGlobalSplit && !validateServiceFeeSplit(regularServiceFee, adminCut, processorEarning, agentMargin)) {
    redirect(withStatusMessage(redirectTo, 'error', 'Calculated settlement split must equal service charge.'));
  }

  const service = await prisma.service.findUnique({
    where: {
      id: serviceId,
    },
    select: {
      id: true,
      name: true,
    },
  });

  if (!service) {
    redirect(withStatusMessage('/dashboard/admin/services', 'error', 'Selected service was not found'));
  }

  try {
    await prisma.service.update({
      where: {
        id: serviceId,
      },
      data: {
        regularServiceFee: new Prisma.Decimal(regularServiceFee),
        fastServiceFee: new Prisma.Decimal(fastServiceFee),
        adminCut: new Prisma.Decimal(adminCut),
        processorEarning: new Prisma.Decimal(processorEarning),
        agentMargin: new Prisma.Decimal(agentMargin),
      },
    });
  } catch (error) {
    const message = error instanceof Error ? error.message : 'Unable to update service pricing';
    redirect(withStatusMessage(redirectTo, 'error', message));
  }

  revalidatePath('/dashboard/admin');
  revalidatePath('/dashboard/admin/services');
  revalidatePath(`/dashboard/admin/services/${serviceId}`);
  revalidatePath(`/dashboard/admin/services/${serviceId}/edit`);
  revalidatePath('/dashboard/agent/new');
  revalidatePath('/dashboard/user/new');
  redirect(withStatusMessage(redirectTo, 'success', `${service.name} pricing updated successfully`));
}

export async function upsertServiceDistrictFee(formData: FormData) {
  const user = await getCurrentUser();

  if (!user || user.role !== 'ADMIN') {
    redirect('/login');
  }

  const serviceId = normalizeText(formData.get('serviceId'));
  const districtId = normalizeText(formData.get('districtId'));
  const redirectTo = normalizeText(formData.get('redirectTo')) || `/dashboard/admin/services/${serviceId}/edit`;
  const regularServiceFee = parseFee(formData.get('regularServiceFee'), 100);
  const fastServiceFee = parseFee(formData.get('fastServiceFee'), 200);
  const notes = normalizeText(formData.get('notes')) || null;
  const isActive = normalizeText(formData.get('isActive')) !== 'false';

  if (!serviceId || !districtId) {
    redirect(withStatusMessage(redirectTo, 'error', 'Service and district are required'));
  }

  if (regularServiceFee < 0 || fastServiceFee < 0) {
    redirect(withStatusMessage(redirectTo, 'error', 'Service fees cannot be negative'));
  }

  const [service, district] = await Promise.all([
    prisma.service.findUnique({
      where: { id: serviceId },
      select: { id: true, name: true },
    }),
    prisma.masterDistrict.findUnique({
      where: { id: districtId },
      select: { id: true, nameEn: true },
    }),
  ]);

  if (!service) {
    redirect(withStatusMessage('/dashboard/admin/services', 'error', 'Selected service was not found'));
  }

  if (!district) {
    redirect(withStatusMessage(redirectTo, 'error', 'Selected district was not found'));
  }

  try {
    await prisma.serviceDistrictFee.upsert({
      where: {
        serviceId_districtId: {
          serviceId,
          districtId,
        },
      },
      update: {
        regularServiceFee: new Prisma.Decimal(regularServiceFee),
        fastServiceFee: new Prisma.Decimal(fastServiceFee),
        notes,
        isActive,
      },
      create: {
        serviceId,
        districtId,
        regularServiceFee: new Prisma.Decimal(regularServiceFee),
        fastServiceFee: new Prisma.Decimal(fastServiceFee),
        notes,
        isActive,
      },
    });
  } catch (error) {
    const message = error instanceof Error ? error.message : 'Unable to save district fee';
    redirect(withStatusMessage(redirectTo, 'error', message));
  }

  revalidatePath('/dashboard/admin/services');
  revalidatePath(`/dashboard/admin/services/${serviceId}`);
  revalidatePath(`/dashboard/admin/services/${serviceId}/edit`);
  revalidatePath('/dashboard/agent/new');
  redirect(withStatusMessage(redirectTo, 'success', `District fee updated for ${service.name} in ${district.nameEn}`));
}

export async function toggleServiceDistrictFeeStatus(formData: FormData) {
  const user = await getCurrentUser();

  if (!user || user.role !== 'ADMIN') {
    redirect('/login');
  }

  const serviceId = normalizeText(formData.get('serviceId'));
  const districtId = normalizeText(formData.get('districtId'));
  const redirectTo = normalizeText(formData.get('redirectTo')) || `/dashboard/admin/services/${serviceId}/edit`;
  const nextIsActive = normalizeText(formData.get('nextIsActive')) === 'true';

  if (!serviceId || !districtId) {
    redirect(withStatusMessage(redirectTo, 'error', 'Service and district are required'));
  }

  await prisma.serviceDistrictFee.update({
    where: {
      serviceId_districtId: {
        serviceId,
        districtId,
      },
    },
    data: {
      isActive: nextIsActive,
    },
  });

  revalidatePath('/dashboard/admin/services');
  revalidatePath(`/dashboard/admin/services/${serviceId}`);
  revalidatePath(`/dashboard/admin/services/${serviceId}/edit`);
  revalidatePath('/dashboard/agent/new');
  redirect(withStatusMessage(redirectTo, 'success', `District fee ${nextIsActive ? 'activated' : 'deactivated'} successfully`));
}

export async function markApplicationSettlementSettled(formData: FormData) {
  const user = await getCurrentUser();

  if (!user || user.role !== 'ADMIN') {
    redirect('/login');
  }

  const settlementId = normalizeText(formData.get('settlementId'));
  const redirectTo = normalizeText(formData.get('redirectTo')) || '/dashboard/admin/settlements';
  const payoutMethod = parsePayoutMethod(formData.get('payoutMethod'));
  const payoutReference = normalizeText(formData.get('payoutReference')) || null;
  const settlementNote = normalizeText(formData.get('settlementNote')) || null;

  if (!settlementId) {
    redirect(withStatusMessage(redirectTo, 'error', 'Settlement record was not found'));
  }

  if (!payoutMethod) {
    redirect(withStatusMessage(redirectTo, 'error', 'Select a payout method before marking settlement as paid'));
  }

  const settlement = await prisma.applicationSettlement.findUnique({
    where: {
      id: settlementId,
    },
    select: {
      id: true,
      status: true,
    },
  });

  if (!settlement) {
    redirect(withStatusMessage(redirectTo, 'error', 'Settlement record was not found'));
  }

  if (settlement.status !== 'EARNED') {
    redirect(withStatusMessage(redirectTo, 'error', 'Only earned processor settlements can be marked as settled'));
  }

  await prisma.applicationSettlement.update({
    where: {
      id: settlementId,
    },
    data: {
      status: 'SETTLED',
      settledAt: new Date(),
      settledByAdminId: user.id,
      payoutMethod,
      payoutReference,
      settlementNote,
    },
  });

  revalidatePath('/dashboard/admin/settlements');
  revalidatePath('/dashboard/processor/earnings');
  redirect(withStatusMessage(redirectTo, 'success', 'Settlement marked as paid manually'));
}

export async function resolveAdminDispute(formData: FormData) {
  const user = await getCurrentUser();
  if (!user || user.role !== 'ADMIN') {
    redirect('/login');
  }

  const settlementId = normalizeText(formData.get('settlementId'));
  const resolution = normalizeText(formData.get('resolution')); // 'REFUND_AGENT' | 'PAYOUT_PROCESSOR'
  const note = normalizeText(formData.get('note')) || 'Admin arbitration resolution';
  const redirectTo = normalizeText(formData.get('redirectTo')) || '/dashboard/admin/settlements';

  if (!settlementId || !resolution) {
    redirect(withStatusMessage(redirectTo, 'error', 'Settlement and resolution action are required'));
  }

  const settlement = await prisma.applicationSettlement.findUnique({
    where: { id: settlementId },
    include: {
      application: {
        select: {
          id: true,
          applicationNo: true,
        },
      },
    },
  });

  if (!settlement) {
    redirect(withStatusMessage(redirectTo, 'error', 'Settlement record not found'));
  }

  if (resolution === 'REFUND_AGENT') {
    await prisma.$transaction(async (tx) => {
      await tx.applicationSettlement.update({
        where: { id: settlementId },
        data: {
          status: 'CANCELLED',
          settlementNote: `Dispute refunded to agent. Note: ${note}`,
          settledByAdminId: user.id,
        },
      });

      await persistApplicationWithStatusLog(tx, {
        applicationId: settlement.applicationId,
        fromStatus: await tx.application
          .findUnique({ where: { id: settlement.applicationId }, select: { currentStatus: true } })
          .then((applicationRecord) => applicationRecord?.currentStatus ?? null),
        toStatus: 'REJECTED',
        changedById: user.id,
        note: `Dispute resolved by admin: Refunded to Agent. ${note}`,
        createData: {
          applicationNo: settlement.application.applicationNo,
          serviceId: await tx.application
            .findUnique({ where: { id: settlement.applicationId }, select: { serviceId: true } })
            .then((applicationRecord) => applicationRecord?.serviceId ?? settlement.applicationId),
          applicantId: await tx.application
            .findUnique({ where: { id: settlement.applicationId }, select: { applicantId: true } })
            .then((applicationRecord) => applicationRecord?.applicantId ?? settlement.agentId),
          remarks: `Dispute resolved by admin: Refunded to Agent. ${note}`,
        },
        updateData: {
          remarks: `Dispute resolved by admin: Refunded to Agent. ${note}`,
        },
      });

      await tx.agentWallet.upsert({
        where: { agentId: settlement.agentId },
        update: {
          balance: { increment: settlement.totalServiceFee },
        },
        create: {
          agentId: settlement.agentId,
          balance: settlement.totalServiceFee,
        },
      });

      const wallet = await tx.agentWallet.findUniqueOrThrow({ where: { agentId: settlement.agentId } });

      await tx.walletTransaction.create({
        data: {
          walletId: wallet.id,
          agentId: settlement.agentId,
          applicationId: settlement.applicationId,
          type: 'CREDIT',
          source: 'REFUND',
          amount: settlement.totalServiceFee,
          status: 'SUCCESS',
          description: `Dispute refund for application ${settlement.application.applicationNo}`,
        },
      });
    });
  } else if (resolution === 'PAYOUT_PROCESSOR') {
    await prisma.$transaction(async (tx) => {
      const latestAssignment = await tx.assignment.findFirst({
        where: { applicationId: settlement.applicationId },
        orderBy: { assignedAt: 'desc' },
      });
      const processorId = latestAssignment?.processorId || null;

      await tx.applicationSettlement.update({
        where: { id: settlementId },
        data: {
          status: 'EARNED',
          processorId,
          settlementNote: `Dispute payout forced to processor. Note: ${note}`,
          settledByAdminId: user.id,
        },
      });

      await persistApplicationWithStatusLog(tx, {
        applicationId: settlement.applicationId,
        fromStatus: await tx.application
          .findUnique({ where: { id: settlement.applicationId }, select: { currentStatus: true } })
          .then((applicationRecord) => applicationRecord?.currentStatus ?? null),
        toStatus: 'COMPLETED',
        changedById: user.id,
        note: `Dispute resolved by admin: Processor Payout. ${note}`,
        createData: {
          applicationNo: settlement.application.applicationNo,
          serviceId: await tx.application
            .findUnique({ where: { id: settlement.applicationId }, select: { serviceId: true } })
            .then((applicationRecord) => applicationRecord?.serviceId ?? settlement.applicationId),
          applicantId: await tx.application
            .findUnique({ where: { id: settlement.applicationId }, select: { applicantId: true } })
            .then((applicationRecord) => applicationRecord?.applicantId ?? settlement.agentId),
          completedAt: new Date(),
          remarks: `Dispute resolved by admin: Processor Payout. ${note}`,
        },
        updateData: {
          completedAt: new Date(),
          remarks: `Dispute resolved by admin: Processor Payout. ${note}`,
        },
      });

      await tx.assignment.updateMany({
        where: {
          applicationId: settlement.applicationId,
          isActive: true,
        },
        data: {
          isActive: false,
          unassignedAt: new Date(),
        },
      });
    });
  }

  revalidatePath('/dashboard/admin/settlements');
  revalidatePath('/dashboard/processor/earnings');
  redirect(withStatusMessage(redirectTo, 'success', `Dispute resolved via ${resolution === 'REFUND_AGENT' ? 'Agent Refund' : 'Processor Payout'}`));
}

export async function updateGlobalSettlementSplit(formData: FormData) {
  const user = await getCurrentUser();

  if (!user || user.role !== 'ADMIN') {
    redirect('/login');
  }

  const redirectTo = normalizeText(formData.get('redirectTo')) || '/dashboard/admin/settings';
  const adminPercent = parseFee(formData.get('adminPercent'), 100);
  const processorPercent = parseFee(formData.get('processorPercent'), 0);
  const agentPercent = parseFee(formData.get('agentPercent'), 0);

  if (!validatePercentageSplit(adminPercent, processorPercent, agentPercent)) {
    redirect(withStatusMessage(redirectTo, 'error', 'Global split percentages must total 100%.'));
  }

  try {
    await updateGlobalFeeSplitPercentages({
      adminPercent,
      processorPercent,
      agentPercent,
    });
  } catch (error) {
    redirect(withStatusMessage(redirectTo, 'error', error instanceof Error ? error.message : 'Unable to update global settlement split'));
  }

  revalidatePath('/dashboard/admin/settings');
  revalidatePath('/dashboard/admin/services');
  redirect(withStatusMessage(redirectTo, 'success', 'Global settlement split updated successfully'));
}

export async function toggleAdminServiceStatus(formData: FormData) {
  const user = await getCurrentUser();

  if (!user || user.role !== 'ADMIN') {
    redirect('/login');
  }

  const serviceId = String(formData.get('serviceId') ?? '').trim();
  const redirectTo = String(formData.get('redirectTo') ?? '/dashboard/admin/services').trim() || '/dashboard/admin/services';
  const nextIsActiveRaw = String(formData.get('nextIsActive') ?? '').trim();

  if (!serviceId) {
    redirect(withStatusMessage('/dashboard/admin/services', 'error', 'Selected service was not found'));
  }

  const service = await prisma.service.findUnique({
    where: {
      id: serviceId,
    },
    select: {
      id: true,
      name: true,
      isActive: true,
    },
  });

  if (!service) {
    redirect(withStatusMessage('/dashboard/admin/services', 'error', 'Selected service was not found'));
  }

  const nextIsActive = nextIsActiveRaw ? nextIsActiveRaw === 'true' : !service.isActive;

  try {
    await prisma.service.update({
      where: {
        id: serviceId,
      },
      data: {
        isActive: nextIsActive,
      },
    });
  } catch (error) {
    const message = error instanceof Error ? error.message : 'Unable to update service status';
    redirect(withStatusMessage(redirectTo, 'error', message));
  }

  revalidatePath('/dashboard/admin');
  revalidatePath('/dashboard/admin/services');
  revalidatePath(`/dashboard/admin/services/${serviceId}`);
  revalidatePath(`/dashboard/admin/services/${serviceId}/edit`);
  revalidatePath('/dashboard/agent/new');
  revalidatePath('/dashboard/user/new');
  redirect(withStatusMessage(redirectTo, 'success', `${service.name} has been ${nextIsActive ? 'activated' : 'deactivated'}`));
}

export async function installIncomeCertificateService(formData?: FormData) {
  const user = await getCurrentUser();

  if (!user || user.role !== 'ADMIN') {
    redirect('/login');
  }

  const redirectTo = String(formData?.get('redirectTo') ?? '/dashboard/admin').trim() || '/dashboard/admin';

  try {
    const existing = await prisma.service.findUnique({
      where: {
        code: INCOME_CERTIFICATE_SERVICE.code,
      },
      select: {
        id: true,
        applications: {
          select: {
            id: true,
          },
          take: 1,
        },
      },
    });

    if (existing?.applications.length) {
      redirect(
        `${redirectTo}?status=error&message=Income+Certificate+service+already+has+applications.+Create+a+new+service+version+instead+of+reinstalling+it`,
      );
    }

    await prisma.$transaction(async (transaction) => {
      if (existing) {
        await transaction.serviceField.deleteMany({
          where: {
            serviceId: existing.id,
          },
        });

        await transaction.serviceDocumentRule.deleteMany({
          where: {
            serviceId: existing.id,
          },
        });

        await transaction.service.update({
          where: {
            id: existing.id,
          },
          data: {
            name: INCOME_CERTIFICATE_SERVICE.name,
            description: INCOME_CERTIFICATE_SERVICE.description,
            isActive: true,
            fields: {
              create: INCOME_CERTIFICATE_FIELDS,
            },
            documents: {
              create: INCOME_CERTIFICATE_DOCUMENTS,
            },
          },
        });

        return;
      }

      await transaction.service.create({
        data: {
          ...INCOME_CERTIFICATE_SERVICE,
          fields: {
            create: INCOME_CERTIFICATE_FIELDS,
          },
          documents: {
            create: INCOME_CERTIFICATE_DOCUMENTS,
          },
        },
      });
    });
  } catch (error) {
    const message = error instanceof Error ? error.message : 'Unable to install Income Certificate service';
    redirect(`${redirectTo}?status=error&message=${encodeURIComponent(message)}`);
  }

  revalidatePath('/dashboard/admin');
  revalidatePath('/dashboard/admin/services');
  revalidatePath('/dashboard/agent/new');
  revalidatePath('/dashboard/user/new');
  redirect(`${redirectTo}?status=success&message=Income+Certificate+service+installed`);
}

export async function installNonCreamyLayerService(formData?: FormData) {
  const user = await getCurrentUser();

  if (!user || user.role !== 'ADMIN') {
    redirect('/login');
  }

  const redirectTo = String(formData?.get('redirectTo') ?? '/dashboard/admin/services').trim() || '/dashboard/admin/services';

  try {
    const existing = await prisma.service.findUnique({
      where: {
        code: NON_CREAMY_LAYER_SERVICE.code,
      },
      select: {
        id: true,
      },
    });

    await prisma.$transaction(async (transaction) => {
      const service = existing
        ? await transaction.service.update({
            where: {
              id: existing.id,
            },
            data: {
              name: NON_CREAMY_LAYER_SERVICE.name,
              description: NON_CREAMY_LAYER_SERVICE.description,
              turnaroundDays: NON_CREAMY_LAYER_SERVICE.turnaroundDays,
              isActive: true,
            },
            select: {
              id: true,
            },
          })
        : await transaction.service.create({
            data: NON_CREAMY_LAYER_SERVICE,
            select: {
              id: true,
            },
          });

      for (const field of NON_CREAMY_LAYER_FIELDS) {
        await transaction.serviceField.upsert({
          where: {
            serviceId_key: {
              serviceId: service.id,
              key: field.key,
            },
          },
          update: {
            ...field,
            isActive: true,
          },
          create: {
            serviceId: service.id,
            ...field,
          },
        });
      }

      for (const documentRule of NON_CREAMY_LAYER_DOCUMENTS) {
        await transaction.serviceDocumentRule.upsert({
          where: {
            serviceId_key: {
              serviceId: service.id,
              key: documentRule.key,
            },
          },
          update: documentRule,
          create: {
            serviceId: service.id,
            ...documentRule,
          },
        });
      }
    });
  } catch (error) {
    const message = error instanceof Error ? error.message : 'Unable to install Non-Creamy Layer Certificate service';
    redirect(`${redirectTo}?status=error&message=${encodeURIComponent(message)}`);
  }

  revalidatePath('/dashboard/admin');
  revalidatePath('/dashboard/admin/services');
  revalidatePath('/dashboard/agent/new');
  revalidatePath('/dashboard/user/new');
  redirect(`${redirectTo}?status=success&message=Non-Creamy+Layer+Certificate+service+installed`);
}

export async function installDomicileCertificateService(formData?: FormData) {
  const user = await getCurrentUser();

  if (!user || user.role !== 'ADMIN') {
    redirect('/login');
  }

  const redirectTo = String(formData?.get('redirectTo') ?? '/dashboard/admin/services').trim() || '/dashboard/admin/services';

  try {
    const existing = await prisma.service.findUnique({
      where: {
        code: DOMICILE_CERTIFICATE_SERVICE.code,
      },
      select: {
        id: true,
      },
    });

    await prisma.$transaction(async (transaction) => {
      const service = existing
        ? await transaction.service.update({
            where: {
              id: existing.id,
            },
            data: {
              name: DOMICILE_CERTIFICATE_SERVICE.name,
              description: DOMICILE_CERTIFICATE_SERVICE.description,
              turnaroundDays: DOMICILE_CERTIFICATE_SERVICE.turnaroundDays,
              isActive: true,
            },
            select: {
              id: true,
            },
          })
        : await transaction.service.create({
            data: DOMICILE_CERTIFICATE_SERVICE,
            select: {
              id: true,
            },
          });

      for (const field of DOMICILE_CERTIFICATE_FIELDS) {
        await transaction.serviceField.upsert({
          where: {
            serviceId_key: {
              serviceId: service.id,
              key: field.key,
            },
          },
          update: {
            ...field,
            isActive: true,
          },
          create: {
            serviceId: service.id,
            ...field,
          },
        });
      }

      for (const documentRule of DOMICILE_CERTIFICATE_DOCUMENTS) {
        await transaction.serviceDocumentRule.upsert({
          where: {
            serviceId_key: {
              serviceId: service.id,
              key: documentRule.key,
            },
          },
          update: documentRule,
          create: {
            serviceId: service.id,
            ...documentRule,
          },
        });
      }
    });
  } catch (error) {
    const message = error instanceof Error ? error.message : 'Unable to install Domicile Certificate service';
    redirect(`${redirectTo}?status=error&message=${encodeURIComponent(message)}`);
  }

  revalidatePath('/dashboard/admin');
  revalidatePath('/dashboard/admin/services');
  revalidatePath('/dashboard/agent/new');
  revalidatePath('/dashboard/user/new');
  redirect(`${redirectTo}?status=success&message=Domicile+Certificate+service+installed`);
}

export async function installCasteCertificateService(formData?: FormData) {
  const user = await getCurrentUser();

  if (!user || user.role !== 'ADMIN') {
    redirect('/login');
  }

  const redirectTo = String(formData?.get('redirectTo') ?? '/dashboard/admin/services').trim() || '/dashboard/admin/services';

  try {
    const existing = await prisma.service.findUnique({
      where: {
        code: CASTE_CERTIFICATE_SERVICE.code,
      },
      select: {
        id: true,
      },
    });

    await prisma.$transaction(async (transaction) => {
      const service = existing
        ? await transaction.service.update({
            where: {
              id: existing.id,
            },
            data: {
              name: CASTE_CERTIFICATE_SERVICE.name,
              description: CASTE_CERTIFICATE_SERVICE.description,
              turnaroundDays: CASTE_CERTIFICATE_SERVICE.turnaroundDays,
              isActive: true,
            },
            select: {
              id: true,
            },
          })
        : await transaction.service.create({
            data: CASTE_CERTIFICATE_SERVICE,
            select: {
              id: true,
            },
          });

      for (const field of CASTE_CERTIFICATE_FIELDS) {
        await transaction.serviceField.upsert({
          where: {
            serviceId_key: {
              serviceId: service.id,
              key: field.key,
            },
          },
          update: {
            ...field,
            isActive: true,
          },
          create: {
            serviceId: service.id,
            ...field,
          },
        });
      }

      for (const documentRule of CASTE_CERTIFICATE_DOCUMENTS) {
        await transaction.serviceDocumentRule.upsert({
          where: {
            serviceId_key: {
              serviceId: service.id,
              key: documentRule.key,
            },
          },
          update: documentRule,
          create: {
            serviceId: service.id,
            ...documentRule,
          },
        });
      }
    });
  } catch (error) {
    const message = error instanceof Error ? error.message : 'Unable to install Caste Certificate service';
    redirect(`${redirectTo}?status=error&message=${encodeURIComponent(message)}`);
  }

  revalidatePath('/dashboard/admin');
  revalidatePath('/dashboard/admin/services');
  revalidatePath('/dashboard/agent/new');
  revalidatePath('/dashboard/user/new');
  redirect(`${redirectTo}?status=success&message=Caste+Certificate+service+installed`);
}

export async function installExpandedDefaultServices(formData?: FormData) {
  const user = await getCurrentUser();

  if (!user || user.role !== 'ADMIN') {
    redirect('/login');
  }

  const redirectTo = String(formData?.get('redirectTo') ?? '/dashboard/admin/services').trim() || '/dashboard/admin/services';

  try {
    await prisma.$transaction(async (transaction) => {
      for (const definition of EXPANDED_DEFAULT_SERVICES) {
        const service = await transaction.service.upsert({
          where: {
            code: definition.service.code,
          },
          update: {
            name: definition.service.name,
            description: definition.service.description,
            isActive: definition.service.isActive,
            turnaroundDays: definition.service.turnaroundDays ?? null,
          },
          create: {
            code: definition.service.code,
            name: definition.service.name,
            description: definition.service.description,
            isActive: definition.service.isActive,
            turnaroundDays: definition.service.turnaroundDays ?? null,
          },
        });

        for (const field of definition.fields) {
          await transaction.serviceField.upsert({
            where: {
              serviceId_key: {
                serviceId: service.id,
                key: field.key,
              },
            },
            update: field,
            create: {
              serviceId: service.id,
              ...field,
            },
          });
        }

        for (const documentRule of definition.documents) {
          await transaction.serviceDocumentRule.upsert({
            where: {
              serviceId_key: {
                serviceId: service.id,
                key: documentRule.key,
              },
            },
            update: documentRule,
            create: {
              serviceId: service.id,
              ...documentRule,
            },
          });
        }
      }
    });
  } catch (error) {
    const message = error instanceof Error ? error.message : 'Unable to install expanded default services';
    redirect(`${redirectTo}?status=error&message=${encodeURIComponent(message)}`);
  }

  revalidatePath('/dashboard/admin');
  revalidatePath('/dashboard/admin/services');
  revalidatePath('/dashboard/agent/new');
  revalidatePath('/dashboard/user/new');
  redirect(`${redirectTo}?status=success&message=Ration,+Senior+Citizen,+and+Shop+Act+services+installed`);
}

export async function createInternalUser(formData: FormData) {
  const user = await getCurrentUser();

  if (!user || user.role !== 'ADMIN') {
    redirect('/login');
  }

  const name = String(formData.get('name') ?? '').trim();
  const phone = normalizePhone(String(formData.get('phone') ?? ''));
  const password = String(formData.get('password') ?? '');
  const roleValue = String(formData.get('role') ?? '');
  const isActive = String(formData.get('isActive') ?? 'true') !== 'false';

  if (!name || !phone || !password || !roleValue) {
    redirect('/dashboard/admin/users?status=error&message=Name%2C+phone%2C+role+and+password+are+required');
  }

  if (!isInternalUserRole(roleValue)) {
    redirect('/dashboard/admin/users?status=error&message=Invalid+role+selected');
  }

  const passwordValidationError = validateStrongPassword(password);
  if (passwordValidationError) {
    redirect(`/dashboard/admin/users?status=error&message=${encodeURIComponent(passwordValidationError)}`);
  }

  const email = normalizeEmail(phone);
  const existingUser = await prisma.user.findFirst({
    where: {
      OR: [{ phone }, { email }],
    },
    select: {
      id: true,
      phone: true,
      email: true,
    },
  });

  if (existingUser) {
    redirect('/dashboard/admin/users?status=error&message=User+with+this+mobile+number+already+exists');
  }

  try {
    const passwordHash = await bcrypt.hash(password, 12);

    await prisma.user.create({
      data: {
        name,
        phone,
        email,
        passwordHash,
        role: roleValue,
        isActive,
      },
    });
  } catch (error) {
    if (error instanceof Prisma.PrismaClientKnownRequestError && error.code === 'P2002') {
      redirect('/dashboard/admin/users?status=error&message=User+with+this+mobile+number+or+email+already+exists');
    }

    const message = error instanceof Error ? error.message : 'Unable to create internal user';
    redirect(`/dashboard/admin/users?status=error&message=${encodeURIComponent(message)}`);
  }

  revalidatePath('/dashboard/admin/users');
  revalidatePath('/dashboard/admin');
  redirect(`/dashboard/admin/users?status=success&message=${encodeURIComponent(`${roleValue.replace(/_/g, ' ')} account created successfully`)}`);
}

export async function updateInternalUser(formData: FormData) {
  const currentUser = await getCurrentUser();

  if (!currentUser || currentUser.role !== 'ADMIN') {
    redirect('/login');
  }

  const userId = String(formData.get('userId') ?? '').trim();
  const redirectTo = String(formData.get('redirectTo') ?? `/dashboard/admin/users/${userId}/edit`).trim() || `/dashboard/admin/users/${userId}/edit`;
  const name = String(formData.get('name') ?? '').trim();
  const phone = normalizePhone(String(formData.get('phone') ?? ''));
  const roleValue = String(formData.get('role') ?? '');
  const isActive = String(formData.get('isActive') ?? 'true') !== 'false';

  if (!userId || !name || !phone || !roleValue) {
    redirect(withStatusMessage(redirectTo, 'error', 'Name, mobile number, and role are required'));
  }

  if (!isInternalUserRole(roleValue)) {
    redirect(withStatusMessage(redirectTo, 'error', 'Invalid internal role selected'));
  }

  const targetUser = await prisma.user.findUnique({
    where: {
      id: userId,
    },
    select: {
      id: true,
      email: true,
      phone: true,
      role: true,
      isActive: true,
    },
  });

  if (!targetUser || !isInternalUserRole(targetUser.role)) {
    redirect(withStatusMessage('/dashboard/admin/users', 'error', 'Selected internal user was not found'));
  }

  if (currentUser.id === userId && !isActive) {
    redirect(withStatusMessage(redirectTo, 'error', 'You cannot deactivate your own admin account'));
  }

  const email = normalizeEmail(phone);
  const existingUser = await prisma.user.findFirst({
    where: {
      id: {
        not: userId,
      },
      OR: [{ phone }, { email }],
    },
    select: {
      id: true,
    },
  });

  if (existingUser) {
    redirect(withStatusMessage(redirectTo, 'error', 'Another internal user already uses this mobile number'));
  }

  try {
    await prisma.user.update({
      where: {
        id: userId,
      },
      data: {
        name,
        phone,
        email,
        role: roleValue,
        isActive,
      },
    });
  } catch (error) {
    if (error instanceof Prisma.PrismaClientKnownRequestError && error.code === 'P2002') {
      redirect(withStatusMessage(redirectTo, 'error', 'Another internal user already uses this mobile number or email'));
    }

    const message = error instanceof Error ? error.message : 'Unable to update internal user';
    redirect(withStatusMessage(redirectTo, 'error', message));
  }

  revalidatePath('/dashboard/admin');
  revalidatePath('/dashboard/admin/users');
  revalidatePath(`/dashboard/admin/users/${userId}/edit`);
  redirect(withStatusMessage(redirectTo, 'success', 'Internal user details updated successfully'));
}

export async function updateCyberAgentServiceAccess(formData: FormData) {
  const currentUser = await getCurrentUser();

  if (!currentUser || currentUser.role !== 'ADMIN') {
    redirect('/login');
  }

  const userId = String(formData.get('userId') ?? '').trim();
  const redirectTo = String(formData.get('redirectTo') ?? `/dashboard/admin/users/${userId}/edit`).trim() || `/dashboard/admin/users/${userId}/edit`;
  const selectedServiceIds = Array.from(new Set(formData.getAll('serviceIds').map((value) => String(value).trim()).filter(Boolean)));

  if (!userId) {
    redirect(withStatusMessage('/dashboard/admin/users', 'error', 'Selected internal user was not found'));
  }

  const targetUser = await prisma.user.findUnique({
    where: {
      id: userId,
    },
    select: {
      id: true,
      name: true,
      role: true,
    },
  });

  if (!targetUser || targetUser.role !== 'CYBER_AGENT') {
    redirect(withStatusMessage('/dashboard/admin/users', 'error', 'Selected cyber agent was not found'));
  }

  const validServices = selectedServiceIds.length
    ? await prisma.service.findMany({
        where: {
          id: {
            in: selectedServiceIds,
          },
        },
        select: {
          id: true,
        },
      })
    : [];

  if (validServices.length !== selectedServiceIds.length) {
    redirect(withStatusMessage(redirectTo, 'error', 'One or more selected services were not found'));
  }

  try {
    await prisma.$transaction(async (transaction) => {
      await transaction.agentServiceAccess.deleteMany({
        where: {
          userId,
        },
      });

      if (selectedServiceIds.length > 0) {
        await transaction.agentServiceAccess.createMany({
          data: selectedServiceIds.map((serviceId) => ({
            userId,
            serviceId,
            grantedById: currentUser.id,
          })),
        });
      }
    });
  } catch (error) {
    const message = error instanceof Error ? error.message : 'Unable to update service access';
    redirect(withStatusMessage(redirectTo, 'error', message));
  }

  revalidatePath('/dashboard/admin');
  revalidatePath('/dashboard/admin/users');
  revalidatePath(`/dashboard/admin/users/${userId}/edit`);
  revalidatePath('/dashboard/agent/new');
  redirect(withStatusMessage(redirectTo, 'success', `${targetUser.name} service access updated successfully`));
}

export async function resetInternalUserPassword(formData: FormData) {
  const currentUser = await getCurrentUser();

  if (!currentUser || currentUser.role !== 'ADMIN') {
    redirect('/login');
  }

  const userId = String(formData.get('userId') ?? '').trim();
  const redirectTo = String(formData.get('redirectTo') ?? `/dashboard/admin/users/${userId}/edit`).trim() || `/dashboard/admin/users/${userId}/edit`;
  const password = String(formData.get('password') ?? '');
  const confirmPassword = String(formData.get('confirmPassword') ?? '');

  if (!userId || !password || !confirmPassword) {
    redirect(withStatusMessage(redirectTo, 'error', 'New password and confirm password are required'));
  }

  const passwordValidationError = validateStrongPassword(password);
  if (passwordValidationError) {
    redirect(withStatusMessage(redirectTo, 'error', passwordValidationError));
  }

  if (password !== confirmPassword) {
    redirect(withStatusMessage(redirectTo, 'error', 'Password and confirm password do not match'));
  }

  const targetUser = await prisma.user.findUnique({
    where: {
      id: userId,
    },
    select: {
      id: true,
      role: true,
    },
  });

  if (!targetUser || !isInternalUserRole(targetUser.role)) {
    redirect(withStatusMessage('/dashboard/admin/users', 'error', 'Selected internal user was not found'));
  }

  try {
    const passwordHash = await hashPassword(password);
    await prisma.user.update({
      where: {
        id: userId,
      },
      data: {
        passwordHash,
      },
    });
  } catch (error) {
    const message = error instanceof Error ? error.message : 'Unable to reset password';
    redirect(withStatusMessage(redirectTo, 'error', message));
  }

  revalidatePath('/dashboard/admin/users');
  revalidatePath(`/dashboard/admin/users/${userId}/edit`);
  redirect(withStatusMessage(redirectTo, 'success', 'Password reset successfully'));
}

export async function toggleInternalUserStatus(formData: FormData) {
  const currentUser = await getCurrentUser();

  if (!currentUser || currentUser.role !== 'ADMIN') {
    redirect('/login');
  }

  const userId = String(formData.get('userId') ?? '').trim();
  const redirectTo = String(formData.get('redirectTo') ?? '/dashboard/admin/users').trim() || '/dashboard/admin/users';
  const nextIsActiveRaw = String(formData.get('nextIsActive') ?? '').trim();

  if (!userId) {
    redirect(withStatusMessage('/dashboard/admin/users', 'error', 'Selected internal user was not found'));
  }

  const targetUser = await prisma.user.findUnique({
    where: {
      id: userId,
    },
    select: {
      id: true,
      name: true,
      role: true,
      isActive: true,
    },
  });

  if (!targetUser || !isInternalUserRole(targetUser.role)) {
    redirect(withStatusMessage('/dashboard/admin/users', 'error', 'Selected internal user was not found'));
  }

  const nextIsActive = nextIsActiveRaw ? nextIsActiveRaw === 'true' : !targetUser.isActive;

  if (currentUser.id === userId && !nextIsActive) {
    redirect(withStatusMessage(redirectTo, 'error', 'You cannot deactivate your own admin account'));
  }

  try {
    await prisma.user.update({
      where: {
        id: userId,
      },
      data: {
        isActive: nextIsActive,
      },
    });
  } catch (error) {
    const message = error instanceof Error ? error.message : 'Unable to update user status';
    redirect(withStatusMessage(redirectTo, 'error', message));
  }

  revalidatePath('/dashboard/admin');
  revalidatePath('/dashboard/admin/users');
  revalidatePath(`/dashboard/admin/users/${userId}/edit`);
  redirect(withStatusMessage(redirectTo, 'success', `${targetUser.name} has been ${nextIsActive ? 'activated' : 'deactivated'}`));
}

export async function updateAdminApplicationStatus(formData: FormData) {
  const user = await getCurrentUser();

  if (!user || user.role !== 'ADMIN') {
    redirect('/login');
  }

  const applicationNo = String(formData.get('applicationNo') ?? '').trim();
  const toStatus = String(formData.get('toStatus') ?? '').trim() as ApplicationStatus;
  const remarks = String(formData.get('remarks') ?? '').trim();
  const officialApplicationId = String(formData.get('officialApplicationId') ?? '').trim();

  if (!applicationNo) {
    redirect('/dashboard/admin/applications?error=Application+number+is+required');
  }

  const application = await prisma.application.findUnique({
    where: { applicationNo },
    include: {
      service: {
        include: {
          documents: true,
        },
      },
    },
  });

  if (!application) {
    redirect(`/dashboard/admin/applications?error=Application+not+found`);
  }

  if ((toStatus === 'NEED_CORRECTION' || toStatus === 'REJECTED') && !remarks) {
    redirect(`/dashboard/admin/applications/${applicationNo}?error=Remarks+are+required+for+this+status+change`);
  }

  let finalStatus = toStatus;
  if (!finalStatus) {
    finalStatus = application.currentStatus;
  }

  // Handle document upload if COMPLETED or DELIVERED_PENDING_REVIEW
  const uploadedDocumentsPayload: {
    applicationId: string;
    serviceDocumentRuleId: string | null;
    fileName: string;
    fileUrl: string;
    mimeType: string;
    fileSize: number;
    category: DocumentCategory;
    uploadedById: string;
    isFinalOutput: boolean;
  }[] = [];
  const finalOutputRules = application.service.documents.filter((d) => d.category === 'FINAL_OUTPUT');

  const { isUploadedFile, persistUploadFile } = await import('@/lib/document-upload');

  for (const rule of finalOutputRules) {
    const values = formData.getAll(`final_document_${rule.id}`);
    const files = values.filter(isUploadedFile);

    for (const file of files) {
      const persisted = await persistUploadFile(application.applicationNo, file);
      uploadedDocumentsPayload.push({
        applicationId: application.id,
        serviceDocumentRuleId: rule.id,
        ...persisted,
        category: 'FINAL_OUTPUT',
        uploadedById: user.id,
        isFinalOutput: true,
      });
    }
  }

  await prisma.$transaction(async (tx) => {
    // If we transition to COMPLETED:
    if (finalStatus === 'COMPLETED' && application.currentStatus !== 'COMPLETED') {
      // Find the active assignment (if any) or fallback to latest assignment
      const activeAssignment = await tx.assignment.findFirst({
        where: { applicationId: application.id, isActive: true },
      });
      const processorId = activeAssignment?.processorId || null;

      // Update settlement status to EARNED if it was PENDING
      await tx.applicationSettlement.updateMany({
        where: { applicationId: application.id, status: 'PENDING' },
        data: {
          status: 'EARNED',
          processorId,
        },
      });
    }

    // Prepare update data
    const updateData: Prisma.ApplicationUpdateInput = {
      currentStatus: finalStatus,
      updatedAt: new Date(),
    };

    if (officialApplicationId) {
      updateData.officialApplicationId = officialApplicationId;
    }

    if (finalStatus === 'NEED_CORRECTION') {
      updateData.correctionRemark = remarks;
      updateData.correctionRequestedAt = new Date();
      updateData.correctionRespondedAt = null;
    } else if (finalStatus === 'COMPLETED') {
      updateData.completedAt = new Date();
      updateData.remarks = remarks || 'Completed by Admin';
    } else if (finalStatus === 'REJECTED') {
      updateData.remarks = remarks;
    }

    const persistedRemarks =
      finalStatus === 'COMPLETED'
        ? remarks || 'Completed by Admin'
        : finalStatus === 'REJECTED'
          ? remarks || null
          : finalStatus === 'NEED_CORRECTION'
            ? remarks || null
            : null;

    await persistApplicationWithStatusLog(tx, {
      applicationId: application.id,
      fromStatus: application.currentStatus,
      toStatus: finalStatus,
      changedById: user.id,
      note: remarks || `Status updated by admin to ${finalStatus.replace(/_/g, ' ')}`,
      createData: {
        applicationNo: application.applicationNo,
        serviceId: application.serviceId,
        applicantId: application.applicantId,
        officialApplicationId: officialApplicationId || null,
        completedAt: finalStatus === 'COMPLETED' ? new Date() : null,
        correctionRemark: finalStatus === 'NEED_CORRECTION' ? remarks : null,
        correctionRequestedAt: finalStatus === 'NEED_CORRECTION' ? new Date() : null,
        correctionRespondedAt: finalStatus === 'NEED_CORRECTION' ? null : null,
        remarks: persistedRemarks,
      },
      updateData,
    });

    if (uploadedDocumentsPayload.length > 0) {
      await tx.document.createMany({
        data: uploadedDocumentsPayload,
      });
    }

  });

  revalidatePath('/dashboard/admin/applications');
  revalidatePath(`/dashboard/admin/applications/${applicationNo}`);
  revalidatePath('/dashboard/agent/applications');
  revalidatePath(`/dashboard/agent/applications/${applicationNo}`);
  revalidatePath('/dashboard/processor/assigned');

  redirect(`/dashboard/admin/applications/${applicationNo}?success=Application+updated+successfully`);
}

export async function updatePortalThemeAction(formData: FormData) {
  const user = await getCurrentUser();
  if (!user) {
    redirect('/login');
  }

  const headerSidebarBg = normalizeText(formData.get('headerSidebarBg')) || '#ffffff';
  const textColor = normalizeText(formData.get('textColor')) || 'black';
  const bodyBg = normalizeText(formData.get('bodyBg')) || '#f8fafc';
  const sidebarBtnStyle = normalizeText(formData.get('sidebarBtnStyle')) || 'classic';
  const sidebarBtnBg = normalizeText(formData.get('sidebarBtnBg')) || 'blue';
  const sidebarActiveBtnOpacity = normalizeText(formData.get('sidebarActiveBtnOpacity')) || '0.15';
  const sidebarInactiveBtnBg = normalizeText(formData.get('sidebarInactiveBtnBg')) || 'transparent';
  const sidebarTextColor = normalizeText(formData.get('sidebarTextColor')) || 'auto';
  const headerTextColor = normalizeText(formData.get('headerTextColor')) || 'auto';
  const redirectTo = normalizeText(formData.get('redirectTo')) || '/dashboard/admin/settings';

  const userThemeId = `user-${user.id}`;

  await prisma.$transaction(async (tx) => {
    // Upsert a theme record specifically for this user
    await tx.systemTheme.upsert({
      where: { id: userThemeId },
      create: {
        id: userThemeId,
        name: `${user.name}'s Custom Theme`,
        headerSidebarBg,
        textColor,
        bodyBg,
        sidebarBtnStyle,
        sidebarBtnBg,
        sidebarActiveBtnOpacity,
        sidebarInactiveBtnBg,
        sidebarTextColor,
        headerTextColor,
        isPreset: false,
        isDefault: false,
      },
      update: {
        headerSidebarBg,
        textColor,
        bodyBg,
        sidebarBtnStyle,
        sidebarBtnBg,
        sidebarActiveBtnOpacity,
        sidebarInactiveBtnBg,
        sidebarTextColor,
        headerTextColor,
      },
    });

    // Update the user's selectedThemeId to point to their custom theme
    await tx.user.update({
      where: { id: user.id },
      data: {
        selectedThemeId: userThemeId,
      },
    });
  });

  revalidatePath('/', 'layout');
  redirect(withStatusMessage(redirectTo, 'success', 'Portal theme applied to your account successfully'));
}

export async function savePortalPresetThemeAction(formData: FormData) {
  const { saveCustomPresetTheme } = await import('@/lib/theme');
  const user = await getCurrentUser();
  if (!user || user.role !== 'ADMIN') {
    redirect('/login');
  }

  const name = normalizeText(formData.get('name')) || 'Custom Preset Theme';
  const headerSidebarBg = normalizeText(formData.get('headerSidebarBg')) || '#ffffff';
  const textColor = normalizeText(formData.get('textColor')) || 'black';
  const bodyBg = normalizeText(formData.get('bodyBg')) || '#f8fafc';
  const sidebarBtnStyle = normalizeText(formData.get('sidebarBtnStyle')) || 'classic';
  const sidebarBtnBg = normalizeText(formData.get('sidebarBtnBg')) || 'blue';
  const sidebarActiveBtnOpacity = normalizeText(formData.get('sidebarActiveBtnOpacity')) || '0.15';
  const sidebarInactiveBtnBg = normalizeText(formData.get('sidebarInactiveBtnBg')) || 'transparent';
  const sidebarTextColor = normalizeText(formData.get('sidebarTextColor')) || 'auto';
  const headerTextColor = normalizeText(formData.get('headerTextColor')) || 'auto';
  const redirectTo = normalizeText(formData.get('redirectTo')) || '/dashboard/admin/settings';

  await saveCustomPresetTheme(
    name,
    {
      headerSidebarBg,
      textColor,
      bodyBg,
      sidebarBtnStyle,
      sidebarBtnBg,
      sidebarActiveBtnOpacity,
      sidebarInactiveBtnBg,
      sidebarTextColor,
      headerTextColor,
    },
    user.id,
  );

  revalidatePath('/', 'layout');
  redirect(withStatusMessage(redirectTo, 'success', `Theme preset "${name}" saved and uploaded successfully`));
}

export async function setPortalDefaultThemeAction(formData: FormData) {
  const { setSystemDefaultTheme } = await import('@/lib/theme');
  const user = await getCurrentUser();
  if (!user || user.role !== 'ADMIN') {
    redirect('/login');
  }

  const themeId = normalizeText(formData.get('themeId'));
  const redirectTo = normalizeText(formData.get('redirectTo')) || '/dashboard/admin/settings';

  if (!themeId) {
    redirect(withStatusMessage(redirectTo, 'error', 'No theme selected to make default'));
  }

  await setSystemDefaultTheme(themeId);

  revalidatePath('/', 'layout');
  redirect(withStatusMessage(redirectTo, 'success', 'System default portal theme updated successfully'));
}

export async function deletePortalPresetThemeAction(formData: FormData) {
  const { deletePresetTheme } = await import('@/lib/theme');
  const user = await getCurrentUser();
  if (!user || user.role !== 'ADMIN') {
    redirect('/login');
  }

  const themeId = normalizeText(formData.get('themeId'));
  const redirectTo = normalizeText(formData.get('redirectTo')) || '/dashboard/admin/settings';

  if (!themeId) {
    redirect(withStatusMessage(redirectTo, 'error', 'No theme selected to delete'));
  }

  try {
    await deletePresetTheme(themeId);
    revalidatePath('/', 'layout');
    redirect(withStatusMessage(redirectTo, 'success', 'Theme preset deleted successfully'));
  } catch (err) {
    const msg = err instanceof Error ? err.message : 'Failed to delete theme preset';
    redirect(withStatusMessage(redirectTo, 'error', msg));
  }
}

// ─── Onboarding Verification Actions ────────────────────────────────────────

export async function approveOnboarding(userId: string): Promise<{ error?: string }> {
  const admin = await getCurrentUser();
  if (!admin || admin.role !== 'ADMIN') {
    return { error: 'Unauthorized' };
  }

  try {
    const agent = await prisma.user.findUnique({
      where: { id: userId },
      select: { id: true, name: true, onboardingStatus: true },
    });

    if (!agent) {
      return { error: 'User not found.' };
    }

    if (agent.onboardingStatus !== 'PENDING_REVIEW') {
      return { error: 'This request is no longer pending review.' };
    }

    await prisma.user.update({
      where: { id: userId },
      data: {
        onboardingStatus: 'APPROVED',
        onboarded: true,
        onboardingRejectionNote: null,
      },
    });

    // Notify the agent
    await prisma.notification.create({
      data: {
        userId,
        title: 'Onboarding Approved! ✓',
        message: 'Your account has been verified and approved by the administrator. Please log out and log back in to access your full dashboard.',
        type: 'ONBOARDING_APPROVED',
        href: '/dashboard',
      },
    });

    revalidatePath('/dashboard/admin/verifications');
    return {};
  } catch (err) {
    return { error: err instanceof Error ? err.message : 'Failed to approve onboarding.' };
  }
}

export async function rejectOnboarding(userId: string, rejectionNote: string): Promise<{ error?: string }> {
  const admin = await getCurrentUser();
  if (!admin || admin.role !== 'ADMIN') {
    return { error: 'Unauthorized' };
  }

  if (!rejectionNote.trim()) {
    return { error: 'Rejection reason is required.' };
  }

  try {
    const agent = await prisma.user.findUnique({
      where: { id: userId },
      select: { id: true, name: true, onboardingStatus: true },
    });

    if (!agent) {
      return { error: 'User not found.' };
    }

    if (agent.onboardingStatus !== 'PENDING_REVIEW') {
      return { error: 'This request is no longer pending review.' };
    }

    await prisma.user.update({
      where: { id: userId },
      data: {
        onboardingStatus: 'REJECTED',
        onboarded: false,
        onboardingRejectionNote: rejectionNote.trim(),
      },
    });

    // Notify the agent
    await prisma.notification.create({
      data: {
        userId,
        title: 'Onboarding Requires Correction',
        message: `Your verification request was not approved. Reason: ${rejectionNote.trim()}. Please log in and re-submit your onboarding form with corrections.`,
        type: 'ONBOARDING_REJECTED',
        href: '/dashboard/onboarding',
      },
    });

    revalidatePath('/dashboard/admin/verifications');
    return {};
  } catch (err) {
    return { error: err instanceof Error ? err.message : 'Failed to reject onboarding.' };
  }
}
