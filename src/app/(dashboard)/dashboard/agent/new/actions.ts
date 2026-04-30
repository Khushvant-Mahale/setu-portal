'use server';

import { ApplicationStatus, FieldType, Role } from '@prisma/client';
import { randomUUID } from 'node:crypto';
import { revalidatePath } from 'next/cache';
import { redirect } from 'next/navigation';
import { getCurrentUser, hashPassword } from '@/lib/auth';
import { persistUploadFile, validateDocumentFiles } from '@/lib/document-upload';
import { calculateAgeFromDate, calculateMappedValue, parseFieldValidation, toNumericValue } from '@/lib/dynamic-service';
import { createApplicationNotification, createNotification, getProcessorUnassignedHref } from '@/lib/notifications';
import { prisma } from '@/lib/prisma';

function normalizePhone(value: string) {
  const digits = value.replace(/\D/g, '');
  if (digits.length !== 10) {
    return null;
  }

  return digits;
}

function parseFieldValue(type: FieldType, rawValue: string) {
  switch (type) {
    case 'NUMBER': {
      const parsed = Number(rawValue);
      if (Number.isNaN(parsed)) {
        return null;
      }

      return { valueNumber: parsed };
    }
    case 'CHECKBOX':
      return { valueBoolean: rawValue === 'true' || rawValue === 'on' || rawValue === '1' };
    default:
      return { valueText: rawValue };
  }
}

async function getOrCreateCustomer(name: string, phone: string) {
  const existing = await prisma.user.findFirst({
    where: {
      phone,
    },
  });

  if (existing) {
    return existing;
  }

  const email = `cust${phone}@setu.local`;
  const passwordHash = await hashPassword(`setu-${randomUUID()}`);

  return prisma.user.create({
    data: {
      name,
      phone,
      email,
      passwordHash,
      role: Role.USER,
    },
  });
}

async function generateApplicationNo() {
  const suffix = randomUUID().slice(0, 8).toUpperCase();
  return `SETU-${Date.now()}-${suffix}`;
}

