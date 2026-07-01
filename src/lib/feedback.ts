import { FeedbackStatus, FeedbackType } from '@prisma/client';
import { prisma } from '@/lib/prisma';

export async function createUserFeedback(data: {
  userId: string;
  type: FeedbackType;
  title: string;
  description: string;
  isPublic?: boolean;
}) {
  return prisma.userFeedback.create({
    data: {
      userId: data.userId,
      type: data.type,
      title: data.title,
      description: data.description,
      isPublic: data.isPublic ?? true,
    },
  });
}

export async function getUserFeedbacks(userId: string) {
  return prisma.userFeedback.findMany({
    where: { userId },
    orderBy: { createdAt: 'desc' },
    include: {
      user: {
        select: {
          name: true,
          role: true,
        },
      },
    },
  });
}

export async function getPublicFeedbacks() {
  return prisma.userFeedback.findMany({
    where: { isPublic: true },
    orderBy: { createdAt: 'desc' },
    take: 50,
    include: {
      user: {
        select: {
          name: true,
          role: true,
        },
      },
    },
  });
}

export async function getAllAdminFeedbacks(filters?: {
  type?: FeedbackType;
  status?: FeedbackStatus;
}) {
  return prisma.userFeedback.findMany({
    where: {
      ...(filters?.type ? { type: filters.type } : {}),
      ...(filters?.status ? { status: filters.status } : {}),
    },
    orderBy: { createdAt: 'desc' },
    include: {
      user: {
        select: {
          id: true,
          name: true,
          email: true,
          phone: true,
          role: true,
        },
      },
    },
  });
}

export async function updateAdminFeedbackStatus(id: string, status: FeedbackStatus, adminResponse?: string) {
  return prisma.userFeedback.update({
    where: { id },
    data: {
      status,
      ...(adminResponse !== undefined ? { adminResponse } : {}),
    },
  });
}
