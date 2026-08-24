'use server';

import { ApplicationStatus, DocumentCategory, PayoutMethod } from '@prisma/client';
import { revalidatePath } from 'next/cache';
import { redirect } from 'next/navigation';
import { getCurrentUser } from '@/lib/auth';
import { isUploadedFile, persistUploadFile, validateDocumentFiles } from '@/lib/document-upload';
import { createApplicationNotification } from '@/lib/notifications';
import { prisma } from '@/lib/prisma';
import { persistApplicationWithStatusLog, recordApplicationStatusLog } from '@/lib/services/application-workflow';

const TARGET_STATUSES: ApplicationStatus[] = ['UNDER_REVIEW', 'IN_PROCESS', 'NEED_CORRECTION', 'DELIVERED_PENDING_REVIEW', 'COMPLETED', 'REJECTED'];

const ACTIVE_PROCESSOR_STATUSES: ApplicationStatus[] = [
  'SUBMITTED',
  'UNASSIGNED',
  'ASSIGNED',
  'UNDER_REVIEW',
  'IN_PROCESS',
  'NEED_CORRECTION',
  'CORRECTED',
  'DELIVERED_PENDING_REVIEW',
];
const PROCESSOR_REVIEW_TARGETS: ApplicationStatus[] = ['UNDER_REVIEW', 'IN_PROCESS', 'NEED_CORRECTION', 'DELIVERED_PENDING_REVIEW', 'COMPLETED', 'REJECTED'];

const ALLOWED_TRANSITIONS: Record<ApplicationStatus, ApplicationStatus[]> = {
  DRAFT: [],
  SUBMITTED: PROCESSOR_REVIEW_TARGETS,
  UNASSIGNED: PROCESSOR_REVIEW_TARGETS,
  ASSIGNED: PROCESSOR_REVIEW_TARGETS,
  UNDER_REVIEW: PROCESSOR_REVIEW_TARGETS,
  IN_PROCESS: PROCESSOR_REVIEW_TARGETS,
  NEED_CORRECTION: PROCESSOR_REVIEW_TARGETS,
  CORRECTED: PROCESSOR_REVIEW_TARGETS,
  DELIVERED_PENDING_REVIEW: ['COMPLETED', 'NEED_CORRECTION', 'DISPUTED'],
  COMPLETED: [],
  REJECTED: [],
  WITHDRAWN: [],
  DISPUTED: ['COMPLETED', 'REJECTED'],
};

function parseTargetStatus(value: string) {
  const normalized = value.trim().toUpperCase();
  if (TARGET_STATUSES.includes(normalized as ApplicationStatus)) {
    return normalized as ApplicationStatus;
  }

  return null;
}

function buildProcessorErrorRedirect(applicationNo: string, message: string): never {
  redirect(`/dashboard/processor/assigned/${applicationNo}?error=${encodeURIComponent(message)}`);
}

function buildUnassignedErrorRedirect(message: string): never {
  redirect(`/dashboard/processor/unassigned?error=${encodeURIComponent(message)}`);
}

