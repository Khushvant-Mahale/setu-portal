'use server';

import { PortalBannerRole } from '@prisma/client';
import { revalidatePath } from 'next/cache';
import { redirect } from 'next/navigation';
import { createAdminBanner, deleteAdminBanner, toggleAdminBannerActive, updateAdminBanner } from '@/lib/banner';
import { getCurrentUser } from '@/lib/auth';

function normalizeText(value: FormDataEntryValue | null) {
  if (typeof value !== 'string') return '';
  return value.trim();
}

export async function createBannerAction(formData: FormData) {
  const user = await getCurrentUser();
  if (!user || user.role !== 'ADMIN') {
    redirect('/login');
  }

  const badgeText = normalizeText(formData.get('badgeText')) || 'Government Scheme Notice';
  const title = normalizeText(formData.get('title'));
  const description = normalizeText(formData.get('description'));
  const imageUrl = normalizeText(formData.get('imageUrl')) || undefined;
  const actionText = normalizeText(formData.get('actionText')) || undefined;
  const actionHref = normalizeText(formData.get('actionHref')) || undefined;
  const targetRole = (normalizeText(formData.get('targetRole')) as PortalBannerRole) || 'ALL';
  const bgGradient = normalizeText(formData.get('bgGradient')) || 'from-blue-700 via-indigo-700 to-slate-900';
  const redirectTo = normalizeText(formData.get('redirectTo')) || '/dashboard/admin/banners';

  if (!imageUrl && (!title || !description)) {
    redirect(`${redirectTo}?status=error&message=${encodeURIComponent('Title and description are required unless an image graphic URL is provided.')}`);
  }

  await createAdminBanner({
    badgeText,
    title: title || '',
    description: description || '',
    imageUrl,
    actionText,
    actionHref,
    targetRole,
    bgGradient,
  });

  revalidatePath('/dashboard', 'layout');
  redirect(`${redirectTo}?status=success&message=${encodeURIComponent('Banner created successfully.')}`);
}

export async function updateBannerAction(formData: FormData) {
  const user = await getCurrentUser();
  if (!user || user.role !== 'ADMIN') {
    redirect('/login');
  }

  const id = normalizeText(formData.get('id'));
  const badgeText = normalizeText(formData.get('badgeText')) || 'Government Scheme Notice';
  const title = normalizeText(formData.get('title'));
  const description = normalizeText(formData.get('description'));
  const imageUrl = normalizeText(formData.get('imageUrl')) || undefined;
  const actionText = normalizeText(formData.get('actionText')) || undefined;
  const actionHref = normalizeText(formData.get('actionHref')) || undefined;
  const targetRole = (normalizeText(formData.get('targetRole')) as PortalBannerRole) || 'ALL';
  const bgGradient = normalizeText(formData.get('bgGradient')) || 'from-blue-700 via-indigo-700 to-slate-900';
  const redirectTo = normalizeText(formData.get('redirectTo')) || '/dashboard/admin/banners';

  if (!id || (!imageUrl && (!title || !description))) {
    redirect(`${redirectTo}?status=error&message=${encodeURIComponent('Banner ID is required, and title/description are required unless an image graphic URL is provided.')}`);
  }

  await updateAdminBanner(id, {
    badgeText,
    title: title || '',
    description: description || '',
    imageUrl,
    actionText,
    actionHref,
    targetRole,
    bgGradient,
  });

  revalidatePath('/dashboard', 'layout');
  redirect(`${redirectTo}?status=success&message=${encodeURIComponent('Banner updated successfully.')}`);
}

export async function toggleBannerAction(formData: FormData) {
  const user = await getCurrentUser();
  if (!user || user.role !== 'ADMIN') {
    redirect('/login');
  }

  const id = normalizeText(formData.get('id'));
  const nextIsActive = normalizeText(formData.get('nextIsActive')) === 'true';
  const redirectTo = normalizeText(formData.get('redirectTo')) || '/dashboard/admin/banners';

  if (id) {
    await toggleAdminBannerActive(id, nextIsActive);
  }

  revalidatePath('/dashboard', 'layout');
  redirect(`${redirectTo}?status=success&message=${encodeURIComponent('Banner status updated.')}`);
}

export async function deleteBannerAction(formData: FormData) {
  const user = await getCurrentUser();
  if (!user || user.role !== 'ADMIN') {
    redirect('/login');
  }

  const id = normalizeText(formData.get('id'));
  const redirectTo = normalizeText(formData.get('redirectTo')) || '/dashboard/admin/banners';

  if (id) {
    await deleteAdminBanner(id);
  }

  revalidatePath('/dashboard', 'layout');
  redirect(`${redirectTo}?status=success&message=${encodeURIComponent('Banner deleted successfully.')}`);
}
