'use server';

import { FeedbackStatus, FeedbackType } from '@prisma/client';
import { revalidatePath } from 'next/cache';
import { redirect } from 'next/navigation';
import { getCurrentUser } from '@/lib/auth';
import { createUserFeedback, updateAdminFeedbackStatus } from '@/lib/feedback';

function normalizeText(value: FormDataEntryValue | null) {
  if (typeof value !== 'string') return '';
  return value.trim();
}

export async function createFeedbackAction(formData: FormData) {
  const user = await getCurrentUser();
  if (!user) {
    redirect('/login');
  }

  const type = (normalizeText(formData.get('type')) as FeedbackType) || 'SUGGESTION';
  const title = normalizeText(formData.get('title'));
  const description = normalizeText(formData.get('description'));
  const isPublic = formData.get('isPublic') === 'on' || formData.get('isPublic') === 'true';
  const redirectTo = normalizeText(formData.get('redirectTo')) || '/dashboard/suggestions';

  if (!title || !description) {
    redirect(`${redirectTo}?status=error&message=${encodeURIComponent('Title and description are required.')}`);
  }

  await createUserFeedback({
    userId: user.id,
    type,
    title,
    description,
    isPublic,
  });

  revalidatePath('/dashboard/suggestions');
  revalidatePath('/dashboard/admin/suggestions');
  redirect(`${redirectTo}?status=success&message=${encodeURIComponent('Your feedback has been submitted successfully.')}`);
}

export async function updateFeedbackStatusAction(formData: FormData) {
  const user = await getCurrentUser();
  if (!user || user.role !== 'ADMIN') {
    redirect('/login');
  }

  const id = normalizeText(formData.get('id'));
  const status = (normalizeText(formData.get('status')) as FeedbackStatus) || 'PENDING';
  const adminResponse = normalizeText(formData.get('adminResponse')) || undefined;
  const redirectTo = normalizeText(formData.get('redirectTo')) || '/dashboard/admin/suggestions';

  if (!id) {
    redirect(`${redirectTo}?status=error&message=${encodeURIComponent('Feedback ID is required.')}`);
  }

  await updateAdminFeedbackStatus(id, status, adminResponse);

  revalidatePath('/dashboard/suggestions');
  revalidatePath('/dashboard/admin/suggestions');
  redirect(`${redirectTo}?status=success&message=${encodeURIComponent('Feedback status updated successfully.')}`);
}