export async function claimProcessorApplication(formData: FormData) {
  const user = await getCurrentUser();

  if (!user || (user.role !== 'PROCESSOR' && user.role !== 'CYBER_AGENT')) {
    redirect('/login');
  }

  const applicationNo = String(formData.get('applicationNo') ?? '').trim();
  if (!applicationNo) {
    buildUnassignedErrorRedirect('Application number is required to claim.');
  }

  const application = await prisma.application.findUnique({
    where: {
      applicationNo,
    },
    select: {
      id: true,
      applicationNo: true,
      district: true,
      currentStatus: true,
      assignedAt: true,
      submittedById: true,
      applicantId: true,
      submittedBy: {
        select: {
          district: true,
        },
      },
    },
  });

  if (!application) {
    buildUnassignedErrorRedirect('Application not found.');
  }

  if (user.district) {
    const appDistrict = application.district ?? application.submittedBy?.district;
    if (appDistrict && appDistrict.toLowerCase() !== user.district.toLowerCase()) {
      buildUnassignedErrorRedirect(`This application belongs to district '${appDistrict}' and cannot be claimed by your account (${user.district}).`);
    }
  }

  if (!['SUBMITTED', 'UNASSIGNED'].includes(application.currentStatus)) {
    buildUnassignedErrorRedirect('Only submitted applications can be claimed.');
  }

  const claimOutcome = await prisma.$transaction(async (transaction) => {
    const existingActiveAssignment = await transaction.assignment.findFirst({
      where: {
        applicationId: application.id,
        isActive: true,
      },
      select: {
        id: true,
        processorId: true,
      },
    });

    if (existingActiveAssignment) {
      return {
        claimed: false,
      };
    }

    const claimedNow = await transaction.application.updateMany({
      where: {
        id: application.id,
        currentStatus: {
          in: ['SUBMITTED', 'UNASSIGNED'],
        },
        assignedAt: null,
      },
      data: {
        assignedAt: new Date(),
      },
    });

    if (claimedNow.count === 0) {
      return {
        claimed: false,
      };
    }

    const assignment = await transaction.assignment.create({
      data: {
        applicationId: application.id,
        processorId: user.id,
        assignedById: user.id,
        isActive: true,
      },
      select: {
        id: true,
      },
    });

    await recordApplicationStatusLog(transaction, {
      applicationId: application.id,
      fromStatus: application.currentStatus,
      toStatus: application.currentStatus,
      changedById: user.id,
      note: `Claimed / assigned to processor ${user.name}.`,
    });

    return {
      claimed: true,
      assignmentId: assignment.id,
    };
  });

  if (!claimOutcome.claimed) {
    buildUnassignedErrorRedirect('This application has already been claimed by another processor.');
  }

  revalidatePath('/dashboard/processor/unassigned');
  revalidatePath('/dashboard/processor/assigned');
  revalidatePath(`/dashboard/processor/assigned/${application.applicationNo}`);

  // 1. Notify the processor who claimed the application
  await createApplicationNotification({
    userId: user.id,
    role: 'PROCESSOR',
    title: 'Application claimed',
    message: `${application.applicationNo} has been added to your assigned queue.`,
    type: 'application_claimed',
    applicationId: application.id,
    applicationNo: application.applicationNo,
  });

  // 2. Notify the submitting cyber agent
  if (application.submittedById && application.submittedById !== user.id) {
    await createApplicationNotification({
      userId: application.submittedById,
      role: 'CYBER_AGENT',
      title: 'Application claimed!',
      message: `Operator ${user.name} claimed your application ${application.applicationNo} from the pool and has started processing it.`,
      type: 'application_claimed',
      applicationId: application.id,
      applicationNo: application.applicationNo,
      href: `/dashboard/agent/applications/${application.applicationNo}`,
    });
  }

  // 3. Notify the applicant citizen
  if (
    application.applicantId &&
    application.applicantId !== user.id &&
    application.applicantId !== application.submittedById
  ) {
    await createApplicationNotification({
      userId: application.applicantId,
      role: 'USER',
      title: 'Application claimed!',
      message: `Operator ${user.name} claimed your application ${application.applicationNo} and has started processing it.`,
      type: 'application_claimed',
      applicationId: application.id,
      applicationNo: application.applicationNo,
      href: `/dashboard/user/applications/${application.applicationNo}`,
    });
  }

  redirect(`/dashboard/processor/assigned/${application.applicationNo}?success=Application+claimed+successfully`);
}

export async function updateOfficialApplicationId(formData: FormData) {
  const user = await getCurrentUser();

  if (!user || (user.role !== 'PROCESSOR' && user.role !== 'CYBER_AGENT')) {
    redirect('/login');
  }

  const applicationNo = String(formData.get('applicationNo') ?? '').trim();
  const officialApplicationId = String(formData.get('officialApplicationId') ?? '').trim();

  if (!applicationNo) {
    redirect('/dashboard/processor/assigned?error=Application+number+is+required');
  }

  const application = await prisma.application.findFirst({
    where: {
      applicationNo,
      assignments: {
        some: {
          processorId: user.id,
          isActive: true,
        },
      },
    },
  });

  if (!application) {
    buildProcessorErrorRedirect(applicationNo, 'Application not found or not assigned to you.');
  }

  const shouldMoveToUnderReview =
    Boolean(officialApplicationId) && ['ASSIGNED', 'SUBMITTED', 'UNASSIGNED'].includes(application.currentStatus);

  await prisma.$transaction(async (transaction) => {
    if (shouldMoveToUnderReview) {
      await persistApplicationWithStatusLog(transaction, {
        applicationId: application.id,
        fromStatus: application.currentStatus,
        toStatus: 'UNDER_REVIEW',
        changedById: user.id,
        note: `Official Application ID updated (${officialApplicationId}). Status automatically advanced to Under Review.`,
        createData: {
          applicationNo: application.applicationNo,
          serviceId: application.serviceId,
          applicantId: application.applicantId,
          officialApplicationId: officialApplicationId || null,
        },
        updateData: {
          officialApplicationId: officialApplicationId || null,
        },
      });
    } else {
      await transaction.application.update({
        where: {
          id: application.id,
        },
        data: {
          officialApplicationId: officialApplicationId || null,
        },
      });
    }
  });

  revalidatePath('/dashboard/processor/assigned');
  revalidatePath(`/dashboard/processor/assigned/${application.applicationNo}`);
  revalidatePath('/dashboard/agent/applications');
  revalidatePath(`/dashboard/agent/applications/${application.applicationNo}`);
  revalidatePath('/dashboard/user/applications');
  revalidatePath(`/dashboard/user/applications/${application.applicationNo}`);
  revalidatePath('/dashboard/admin/applications');
  revalidatePath(`/dashboard/admin/applications/${application.applicationNo}`);

  const successMsg = shouldMoveToUnderReview
    ? 'Official+Application+ID+saved+and+status+updated+to+Under+Review'
    : 'Official+Application+ID+saved+successfully';

  redirect(`/dashboard/processor/assigned/${application.applicationNo}?success=${successMsg}`);
}

