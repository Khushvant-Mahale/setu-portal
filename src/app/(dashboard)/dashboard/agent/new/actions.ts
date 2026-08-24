'use server';

import { ApplicationRoutingMode, ApplicationStatus, FieldType, Prisma, Role } from '@prisma/client';
import { randomUUID } from 'node:crypto';
import { revalidatePath } from 'next/cache';
import { redirect } from 'next/navigation';
import { getCurrentUser, hashPassword } from '@/lib/auth';
import { isUploadedFile, persistUploadFile, validateDocumentFiles } from '@/lib/document-upload';
import { calculateAgeFromDate, calculateMappedValue, parseFieldValidation, toNumericValue } from '@/lib/dynamic-service';
import { decimalToNumber, getApplicationPaymentState, parsePaymentMode, parsePaymentStatus } from '@/lib/cyber-agent';
import { createApplicationNotification, createNotification, getProcessorUnassignedHref } from '@/lib/notifications';
import { prisma } from '@/lib/prisma';
import { persistApplicationWithStatusLog } from '@/lib/services/application-workflow';
import { assertWalletCanPay, calculateServiceFeeSplit, debitWalletForApplication, getDistrictAwareServiceFee } from '@/lib/agent-wallet';

function normalizePhone(value: string) {
  const digits = value.replace(/\D/g, '');
  if (digits.length !== 10) {
    return null;
  }

  return digits;
}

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

