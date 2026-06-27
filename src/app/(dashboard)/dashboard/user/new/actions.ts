'use server';

import { ApplicationStatus, FieldType } from '@prisma/client';
import { randomUUID } from 'node:crypto';
import { revalidatePath } from 'next/cache';
import { redirect } from 'next/navigation';
import { getCurrentUser } from '@/lib/auth';
import { isUploadedFile, persistUploadFile, validateDocumentFiles } from '@/lib/document-upload';
import { calculateAgeFromDate, calculateMappedValue, parseFieldValidation, toNumericValue } from '@/lib/dynamic-service';
import { createApplicationNotification, createNotification, getProcessorUnassignedHref } from '@/lib/notifications';
import { prisma } from '@/lib/prisma';

function normalizeActionErrorMessage(message: string) {
  try {
    return decodeURIComponent(message.replace(/\+/g, ' '));
  } catch {
    return message.replace(/\+/g, ' ');
  }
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

async function generateApplicationNo() {
  const suffix = randomUUID().slice(0, 8).toUpperCase();
  return `SETU-${Date.now()}-${suffix}`;
}

export async function createUserApplication(formData: FormData) {
  const user = await getCurrentUser();

  if (!user || user.role !== 'USER') {
    redirect('/login');
  }

  const serviceId = String(formData.get('serviceId') ?? '');
  const applicationNo = String(formData.get('applicationNo') ?? '').trim();
  const processingDistrict = String(formData.get('processingDistrict') ?? formData.get('district') ?? '').trim();
  const submitMode = String(formData.get('submitMode') ?? 'DRAFT');

  if (!serviceId) {
    redirect('/dashboard/user/new?error=Selected+service+is+required');
  }

  const buildErrorRedirect = (message: string): never => {
    const params = new URLSearchParams();
    params.set('error', normalizeActionErrorMessage(message));
    params.set('serviceId', serviceId);
    if (applicationNo) {
      params.set('applicationNo', applicationNo);
    }

    redirect(`/dashboard/user/new?${params.toString()}`);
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
    redirect('/dashboard/user/new?error=Selected+service+not+found');
  }

  let targetApplication = null as (Awaited<ReturnType<typeof prisma.application.findFirst>> & { assignments: { id: string }[] }) | null;

  if (applicationNo) {
    targetApplication = await prisma.application.findFirst({
      where: {
        applicationNo,
        applicantId: user.id,
      },
      include: {
        assignments: {
          where: {
            isActive: true,
          },
          select: {
            id: true,
          },
          take: 1,
        },
      },
    });

    if (!targetApplication) {
      redirect('/dashboard/user/new?error=Application+not+found+for+edit');
    }

    const isSubmittedBeforeAssignment = targetApplication.currentStatus === 'SUBMITTED' && targetApplication.assignments.length === 0;

    if (targetApplication.currentStatus !== 'DRAFT' && targetApplication.currentStatus !== 'NEED_CORRECTION' && !isSubmittedBeforeAssignment) {
      redirect('/dashboard/user/new?error=Only+draft,+unassigned+submitted,+or+correction+applications+can+be+edited');
    }

    if (targetApplication.serviceId !== service.id) {
      redirect('/dashboard/user/new?error=Service+cannot+be+changed+for+an+existing+draft');
    }
  }

  const isCorrectionResubmission = Boolean(targetApplication?.currentStatus === 'NEED_CORRECTION' && submitMode === 'SUBMIT');
  const isSubmittedEdit = targetApplication?.currentStatus === 'SUBMITTED';
  const toStatus: ApplicationStatus = isSubmittedEdit ? 'SUBMITTED' : isCorrectionResubmission ? 'CORRECTED' : submitMode === 'SUBMIT' ? 'SUBMITTED' : targetApplication?.currentStatus === 'NEED_CORRECTION' ? 'NEED_CORRECTION' : 'DRAFT';
  const isSubmitAttempt = submitMode === 'SUBMIT' || isSubmittedEdit;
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
        if (isSubmitAttempt && field.isRequired) {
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

  if (isSubmitAttempt && missingRequiredFieldLabels.length > 0) {
    buildErrorRedirect(`Missing+required+fields:+${encodeURIComponent(missingRequiredFieldLabels.join(', '))}`);
  }

  for (const documentRule of service.documents) {
    const values = formData.getAll(`document_${documentRule.id}`);
    const files = values.filter(isUploadedFile);

    if (isSubmitAttempt && documentRule.isRequired && files.length === 0) {
      const hasExisting = targetApplication
        ? await prisma.document.count({
            where: {
              applicationId: targetApplication.id,
              serviceDocumentRuleId: documentRule.id,
            },
          })
        : 0;

      if (hasExisting === 0) {
        buildErrorRedirect(`Missing+required+document:+${encodeURIComponent(documentRule.name)}`);
      }
    }

    validateDocumentFiles(documentRule, files, buildErrorRedirect);
  }

  const effectiveDistrict = processingDistrict || user.district || null;
  const persistedApplication = targetApplication
    ? await prisma.application.update({
        where: {
          id: targetApplication.id,
        },
        data: {
          district: effectiveDistrict,
          currentStatus: toStatus,
          remarks:
            toStatus === 'CORRECTED'
              ? `Correction resubmitted by citizen ${user.name}`
              : toStatus === 'SUBMITTED'
                ? isSubmittedEdit
                  ? `Submitted application updated by citizen ${user.name}`
                  : `Submitted by citizen ${user.name}`
                : `Draft updated by citizen ${user.name}`,
          correctionRespondedAt: toStatus === 'CORRECTED' ? new Date() : targetApplication.correctionRespondedAt,
        },
      })
    : await prisma.application.create({
        data: {
          applicationNo: effectiveApplicationNo,
          serviceId: service.id,
          applicantId: user.id,
          district: effectiveDistrict,
          currentStatus: toStatus,
          remarks: `Created by citizen ${user.name}`,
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
    const files = values.filter(isUploadedFile);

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
              ? 'Correction updated and resubmitted by citizen on the same application.'
              : targetApplication.currentStatus === 'SUBMITTED'
                ? 'Submitted application edited by citizen before processor assignment.'
              : 'Draft updated and submitted by citizen.'
            : 'Submitted by citizen.'
          : targetApplication
            ? targetApplication.currentStatus === 'NEED_CORRECTION'
              ? 'Correction details updated by citizen.'
              : 'Draft updated by citizen.'
            : 'Saved as draft by citizen.',
    },
  });

  if (toStatus === 'SUBMITTED' && targetApplication?.currentStatus !== 'SUBMITTED') {
    const targetDistrict = persistedApplication.district;
    const processors = await prisma.user.findMany({
      where: {
        role: 'PROCESSOR',
        isActive: true,
        ...(targetDistrict
          ? {
              district: {
                equals: targetDistrict,
                mode: 'insensitive',
              },
            }
          : {}),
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
        message: `${effectiveApplicationNo} was corrected and resubmitted by the applicant.`,
        type: 'application_corrected',
        applicationId: persistedApplication.id,
        applicationNo: effectiveApplicationNo,
      });
    }
  }

  revalidatePath('/dashboard/user');
  revalidatePath('/dashboard/user/applications');
  revalidatePath(`/dashboard/user/applications/${effectiveApplicationNo}`);
  revalidatePath('/dashboard/user/new');
  revalidatePath('/dashboard/processor/unassigned');
  revalidatePath('/dashboard/processor/assigned');
  revalidatePath(`/dashboard/processor/assigned/${effectiveApplicationNo}`);

  redirect(`/dashboard/user/applications/${effectiveApplicationNo}`);
}
