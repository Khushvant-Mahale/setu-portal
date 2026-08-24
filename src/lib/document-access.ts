import 'server-only';
import { Role } from '@prisma/client';
import { prisma } from '@/lib/prisma';

export function getDocumentDownloadHref(documentId: string, forceDownload = false) {
  return `/api/documents/${documentId}${forceDownload ? '?download=1' : ''}`;
}

export function getDocumentPreviewHref(documentId: string) {
  return `/api/documents/${documentId}/preview`;
}

export async function getAuthorizedDocument(documentId: string, userId: string, userRole: Role) {
  const document = await prisma.document.findUnique({
    where: {
      id: documentId,
    },
    include: {
      application: {
        select: {
          currentStatus: true,
          applicantId: true,
          submittedById: true,
          assignments: {
            select: {
              processorId: true,
            },
          },
        },
      },
    },
  });

  if (!document) {
    return null;
  }

  const isAdmin = userRole === 'ADMIN';
  const isApplicant = document.application.applicantId === userId;
  const isSubmittingAgent = document.application.submittedById === userId;
  const isRelatedProcessor = document.application.assignments.some((assignment) => assignment.processorId === userId);

  if (!isAdmin && !isApplicant && !isSubmittingAgent && !isRelatedProcessor) {
    return null;
  }

  return document;
}
