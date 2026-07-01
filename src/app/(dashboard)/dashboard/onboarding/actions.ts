'use server';

import { cookies } from 'next/headers';
import { redirect } from 'next/navigation';
import { prisma } from '@/lib/prisma';
import { getCurrentUser, getSessionCookieConfig } from '@/lib/auth';
import { encodeAuthToken, type SessionClaims } from '@/lib/session';
import { isUploadedFile, persistAvatarFile, validateDocumentFiles } from '@/lib/document-upload';
import { ROLE_HOME_PATH } from '@/lib/rbac';

export async function submitOnboarding(formData: FormData) {
  const user = await getCurrentUser();

  if (!user || (user.role !== 'CYBER_AGENT' && user.role !== 'PROCESSOR')) {
    redirect('/login');
  }

  // Handle legacy users who are already onboarded in the database but have an old token
  if (user.onboarded) {
    const claims: SessionClaims = {
      sub: user.id,
      email: user.email,
      name: user.name,
      role: user.role,
      onboarded: true,
    };
    const token = await encodeAuthToken(claims);
    const cookieStore = await cookies();
    cookieStore.set(getSessionCookieConfig(token));
    redirect(ROLE_HOME_PATH[user.role]);
  }

  const name = String(formData.get('name') ?? '').trim();
  const dobRaw = String(formData.get('dob') ?? '').trim();
  const district = String(formData.get('district') ?? '').trim();
  const termsAccepted = formData.get('termsAccepted') === 'on' || formData.get('termsAccepted') === 'true';
  const avatarFile = formData.get('avatar');

  if (!name || name.length < 2) {
    redirect('/dashboard/onboarding?error=Name+must+be+at+least+2+characters+long');
  }

  if (!dobRaw) {
    redirect('/dashboard/onboarding?error=Date+of+Birth+is+required');
  }

  const dob = new Date(dobRaw);
  if (Number.isNaN(dob.getTime())) {
    redirect('/dashboard/onboarding?error=Invalid+Date+of+Birth');
  }

  if (!district) {
    redirect('/dashboard/onboarding?error=District+is+required');
  }

  if (!termsAccepted) {
    redirect('/dashboard/onboarding?error=You+must+accept+the+Terms+and+Conditions');
  }

  if (!avatarFile || !isUploadedFile(avatarFile)) {
    redirect('/dashboard/onboarding?error=Profile+image+is+required');
  }

  await validateDocumentFiles(
    {
      id: 'avatar_upload',
      name: 'Profile image',
      allowMultiple: false,
      acceptedTypes: ['image/jpeg', 'image/png', 'image/webp'],
      maxFiles: 1,
    },
    [avatarFile],
    (message) => redirect(`/dashboard/onboarding?error=${encodeURIComponent(message.replace(/\+/g, ' '))}`),
  );

  try {
    // 1. Persist the avatar file
    const avatarUrl = await persistAvatarFile(user.id, avatarFile);

    // 2. Update user in the database
    await prisma.user.update({
      where: {
        id: user.id,
      },
      data: {
        name,
        dob,
        district,
        avatarUrl,
        termsAccepted: true,
        onboarded: true,
      },
    });

    // 3. Issue and set the updated session cookie
    const claims: SessionClaims = {
      sub: user.id,
      email: user.email,
      name: name,
      role: user.role,
      onboarded: true,
    };
    const token = await encodeAuthToken(claims);
    const cookieStore = await cookies();
    cookieStore.set(getSessionCookieConfig(token));
  } catch (error) {
    const message = error instanceof Error ? error.message : 'Unable to complete verification';
    redirect(`/dashboard/onboarding?error=${encodeURIComponent(message)}`);
  }

  redirect(ROLE_HOME_PATH[user.role]);
}