export async function updateProcessorApplication(formData: FormData) {
  const user = await getCurrentUser();

  if (!user || (user.role !== 'PROCESSOR' && user.role !== 'CYBER_AGENT')) {
    redirect('/login');
  }

  const applicationNo = String(formData.get('applicationNo') ?? '').trim();
  const statusRaw = String(formData.get('toStatus') ?? '').trim();
  const remarks = String(formData.get('remarks') ?? '').trim();
  const officialApplicationIdInput = String(formData.get('officialApplicationId') ?? '').trim();

  if (!applicationNo) {
    redirect('/dashboard/processor/assigned?error=Application+number+is+required');
  }

  const targetStatus = parseTargetStatus(statusRaw);
  if (!targetStatus) {
    buildProcessorErrorRedirect(applicationNo, 'Invalid target status selected.');
  }

  const application = await prisma.application.findFirst({
    where: {
      applicationNo,
      assignments: {
        some: {
          processorId: user.id,
          isActive: true,
        },
      },
    },
    include: {
      service: {
        include: {
          documents: {
            orderBy: {
              sortOrder: 'asc',
            },
          },
        },
      },
    },
  });

  if (!application) {
    redirect('/dashboard/processor/assigned?error=Application+not+found+or+not+assigned+to+you');
  }

  if (!ACTIVE_PROCESSOR_STATUSES.includes(application.currentStatus)) {
    buildProcessorErrorRedirect(applicationNo, `This application is already in ${application.currentStatus.replace(/_/g, ' ')} state and cannot be updated from the processor queue.`);
  }

  if (!ALLOWED_TRANSITIONS[application.currentStatus].includes(targetStatus)) {
    buildProcessorErrorRedirect(applicationNo, 'Invalid status transition for this application.');
  }

  if ((targetStatus === 'NEED_CORRECTION' || targetStatus === 'REJECTED') && !remarks) {
    buildProcessorErrorRedirect(applicationNo, 'Remarks are required when marking Need Correction or Rejected.');
  }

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

  const finalOutputRules = application.service.documents.filter((documentRule) => documentRule.category === 'FINAL_OUTPUT');

  for (const rule of finalOutputRules) {
    const values = formData.getAll(`final_document_${rule.id}`);
    const files = values.filter(isUploadedFile);

    await validateDocumentFiles(rule, files, (message) => buildProcessorErrorRedirect(applicationNo, decodeURIComponent(message.replace(/\+/g, ' '))));

    if (targetStatus === 'COMPLETED' && rule.isRequired && files.length === 0) {
      const hasExistingFinal = await prisma.document.count({
        where: {
          applicationId: application.id,
          serviceDocumentRuleId: rule.id,
          isFinalOutput: true,
        },
      });

      if (hasExistingFinal === 0) {
        buildProcessorErrorRedirect(applicationNo, `Missing required final output: ${rule.name}`);
      }
    }

    for (const file of files) {
      const persistedFile = await persistUploadFile(application.applicationNo, file);
      uploadedDocumentsPayload.push({
        applicationId: application.id,
        serviceDocumentRuleId: rule.id,
        ...persistedFile,
        category: 'FINAL_OUTPUT',
        uploadedById: user.id,
        isFinalOutput: true,
      });
    }
  }

  if (finalOutputRules.length === 0) {
    const fallbackValues = formData.getAll('final_document_generic');
    const fallbackFiles = fallbackValues.filter(isUploadedFile);

    await validateDocumentFiles(
      {
        id: 'final_document_generic',
        name: 'Final output',
        allowMultiple: true,
        acceptedTypes: ['application/pdf', 'image/png', 'image/jpeg'],
        maxFiles: 5,
      },
      fallbackFiles,
      (message) => buildProcessorErrorRedirect(applicationNo, decodeURIComponent(message.replace(/\+/g, ' '))),
    );

    if ((targetStatus === 'COMPLETED' || targetStatus === 'DELIVERED_PENDING_REVIEW') && fallbackFiles.length === 0) {
      const hasExistingFinal = await prisma.document.count({
        where: {
          applicationId: application.id,
          isFinalOutput: true,
        },
      });

      if (hasExistingFinal === 0) {
        buildProcessorErrorRedirect(applicationNo, 'Upload a final output document before delivering the application for review.');
      }
    }

    for (const file of fallbackFiles) {
      const persistedFile = await persistUploadFile(application.applicationNo, file);
      uploadedDocumentsPayload.push({
        applicationId: application.id,
        serviceDocumentRuleId: null,
        ...persistedFile,
        category: 'FINAL_OUTPUT',
        uploadedById: user.id,
        isFinalOutput: true,
      });
    }
  }

  const effectiveStatusToSave = targetStatus === 'COMPLETED' ? 'DELIVERED_PENDING_REVIEW' : targetStatus;
  const isTerminalStatus = (effectiveStatusToSave as ApplicationStatus) === 'COMPLETED' || effectiveStatusToSave === 'REJECTED';

  await prisma.$transaction(async (transaction) => {
    if (uploadedDocumentsPayload.length > 0) {
      await transaction.document.createMany({
        data: uploadedDocumentsPayload,
      });
    }

    await persistApplicationWithStatusLog(transaction, {
      applicationId: application.id,
      fromStatus: application.currentStatus,
      toStatus: effectiveStatusToSave,
      changedById: user.id,
      note: remarks || `Updated by processor: ${effectiveStatusToSave.replace(/_/g, ' ')}`,
      createData: {
        applicationNo: application.applicationNo,
        serviceId: application.serviceId,
        applicantId: application.applicantId,
        officialApplicationId: officialApplicationIdInput || application.officialApplicationId,
        remarks: remarks || application.remarks,
        correctionRemark:
          effectiveStatusToSave === 'NEED_CORRECTION'
            ? remarks
            : isTerminalStatus
              ? null
              : application.correctionRemark,
        correctionRequestedAt: effectiveStatusToSave === 'NEED_CORRECTION' ? new Date() : null,
        correctionRespondedAt: effectiveStatusToSave === 'NEED_CORRECTION' ? null : null,
        completedAt: (effectiveStatusToSave as ApplicationStatus) === 'COMPLETED' ? new Date() : null,
      },
      updateData: {
        officialApplicationId: officialApplicationIdInput || application.officialApplicationId,
        remarks: remarks || application.remarks,
        correctionRemark:
          effectiveStatusToSave === 'NEED_CORRECTION'
            ? remarks
            : isTerminalStatus
              ? null
              : application.correctionRemark,
        correctionRequestedAt: effectiveStatusToSave === 'NEED_CORRECTION' ? new Date() : isTerminalStatus ? null : application.correctionRequestedAt,
        correctionRespondedAt: effectiveStatusToSave === 'NEED_CORRECTION' ? null : isTerminalStatus ? null : application.correctionRespondedAt,
        completedAt: (effectiveStatusToSave as ApplicationStatus) === 'COMPLETED' ? new Date() : application.completedAt,
        updatedAt: new Date(),
      },
    });

    if (isTerminalStatus) {
      await transaction.assignment.updateMany({
        where: {
          applicationId: application.id,
          processorId: user.id,
          isActive: true,
        },
        data: {
          isActive: false,
          unassignedAt: new Date(),
        },
      });
    }

  });

  const notifyApplicant = async (title: string, message: string, type: string) => {
    await createApplicationNotification({
      userId: application.applicantId,
      role: 'USER',
      title,
      message,
      type,
      applicationId: application.id,
      applicationNo: application.applicationNo,
    });
  };

  const notifySubmittingAgent = async (title: string, message: string, type: string) => {
    if (!application.submittedById || application.submittedById === application.applicantId) {
      return;
    }

    await createApplicationNotification({
      userId: application.submittedById,
      role: 'CYBER_AGENT',
      title,
      message,
      type,
      applicationId: application.id,
      applicationNo: application.applicationNo,
    });
  };

  if (targetStatus === 'NEED_CORRECTION') {
    await Promise.all([
      notifyApplicant('Correction requested', `${application.applicationNo} needs correction. Review the processor remarks and resubmit.`, 'application_need_correction'),
      notifySubmittingAgent('Correction requested', `${application.applicationNo} needs correction. Review the processor query and update the application.`, 'application_need_correction'),
    ]);
  }

  if (targetStatus === 'COMPLETED') {
    await Promise.all([
      notifyApplicant('Application completed', `${application.applicationNo} has been completed and the final output is ready.`, 'application_completed'),
      notifySubmittingAgent('Application completed', `${application.applicationNo} has been completed and the final output is ready.`, 'application_completed'),
    ]);
  }

  if (uploadedDocumentsPayload.some((document) => document.isFinalOutput)) {
    await Promise.all([
      notifyApplicant('Final document uploaded', `The completed document for ${application.applicationNo} is available for secure download.`, 'final_output_uploaded'),
      notifySubmittingAgent('Final document uploaded', `The completed document for ${application.applicationNo} is available for secure download.`, 'final_output_uploaded'),
    ]);
  }

  if (targetStatus === 'REJECTED') {
    await Promise.all([
      notifyApplicant('Application rejected', `${application.applicationNo} was rejected. Review the processor note for details.`, 'application_rejected'),
      notifySubmittingAgent('Application rejected', `${application.applicationNo} was rejected. Review the processor note for details.`, 'application_rejected'),
    ]);
  }

  revalidatePath('/dashboard/processor/assigned');
  revalidatePath(`/dashboard/processor/assigned/${application.applicationNo}`);
  revalidatePath('/dashboard/agent/applications');
  revalidatePath(`/dashboard/agent/applications/${application.applicationNo}`);
  revalidatePath('/dashboard/user/applications');
  revalidatePath(`/dashboard/user/applications/${application.applicationNo}`);
  revalidatePath('/dashboard/admin/applications');
  revalidatePath(`/dashboard/admin/applications/${application.applicationNo}`);
  revalidatePath('/dashboard/admin/reports');

  redirect(`/dashboard/processor/assigned/${application.applicationNo}?success=Status+updated+successfully`);
}