async function getOrCreateCustomer(name: string, phone: string) {
  const existing = await prisma.user.findFirst({
    where: {
      phone,
      name: {
        equals: name,
        mode: 'insensitive',
      },
    },
  });

  if (existing) {
    return existing;
  }

  const email = `cust${phone}-${randomUUID().slice(0, 8)}@setu.local`;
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
  const customerProfileId = String(formData.get('customerProfileId') ?? '').trim();
  const processingDistrict = String(formData.get('processingDistrict') ?? formData.get('district') ?? '').trim();
  const processingTaluka = String(formData.get('processingTaluka') ?? '').trim() || null;
  const processingVillage = String(formData.get('processingVillage') ?? '').trim() || null;
  const processingScope = String(formData.get('processingScope') ?? '').trim() || null;
  const customerName = String(formData.get('customerName') ?? '').trim();
  const customerPhoneRaw = String(formData.get('customerPhone') ?? '');
  const submitMode = String(formData.get('submitMode') ?? 'DRAFT');
  const routingModeRaw = String(formData.get('routingMode') ?? 'POOL').toUpperCase();
  const routingMode: ApplicationRoutingMode =
    routingModeRaw === 'DIRECT' ? 'DIRECT' : routingModeRaw === 'INVITE' ? 'INVITE' : 'POOL';
  const targetProcessorId = String(formData.get('targetProcessorId') ?? '').trim() || null;
  const serviceType = String(formData.get('serviceType') ?? 'REGULAR').trim().toUpperCase() === 'FAST' ? 'FAST' : 'REGULAR';
  const paymentStatus = parsePaymentStatus(String(formData.get('paymentStatus') ?? 'PENDING')) ?? 'PENDING';
  const paymentMode = parsePaymentMode(String(formData.get('paymentMode') ?? ''));
  const paymentNotes = String(formData.get('paymentNotes') ?? '').trim() || (serviceType === 'FAST' ? 'Fast Service ⚡' : 'Regular Service 🏪');
  const amountChargedRaw = String(formData.get('amountCharged') ?? '').trim();
  let amountCharged = amountChargedRaw ? Number(amountChargedRaw) : null;
  const amountPaidNowRaw = String(formData.get('amountPaidNow') ?? '').trim();
  const amountPaidNow = amountPaidNowRaw ? Number(amountPaidNowRaw) : 0;

  if (routingMode === 'DIRECT' && !targetProcessorId && submitMode === 'SUBMIT') {
    redirect('/dashboard/agent/new?error=Please+select+a+target+operator+for+direct+routing');
  }

  let selectedCustomerProfile = null as Awaited<ReturnType<typeof prisma.customerProfile.findFirst>>;
  const customerPhone = normalizePhone(customerPhoneRaw);

  console.log('[ACTION DEBUG] formData keys:', [...formData.keys()]);
  console.log('[ACTION DEBUG] serviceId:', serviceId, '| customerName:', customerName, '| customerPhoneRaw:', customerPhoneRaw, '| customerPhone:', customerPhone);
  console.log('[ACTION DEBUG] submitMode:', submitMode, '| routingMode:', routingMode, '| applicationNo:', applicationNo);

  if (!serviceId || !customerName || !customerPhone) {
    console.log('[ACTION DEBUG] REDIRECTING - missing required fields. serviceId:', serviceId, 'customerName:', customerName, 'customerPhone:', customerPhone);
    redirect('/dashboard/agent/new?error=Missing+required+fields');
  }

  if (customerProfileId) {
    selectedCustomerProfile = await prisma.customerProfile.findFirst({
      where: {
        id: customerProfileId,
        agentId: user.id,
      },
    });
    if (!selectedCustomerProfile) {
      redirect('/dashboard/agent/new?error=Selected+customer+not+found');
    }
  } else {
    selectedCustomerProfile = await prisma.customerProfile.findFirst({
      where: {
        agentId: user.id,
        mobile: customerPhone,
      },
    });
  }

  if (!selectedCustomerProfile) {
    selectedCustomerProfile = await prisma.customerProfile.create({
      data: {
        agentId: user.id,
        name: customerName,
        mobile: customerPhone,
      },
    });
  } else {
    if (selectedCustomerProfile.name !== customerName || selectedCustomerProfile.mobile !== customerPhone) {
      selectedCustomerProfile = await prisma.customerProfile.update({
        where: { id: selectedCustomerProfile.id },
        data: {
          name: customerName,
          mobile: customerPhone,
        },
      });
    }
  }

  if (
    (amountCharged !== null && (Number.isNaN(amountCharged) || amountCharged < 0)) ||
    Number.isNaN(amountPaidNow) ||
    amountPaidNow < 0
  ) {
    redirect('/dashboard/agent/new?error=Invalid+payment+amount');
  }

  const buildErrorRedirect = (message: string): never => {
    const params = new URLSearchParams();
    params.set('error', normalizeActionErrorMessage(message));
    params.set('serviceId', serviceId);
    if (customerProfileId) {
      params.set('customerId', customerProfileId);
    }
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
      districtFees: {
        where: {
          isActive: true,
        },
        select: {
          regularServiceFee: true,
          fastServiceFee: true,
          district: {
            select: {
              nameEn: true,
            },
          },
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

  let targetApplication = null as (Awaited<ReturnType<typeof prisma.application.findFirst>> & { assignments: { id: string }[] }) | null;

  if (applicationNo) {
    targetApplication = await prisma.application.findFirst({
      where: {
        applicationNo,
        submittedById: user.id,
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

    if (targetApplication) {
      const isSubmittedBeforeAssignment = targetApplication.currentStatus === 'SUBMITTED' && targetApplication.assignments.length === 0;

      if (targetApplication.currentStatus !== 'DRAFT' && targetApplication.currentStatus !== 'NEED_CORRECTION' && !isSubmittedBeforeAssignment) {
        redirect('/dashboard/agent/new?error=Only+draft,+unassigned+submitted,+or+correction+applications+can+be+edited');
      }

      if (targetApplication.serviceId !== service.id) {
        redirect('/dashboard/agent/new?error=Service+cannot+be+changed+for+an+existing+draft');
      }
    }
  }

  const isCorrectionResubmission = Boolean(targetApplication?.currentStatus === 'NEED_CORRECTION' && submitMode === 'SUBMIT');
  const isSubmittedEdit = targetApplication?.currentStatus === 'SUBMITTED';
  const toStatus: ApplicationStatus = isSubmittedEdit ? 'SUBMITTED' : isCorrectionResubmission ? 'CORRECTED' : submitMode === 'SUBMIT' ? 'SUBMITTED' : targetApplication?.currentStatus === 'NEED_CORRECTION' ? 'NEED_CORRECTION' : 'DRAFT';
  const isSubmitAttempt = submitMode === 'SUBMIT' || isSubmittedEdit;
  const shouldDebitWallet =
    submitMode === 'SUBMIT' &&
    toStatus === 'SUBMITTED' &&
    targetApplication?.currentStatus !== 'SUBMITTED' &&
    targetApplication?.currentStatus !== 'NEED_CORRECTION';

  const effectiveApplicationNo = targetApplication?.applicationNo ?? (await generateApplicationNo());
  const previousAmountCharged = decimalToNumber(targetApplication?.amountCharged);
  const nextAmountPaid = Number(targetApplication?.amountPaid ?? 0) + amountPaidNow;
  const effectiveAmountCharged = amountCharged === null ? targetApplication?.amountCharged ?? null : new Prisma.Decimal(amountCharged);
  const nextAmountCharged = amountCharged === null ? 0 : amountCharged;
  const chargedDelta = nextAmountCharged - previousAmountCharged;
  const effectivePaymentStatus = getApplicationPaymentState(effectiveAmountCharged, nextAmountPaid, paymentStatus);

  const fieldByKey = new Map(service.fields.map((field) => [field.key, field]));
  const valueByKey = new Map<string, string>();
  const missingRequiredFieldLabels: string[] = [];

  service.fields.forEach((field) => {
    const raw = formData.get(`field_${field.id}`);
    const value = typeof raw === 'string' ? raw.trim() : '';
    valueByKey.set(field.key, value);
  });

  const districtName = user.district ?? '';
  const resolvedDistrictFee = await getDistrictAwareServiceFee(service.id, districtName, serviceType);
  if (amountCharged === null) {
    amountCharged = resolvedDistrictFee.selectedFee;
  }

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

    await validateDocumentFiles(documentRule, files, buildErrorRedirect);
  }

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

  if (selectedCustomerProfile && selectedCustomerProfile.userId !== customer.id) {
    await prisma.customerProfile.update({
      where: {
        id: selectedCustomerProfile.id,
      },
      data: {
        userId: customer.id,
      },
    });
  }

  let feeSplit = await calculateServiceFeeSplit(service, amountCharged ?? undefined);
  if (!shouldDebitWallet) {
    feeSplit = {
      totalFee: 0,
      adminCut: 0,
      processorEarning: 0,
      agentMargin: 0,
    };
  }

  try {
    await assertWalletCanPay(user.id, feeSplit.totalFee);
  } catch (error) {
    buildErrorRedirect(error instanceof Error ? error.message : 'Insufficient wallet balance. Please recharge.');
  }

  const persistedApplication = await prisma.$transaction(async (tx) => {
    const effectiveDistrict = processingDistrict || user.district || selectedCustomerProfile?.district || null;
    const savedApplication = await persistApplicationWithStatusLog(tx, {
      applicationId: targetApplication?.id ?? null,
      fromStatus: targetApplication?.currentStatus ?? null,
      toStatus,
      changedById: user.id,
      note:
        submitMode === 'SUBMIT'
          ? targetApplication
            ? targetApplication.currentStatus === 'NEED_CORRECTION'
              ? 'Correction updated and resubmitted by cyber agent on the same application.'
              : targetApplication.currentStatus === 'SUBMITTED'
                ? 'Submitted application edited by cyber agent before processor assignment.'
                : 'Draft updated and submitted by cyber agent.'
            : 'Submitted by cyber agent.'
          : targetApplication
            ? targetApplication.currentStatus === 'NEED_CORRECTION'
              ? 'Correction details updated by cyber agent.'
              : 'Draft updated by cyber agent.'
            : 'Saved as draft by cyber agent.',
      createData: {
        applicationNo: effectiveApplicationNo,
        serviceId: service.id,
        applicantId: customer.id,
        submittedById: user.id,
        customerProfileId: selectedCustomerProfile?.id ?? null,
        district: effectiveDistrict,
        taluka: processingTaluka,
        villageTown: processingVillage,
        processingScope,
        routingMode,
        targetProcessorId: routingMode === 'DIRECT' ? targetProcessorId : null,
        amountCharged: amountCharged === null ? null : new Prisma.Decimal(amountCharged),
        amountPaid: new Prisma.Decimal(nextAmountPaid),
        paymentStatus: effectivePaymentStatus,
        paymentMode: paymentMode ?? null,
        paymentNotes: paymentNotes || null,
        paidAt: nextAmountPaid > 0 ? new Date() : null,
        remarks: `Created by Cyber Agent ${user.name}`,
        correctionRespondedAt: toStatus === 'CORRECTED' ? new Date() : null,
      },
      updateData: {
        applicantId: customer.id,
        customerProfileId: selectedCustomerProfile?.id ?? targetApplication?.customerProfileId ?? null,
        district: effectiveDistrict,
        taluka: processingTaluka,
        villageTown: processingVillage,
        processingScope,
        routingMode,
        targetProcessorId: routingMode === 'DIRECT' ? targetProcessorId : null,
        amountCharged: amountCharged === null ? null : new Prisma.Decimal(amountCharged),
        amountPaid: new Prisma.Decimal(nextAmountPaid),
        paymentStatus: effectivePaymentStatus,
        paymentMode: paymentMode ?? null,
        paymentNotes: paymentNotes || null,
        paidAt: nextAmountPaid > 0 ? targetApplication?.paidAt ?? new Date() : null,
        remarks:
          toStatus === 'CORRECTED'
            ? `Correction resubmitted by Cyber Agent ${user.name}`
            : toStatus === 'SUBMITTED'
              ? isSubmittedEdit
                ? `Submitted application updated by Cyber Agent ${user.name}`
                : `Submitted by Cyber Agent ${user.name}`
              : `Draft updated by Cyber Agent ${user.name}`,
        correctionRespondedAt: toStatus === 'CORRECTED' ? new Date() : targetApplication?.correctionRespondedAt,
      },
    });

    if (shouldDebitWallet) {
      const existingDebit = await tx.walletTransaction.findFirst({
        where: {
          applicationId: savedApplication.id,
          agentId: user.id,
          source: 'APPLICATION_SUBMISSION',
          status: 'SUCCESS',
        },
        select: {
          id: true,
        },
      });

      if (!existingDebit) {
        await debitWalletForApplication(tx, {
          agentId: user.id,
          applicationId: savedApplication.id,
          applicationNo: savedApplication.applicationNo,
          serviceName: service.name,
          feeSplit,
        });
      }
    }

    return savedApplication;
  });

  if (amountPaidNow > 0 && persistedApplication.customerProfileId) {
    await prisma.customerPayment.create({
      data: {
        agentId: user.id,
        customerProfileId: persistedApplication.customerProfileId,
        applicationId: persistedApplication.id,
        amount: new Prisma.Decimal(amountPaidNow),
        paymentMode: paymentMode ?? 'CASH',
        note: paymentNotes || null,
        paidAt: new Date(),
      },
    });
  }

  if (amountPaidNow > 0 || chargedDelta !== 0) {
    await prisma.$transaction(async (tx) => {
      if (chargedDelta !== 0) {
        await tx.paymentTransaction.create({
          data: {
            applicationId: persistedApplication.id,
            customerProfileId: persistedApplication.customerProfileId,
            agentId: user.id,
            createdById: user.id,
            type: chargedDelta > 0 ? 'CHARGE' : 'ADJUSTMENT',
            target: 'CHARGE',
            amount: new Prisma.Decimal(Math.abs(chargedDelta)),
            note: chargedDelta > 0 ? 'Application charge recorded.' : 'Application charge reduced during edit.',
            reason: chargedDelta < 0 ? paymentNotes || 'Charge amount reduced during application edit.' : null,
          },
        });
      }

      if (amountPaidNow > 0) {
        await tx.paymentTransaction.create({
          data: {
            applicationId: persistedApplication.id,
            customerProfileId: persistedApplication.customerProfileId,
            agentId: user.id,
            createdById: user.id,
            type: 'PAYMENT',
            target: 'PAYMENT',
            amount: new Prisma.Decimal(amountPaidNow),
            mode: paymentMode ?? 'CASH',
            note: paymentNotes || null,
          },
        });
      }
    });
  }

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

  // ──────────────────────────────────────────────────────────────────────────
  // Routing-mode post-submit actions
  // ──────────────────────────────────────────────────────────────────────────
  if (toStatus === 'SUBMITTED' && targetApplication?.currentStatus !== 'SUBMITTED') {

    if (routingMode === 'DIRECT' && targetProcessorId) {
      // Create immediate assignment to the chosen operator
      await prisma.assignment.create({
        data: {
          applicationId: persistedApplication.id,
          processorId: targetProcessorId,
          assignedById: user.id,
          isActive: true,
        },
      });
      // Notify the chosen operator
      await createNotification({
        userId: targetProcessorId,
        title: 'Application assigned to you',
        message: `${effectiveApplicationNo} was directly routed to your account by ${user.name}.`,
        type: 'application_submitted',
        applicationId: persistedApplication.id,
        applicationNo: effectiveApplicationNo,
        href: `/dashboard/processor/assigned/${effectiveApplicationNo}`,
      });

    } else if (routingMode === 'INVITE') {
      // Create invite token – 7 day expiry
      const token = randomUUID().replace(/-/g, '');
      const expiresAt = new Date(Date.now() + 7 * 24 * 60 * 60 * 1000);
      await prisma.applicationInvite.create({
        data: {
          token,
          applicationId: persistedApplication.id,
          createdById: user.id,
          expiresAt,
        },
      });
      revalidatePath('/dashboard/agent');
      revalidatePath('/dashboard/agent/applications');
      revalidatePath(`/dashboard/agent/applications/${effectiveApplicationNo}`);
      redirect(`/dashboard/agent/applications/${effectiveApplicationNo}/invite?token=${token}`);

    } else {
      // POOL: notify all active operators
      const targetDistrict = persistedApplication.district;
      const processors = await prisma.user.findMany({
        where: {
          isActive: true,
          id: { not: user.id },
          ...(targetDistrict
            ? { district: { equals: targetDistrict, mode: 'insensitive' } }
            : {}),
        },
        select: { id: true },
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
  revalidatePath('/dashboard/agent/customers');
  if (selectedCustomerProfile?.id) {
    revalidatePath(`/dashboard/agent/customers/${selectedCustomerProfile.id}`);
  }
  revalidatePath('/dashboard/agent/applications');
  revalidatePath(`/dashboard/agent/applications/${effectiveApplicationNo}`);
  revalidatePath('/dashboard/processor/unassigned');
  revalidatePath('/dashboard/processor/assigned');
  revalidatePath(`/dashboard/processor/assigned/${effectiveApplicationNo}`);

  redirect(`/dashboard/agent/applications/${effectiveApplicationNo}`);
}
