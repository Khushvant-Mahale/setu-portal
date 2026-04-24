'use server';

import { DocumentCategory, FieldType, Role, type Prisma } from '@prisma/client';
import bcrypt from 'bcryptjs';
import { revalidatePath } from 'next/cache';
import { redirect } from 'next/navigation';
import { getCurrentUser } from '@/lib/auth';
import { prisma } from '@/lib/prisma';
import {
  INCOME_CERTIFICATE_DOCUMENTS,
  INCOME_CERTIFICATE_FIELDS,
  INCOME_CERTIFICATE_SERVICE,
} from '@/lib/services/income-certificate-definition';

type ParsedServiceField = {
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

export async function createAdminService(formData: FormData) {
  const user = await getCurrentUser();

  if (!user || user.role !== 'ADMIN') {
    redirect('/login');
  }

  const code = normalizeCode(String(formData.get('code') ?? ''));
  const name = String(formData.get('name') ?? '').trim();
  const description = String(formData.get('description') ?? '').trim() || null;
  const turnaroundDays = parseNumber(formData.get('turnaroundDays'));
  const fieldsJsonRaw = String(formData.get('fieldsJson') ?? '').trim();
  const documentsJsonRaw = String(formData.get('documentsJson') ?? '').trim();

  if (!code || !name) {
    redirect('/dashboard/admin?status=error&message=Code+and+name+are+required');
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
    redirect(`/dashboard/admin?status=error&message=${encodeURIComponent(message)}`);
  }

  revalidatePath('/dashboard/admin');
  revalidatePath('/dashboard/agent/new');
  redirect('/dashboard/admin?status=success&message=Service+created+successfully');
}

export async function installIncomeCertificateService() {
  const user = await getCurrentUser();

  if (!user || user.role !== 'ADMIN') {
    redirect('/login');
  }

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
        '/dashboard/admin?status=error&message=Income+Certificate+service+already+has+applications.+Create+a+new+service+version+instead+of+reinstalling+it',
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
    redirect(`/dashboard/admin?status=error&message=${encodeURIComponent(message)}`);
  }

  revalidatePath('/dashboard/admin');
  revalidatePath('/dashboard/agent/new');
  redirect('/dashboard/admin?status=success&message=Income+Certificate+service+installed');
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

  if (password.length < 8) {
    redirect('/dashboard/admin/users?status=error&message=Password+must+be+at+least+8+characters');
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

  revalidatePath('/dashboard/admin/users');
  revalidatePath('/dashboard/admin');
  redirect(`/dashboard/admin/users?status=success&message=${encodeURIComponent(`${roleValue.replace(/_/g, ' ')} account created successfully`)}`);
}