export async function withdrawProcessorEarnings(formData: FormData) {
  const user = await getCurrentUser();

  if (!user || (user.role !== 'PROCESSOR' && user.role !== 'CYBER_AGENT')) {
    redirect('/login');
  }

  const method = String(formData.get('method') ?? 'UPI').trim() as PayoutMethod;
  const details = String(formData.get('details') ?? '').trim();

  if (!details) {
    redirect('/dashboard/processor/earnings?error=Payment+details+are+required+for+withdrawal.');
  }

  // Find all earned settlements for this processor
  const earnedSettlements = await prisma.applicationSettlement.findMany({
    where: {
      processorId: user.id,
      status: 'EARNED',
    },
    select: {
      id: true,
      processorEarning: true,
    },
  });

  if (earnedSettlements.length === 0) {
    redirect('/dashboard/processor/earnings?error=No+earned+payable+balance+available+to+withdraw.');
  }

  const totalWithdrawn = earnedSettlements.reduce((sum, s) => sum + Number(s.processorEarning), 0);

  await prisma.$transaction(async (tx) => {
    // Update settlements to SETTLED status
    await tx.applicationSettlement.updateMany({
      where: {
        id: {
          in: earnedSettlements.map((s) => s.id),
        },
      },
      data: {
        status: 'SETTLED',
        settledAt: new Date(),
        payoutMethod: method,
        payoutReference: `WD-${Date.now()}`,
        settlementNote: `Withdrawn by processor. Details: ${details}`,
      },
    });
  });

  revalidatePath('/dashboard/processor/earnings');
  revalidatePath('/dashboard/admin/settlements');

  redirect(`/dashboard/processor/earnings?success=${encodeURIComponent(`Successfully withdrawn ₹${totalWithdrawn.toFixed(2)} to your account`)}`);
}
