'use server';

import { revalidatePath } from 'next/cache';
import { redirect } from 'next/navigation';
import { createFormat, deleteFormat, toggleFormatActive, updateFormat } from '@/lib/formats';
import { getCurrentUser } from '@/lib/auth';

function normalizeText(value: FormDataEntryValue | null) {
  if (typeof value !== 'string') return '';
  return value.trim();
}

function sanitizeTemplateText(text: string) {
  return text.replace(/\r/g, '').replace(/\n{3,}/g, '\n\n').trim();
}

export async function createFormatAction(formData: FormData) {
  const user = await getCurrentUser();
  if (!user || user.role !== 'ADMIN') {
    redirect('/login');
  }

  const title = normalizeText(formData.get('title'));
  const description = normalizeText(formData.get('description'));
  const header = normalizeText(formData.get('header'));
  const templateText = sanitizeTemplateText(normalizeText(formData.get('templateText')));
  const fieldsJson = normalizeText(formData.get('fieldsJson'));
  const stampSpacing = parseInt(normalizeText(formData.get('stampSpacing')) || '50', 10);
  const redirectTo = normalizeText(formData.get('redirectTo')) || '/dashboard/admin/formats';

  if (!title || !header || !templateText) {
    redirect(`${redirectTo}?status=error&message=${encodeURIComponent('Title, Stamp Header, and Template Text are required.')}`);
  }

  let fields = [];
  try {
    fields = JSON.parse(fieldsJson || '[]');
  } catch {
    redirect(`${redirectTo}?status=error&message=${encodeURIComponent('Variables layout configuration is invalid.')}`);
  }

  await createFormat({
    title,
    description,
    header,
    templateText,
    fields,
    stampSpacing,
  });

  revalidatePath('/dashboard/agent/formats');
  revalidatePath('/dashboard/admin/formats');
  redirect(`${redirectTo}?status=success&message=${encodeURIComponent('Document format created successfully.')}`);
}

export async function updateFormatAction(formData: FormData) {
  const user = await getCurrentUser();
  if (!user || user.role !== 'ADMIN') {
    redirect('/login');
  }

  const id = normalizeText(formData.get('id'));
  const title = normalizeText(formData.get('title'));
  const description = normalizeText(formData.get('description'));
  const header = normalizeText(formData.get('header'));
  const templateText = sanitizeTemplateText(normalizeText(formData.get('templateText')));
  const fieldsJson = normalizeText(formData.get('fieldsJson'));
  const stampSpacing = parseInt(normalizeText(formData.get('stampSpacing')) || '50', 10);
  const redirectTo = normalizeText(formData.get('redirectTo')) || '/dashboard/admin/formats';

  if (!id || !title || !header || !templateText) {
    redirect(`${redirectTo}?status=error&message=${encodeURIComponent('All fields are required.')}`);
  }

  let fields = [];
  try {
    fields = JSON.parse(fieldsJson || '[]');
  } catch {
    redirect(`${redirectTo}?status=error&message=${encodeURIComponent('Variables layout configuration is invalid.')}`);
  }

  await updateFormat(id, {
    title,
    description,
    header,
    templateText,
    fields,
    stampSpacing,
  });

  revalidatePath('/dashboard/agent/formats');
  revalidatePath('/dashboard/admin/formats');
  redirect(`${redirectTo}?status=success&message=${encodeURIComponent('Document format updated successfully.')}`);
}

export async function toggleFormatAction(formData: FormData) {
  const user = await getCurrentUser();
  if (!user || user.role !== 'ADMIN') {
    redirect('/login');
  }

  const id = normalizeText(formData.get('id'));
  const nextIsActive = normalizeText(formData.get('nextIsActive')) === 'true';
  const redirectTo = normalizeText(formData.get('redirectTo')) || '/dashboard/admin/formats';

  if (id) {
    await toggleFormatActive(id, nextIsActive);
  }

  revalidatePath('/dashboard/agent/formats');
  revalidatePath('/dashboard/admin/formats');
  redirect(`${redirectTo}?status=success&message=${encodeURIComponent('Format status updated.')}`);
}

export async function deleteFormatAction(formData: FormData) {
  const user = await getCurrentUser();
  if (!user || user.role !== 'ADMIN') {
    redirect('/login');
  }

  const id = normalizeText(formData.get('id'));
  const redirectTo = normalizeText(formData.get('redirectTo')) || '/dashboard/admin/formats';

  if (id) {
    await deleteFormat(id);
  }

  revalidatePath('/dashboard/agent/formats');
  revalidatePath('/dashboard/admin/formats');
  redirect(`${redirectTo}?status=success&message=${encodeURIComponent('Document format deleted successfully.')}`);
}
