'use server';

import { cookies } from 'next/headers';
import { redirect } from 'next/navigation';
import { prisma } from '@/lib/prisma';
import { getCurrentUser, getSessionCookieConfig } from '@/lib/auth';
import { encodeAuthToken, type SessionClaims } from '@/lib/session';
import { isUploadedFile, persistAvatarFile, validateDocumentFiles } from '@/lib/document-upload';

export async function updateProfile(formData: FormData) {
  const user = await getCurrentUser();

  if (!user) {
    redirect('/login');
  }

  const name = String(formData.get('name') ?? '').trim();
  const dobRaw = String(formData.get('dob') ?? '').trim();
  const district = String(formData.get('district') ?? '').trim();
  const taluka = String(formData.get('taluka') ?? '').trim() || null;
  const villageTown = String(formData.get('villageTown') ?? '').trim() || null;
  const mahaOnlineId = String(formData.get('mahaOnlineId') ?? '').trim() || null;
  const upiVpa = String(formData.get('upiVpa') ?? '').trim() || null;
  const avatarFile = formData.get('avatar');
  const upiQrFile = formData.get('upiQrFile');

  if (!name || name.length < 2) {
    redirect('/dashboard/profile?status=error&message=Name+must+be+at+least+2+characters+long');
  }

  if (!dobRaw) {
    redirect('/dashboard/profile?status=error&message=Date+of+Birth+is+required');
  }

  const dob = new Date(dobRaw);
  if (Number.isNaN(dob.getTime())) {
    redirect('/dashboard/profile?status=error&message=Invalid+Date+of+Birth');
  }

  if (!district) {
    redirect('/dashboard/profile?status=error&message=District+is+required');
  }

  let avatarUrl = user.avatarUrl ?? null;
  let upiQrUrl = (user as { upiQrUrl?: string | null }).upiQrUrl ?? null;

  if (avatarFile && isUploadedFile(avatarFile)) {
    await validateDocumentFiles(
      {
        id: 'avatar_upload',
        name: 'Profile image',
        allowMultiple: false,
        acceptedTypes: ['image/jpeg', 'image/png', 'image/webp'],
        maxFiles: 1,
      },
      [avatarFile],
      (message) => redirect(`/dashboard/profile?status=error&message=${encodeURIComponent(message.replace(/\+/g, ' '))}`),
    );
    try {
      avatarUrl = await persistAvatarFile(user.id, avatarFile);
    } catch (error) {
      const msg = error instanceof Error ? error.message : 'Failed to save avatar';
      redirect(`/dashboard/profile?status=error&message=${encodeURIComponent(msg)}`);
    }
  }

  if (upiQrFile && isUploadedFile(upiQrFile)) {
    await validateDocumentFiles(
      {
        id: 'upi_qr_upload',
        name: 'Shop UPI QR Code',
        allowMultiple: false,
        acceptedTypes: ['image/jpeg', 'image/png', 'image/webp'],
        maxFiles: 1,
      },
      [upiQrFile],
      (message) => redirect(`/dashboard/profile?status=error&message=${encodeURIComponent(message.replace(/\+/g, ' '))}`),
    );
    try {
      upiQrUrl = await persistAvatarFile(user.id, upiQrFile);
    } catch (error) {
      const msg = error instanceof Error ? error.message : 'Failed to save UPI QR image';
      redirect(`/dashboard/profile?status=error&message=${encodeURIComponent(msg)}`);
    }
  }

  try {
    await prisma.user.update({
      where: {
        id: user.id,
      },
      data: {
        name,
        dob,
        district,
        taluka,
        villageTown,
        mahaOnlineId,
        avatarUrl,
        upiVpa,
        upiQrUrl,
      },
    });

    const claims: SessionClaims = {
      sub: user.id,
      email: user.email,
      name: name,
      role: user.role,
      onboarded: user.onboarded,
    };
    const token = await encodeAuthToken(claims);
    const cookieStore = await cookies();
    cookieStore.set(getSessionCookieConfig(token));
  } catch (error) {
    const message = error instanceof Error ? error.message : 'Unable to update profile';
    redirect(`/dashboard/profile?status=error&message=${encodeURIComponent(message)}`);
  }

  redirect('/dashboard/profile?status=success&message=Profile+updated+successfully');
}

export async function applyUserProfileThemeAction(formData: FormData) {
  const { applyUserTheme } = await import('@/lib/theme');
  const user = await getCurrentUser();

  if (!user) {
    redirect('/login');
  }

  const themeId = formData.get('themeId') ? String(formData.get('themeId')).trim() : null;
  const targetThemeId = themeId === 'system-default' || !themeId ? null : themeId;

  try {
    await applyUserTheme(user.id, targetThemeId);
  } catch (error) {
    const msg = error instanceof Error ? error.message : 'Unable to apply theme';
    redirect(`/dashboard/profile?status=error&message=${encodeURIComponent(msg)}`);
  }

  redirect('/dashboard/profile?status=success&message=Portal+theme+applied+successfully');
}