export async function createCyberAgentApplication(formData: FormData) {
  const user = await getCurrentUser();

  if (!user || user.role !== 'CYBER_AGENT') {
    redirect('/login');
  }

  const serviceId = String(formData.get('serviceId') ?? '');
  const applicationNo = String(formData.get('applicationNo') ?? '').trim();
  const customerName = String(formData.get('customerName') ?? '').trim();
  const customerPhoneRaw = String(formData.get('customerPhone') ?? '');
  const submitMode = String(formData.get('submitMode') ?? 'DRAFT');

  const customerPhone = normalizePhone(customerPhoneRaw);

  if (!serviceId || !customerName || !customerPhone) {
    redirect('/dashboard/agent/new?error=Missing+required+fields');
  }

  const buildErrorRedirect = (message: string): never => {
    const params = new URLSearchParams();
    params.set('error', message);
    params.set('serviceId', serviceId);
    if (applicationNo) {
      params.set('applicationNo', applicationNo);
    }

    redirect(`/dashboard/agent/new?${params.toString()}`);
  };

  const service = await prisma.service.findFirst({
    where: {
      id: serviceId,
      isActive: true,
    },
    include: {
      fields: {
        where: {
          isActive: true,
        },
      },
      documents: {
        orderBy: {
          sortOrder: 'asc',
        },
      },
    },
  });

  if (!service) {
    redirect('/dashboard/agent/new?error=Selected+service+not+found');
  }

  let targetApplication = null as Awaited<ReturnType<typeof prisma.application.findFirst>>;

  if (applicationNo) {
    targetApplication = await prisma.application.findFirst({
      where: {
        applicationNo,
        submittedById: user.id,
      },
    });

    if (!targetApplication) {
      redirect('/dashboard/agent/new?error=Application+not+found+for+edit');
    }

    if (targetApplication.currentStatus !== 'DRAFT' && targetApplication.currentStatus !== 'NEED_CORRECTION') {
      redirect('/dashboard/agent/new?error=Only+draft+or+correction+applications+can+be+edited');
    }

    if (targetApplication.serviceId !== service.id) {
      redirect('/dashboard/agent/new?error=Service+cannot+be+changed+for+an+existing+draft');
    }
  }

  const isCorrectionResubmission = Boolean(targetApplication?.currentStatus === 'NEED_CORRECTION' && submitMode === 'SUBMIT');
  const toStatus: ApplicationStatus = isCorrectionResubmission ? 'CORRECTED' : submitMode === 'SUBMIT' ? 'SUBMITTED' : targetApplication?.currentStatus === 'NEED_CORRECTION' ? 'NEED_CORRECTION' : 'DRAFT';

  const customer = await getOrCreateCustomer(customerName, customerPhone);

  if (customer.name !== customerName || customer.phone !== customerPhone) {
    await prisma.user.update({
      where: {
        id: customer.id,
      },
      data: {
        name: customerName,
        phone: customerPhone,
      },
    });
  }

  const effectiveApplicationNo = targetApplication?.applicationNo ?? (await generateApplicationNo());

  const fieldByKey = new Map(service.fields.map((field) => [field.key, field]));
  const valueByKey = new Map<string, string>();
  const missingRequiredFieldLabels: string[] = [];

  service.fields.forEach((field) => {
    const raw = formData.get(`field_${field.id}`);
    const value = typeof raw === 'string' ? raw.trim() : '';
    valueByKey.set(field.key, value);
  });

  service.fields.forEach((field) => {
    const validation = parseFieldValidation(field.validation);

    if (validation.autoCalculatedFrom) {
      const sourceValue = valueByKey.get(validation.autoCalculatedFrom) ?? '';
      valueByKey.set(field.key, calculateAgeFromDate(sourceValue));
      return;
    }

    if (validation.compute?.type === 'sum') {
      const sourceKeys = validation.compute.sourceKeys ?? [];
      const sum = sourceKeys.reduce((total, key) => total + toNumericValue(valueByKey.get(key) ?? ''), 0);
      valueByKey.set(field.key, String(sum));
      return;
    }

    if (validation.compute?.type === 'map') {
      const sourceValue = validation.compute.sourceKey ? valueByKey.get(validation.compute.sourceKey) ?? '' : '';
      valueByKey.set(field.key, calculateMappedValue(sourceValue, validation.compute.values, validation.compute.defaultValue));
      return;
    }

    if (validation.readOnly) {
      valueByKey.set(field.key, valueByKey.get(field.key) ?? '');
    }
  });

  const parsedFieldValuesPayload = service.fields
    .map((field) => {
      const validation = parseFieldValidation(field.validation);
      const value = valueByKey.get(field.key) ?? '';
      const dependencyKey = validation.dependency?.fieldKey;

      if (field.fieldType === 'CHECKBOX') {
        const raw = formData.get(`field_${field.id}`);
        return {
          serviceFieldId: field.id,
          valueBoolean: raw === 'true' || raw === 'on' || raw === '1',
        };
      }

      if (dependencyKey) {
        const parentValue = valueByKey.get(dependencyKey) ?? '';
        if (!parentValue) {
          return null;
        }
      }

      if (!value) {
        if (toStatus === 'SUBMITTED' && field.isRequired) {
          missingRequiredFieldLabels.push(field.label);
        }
        return null;
      }

      if (typeof validation.exactDigits === 'number') {
        const digits = value.replace(/\D/g, '');
        if (digits.length !== validation.exactDigits) {
          buildErrorRedirect(`Invalid+value+for+field:+${encodeURIComponent(field.label)}`);
        }

        return {
          serviceFieldId: field.id,
          valueText: digits,
        };
      }

      if (field.fieldType === 'DATE') {
        const date = new Date(value);
        if (Number.isNaN(date.getTime())) {
          buildErrorRedirect(`Invalid+date+for+field:+${encodeURIComponent(field.label)}`);
        }
      }

      if (field.fieldType === 'NUMBER') {
        const numberValue = Number(value);
        if (Number.isNaN(numberValue)) {
          buildErrorRedirect(`Invalid+number+for+field:+${encodeURIComponent(field.label)}`);
        }
      }

      if ((validation.email || field.fieldType === 'EMAIL') && value && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value)) {
        buildErrorRedirect(`Invalid+email+for+field:+${encodeURIComponent(field.label)}`);
      }

      if (dependencyKey && fieldByKey.has(dependencyKey)) {
        const dependentField = fieldByKey.get(dependencyKey);
        if (!dependentField) {
          buildErrorRedirect(`Dependency+field+missing+for:+${encodeURIComponent(field.label)}`);
        }
      }

      const parsed = parseFieldValue(field.fieldType, value);
      if (!parsed) {
        buildErrorRedirect(`Invalid+value+for+field:+${encodeURIComponent(field.label)}`);
      }

      return {
        serviceFieldId: field.id,
        ...parsed,
      };
    })
    .filter((entry): entry is NonNullable<typeof entry> => Boolean(entry));

  if (toStatus === 'SUBMITTED' && missingRequiredFieldLabels.length > 0) {
    buildErrorRedirect(`Missing+required+fields:+${encodeURIComponent(missingRequiredFieldLabels.join(', '))}`);
  }

  const persistedApplication = targetApplication
    ? await prisma.application.update({
        where: {
          id: targetApplication.id,
        },
        data: {
          applicantId: customer.id,
          currentStatus: toStatus,
          remarks:
            toStatus === 'CORRECTED'
              ? `Correction resubmitted by Cyber Agent ${user.name}`
              : toStatus === 'SUBMITTED'
                ? `Submitted by Cyber Agent ${user.name}`
                : `Draft updated by Cyber Agent ${user.name}`,
          correctionRespondedAt: toStatus === 'CORRECTED' ? new Date() : targetApplication.correctionRespondedAt,
        },
      })
    : await prisma.application.create({
        data: {
          applicationNo: effectiveApplicationNo,
          serviceId: service.id,
          applicantId: customer.id,
          submittedById: user.id,
          currentStatus: toStatus,
          remarks: `Created by Cyber Agent ${user.name}`,
          correctionRespondedAt: toStatus === 'CORRECTED' ? new Date() : null,
        },
      });

  const fieldValuesPayload = parsedFieldValuesPayload.map((entry) => ({
    applicationId: persistedApplication.id,
    ...entry,
  }));

  await prisma.applicationFieldValue.deleteMany({
    where: {
      applicationId: persistedApplication.id,
    },
  });

  if (fieldValuesPayload.length > 0) {
    await prisma.applicationFieldValue.createMany({
      data: fieldValuesPayload,
    });
  }

  const uploadedDocumentsPayload: {
    applicationId: string;
    serviceDocumentRuleId: string;
    fileName: string;
    fileUrl: string;
    mimeType: string;
    fileSize: number;
    category: (typeof service.documents)[number]['category'];
    uploadedById: string;
    isFinalOutput: boolean;
  }[] = [];

  for (const documentRule of service.documents) {
    const values = formData.getAll(`document_${documentRule.id}`);
    const files = values.filter((value): value is File => value instanceof File && value.size > 0);

    if (toStatus === 'SUBMITTED' && documentRule.isRequired && files.length === 0) {
      const hasExisting = await prisma.document.count({
        where: {
          applicationId: persistedApplication.id,
          serviceDocumentRuleId: documentRule.id,
        },
      });

      if (hasExisting === 0) {
        buildErrorRedirect(`Missing+required+document:+${encodeURIComponent(documentRule.name)}`);
      }
    }

    validateDocumentFiles(documentRule, files, buildErrorRedirect);

    for (const file of files) {
      const persistedFile = await persistUploadFile(effectiveApplicationNo, file);

      uploadedDocumentsPayload.push({
        applicationId: persistedApplication.id,
        serviceDocumentRuleId: documentRule.id,
        ...persistedFile,
        category: documentRule.category,
        uploadedById: user.id,
        isFinalOutput: false,
      });
    }
  }

  if (uploadedDocumentsPayload.length > 0) {
    await prisma.document.createMany({
      data: uploadedDocumentsPayload,
    });
  }

  await prisma.applicationStatusLog.create({
    data: {
      applicationId: persistedApplication.id,
      fromStatus: targetApplication?.currentStatus ?? null,
      toStatus,
      changedById: user.id,
      note:
        submitMode === 'SUBMIT'
          ? targetApplication
            ? targetApplication.currentStatus === 'NEED_CORRECTION'
              ? 'Correction updated and resubmitted by cyber agent on the same application.'
              : 'Draft updated and submitted by cyber agent.'
            : 'Submitted by cyber agent.'
          : targetApplication
            ? targetApplication.currentStatus === 'NEED_CORRECTION'
              ? 'Correction details updated by cyber agent.'
              : 'Draft updated by cyber agent.'
            : 'Saved as draft by cyber agent.',
    },
  });

  if (toStatus === 'SUBMITTED') {
    const processors = await prisma.user.findMany({
      where: {
        role: 'PROCESSOR',
        isActive: true,
      },
      select: {
        id: true,
      },
    });

    await Promise.all(
      processors.map((processor) =>
        createNotification({
          userId: processor.id,
          title: 'New submitted application',
          message: `${effectiveApplicationNo} is available in the Unassigned Pool.`,
          type: 'application_submitted',
          applicationId: persistedApplication.id,
          applicationNo: effectiveApplicationNo,
          href: getProcessorUnassignedHref(),
        }),
      ),
    );
  }

  if (toStatus === 'CORRECTED') {
    const assignment = await prisma.assignment.findFirst({
      where: {
        applicationId: persistedApplication.id,
      },
      orderBy: {
        assignedAt: 'desc',
      },
      select: {
        processorId: true,
      },
    });

    if (assignment) {
      await createApplicationNotification({
        userId: assignment.processorId,
        role: 'PROCESSOR',
        title: 'Correction resubmitted',
        message: `${effectiveApplicationNo} was corrected and resubmitted by the cyber agent.`,
        type: 'application_corrected',
        applicationId: persistedApplication.id,
        applicationNo: effectiveApplicationNo,
      });
    }
  }

  revalidatePath('/dashboard/agent');
  revalidatePath('/dashboard/agent/applications');
  revalidatePath(`/dashboard/agent/applications/${effectiveApplicationNo}`);
  revalidatePath('/dashboard/processor/unassigned');
  revalidatePath('/dashboard/processor/assigned');
  revalidatePath(`/dashboard/processor/assigned/${effectiveApplicationNo}`);

  redirect(`/dashboard/agent/applications/${effectiveApplicationNo}`);
}
