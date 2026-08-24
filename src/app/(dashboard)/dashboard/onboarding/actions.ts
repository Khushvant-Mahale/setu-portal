'use server';

import { redirect } from 'next/navigation';
import { prisma } from '@/lib/prisma';
import { getCurrentUser } from '@/lib/auth';
import { isUploadedFile, persistAvatarFile, persistOnboardingDocument } from '@/lib/document-upload';
import { ROLE_HOME_PATH } from '@/lib/rbac';

const ACCEPTED_DOC_TYPES = ['image/jpeg', 'image/png', 'image/webp', 'application/pdf'];
const MAX_DOC_SIZE = 5 * 1024 * 1024; // 5MB

const REQUIRED_DOCS = [
  { key: 'aadhaar', label: 'Aadhaar Card', docType: 'AADHAAR_CARD' },
  { key: 'pan', label: 'PAN Card', docType: 'PAN_CARD' },
  { key: 'police_clearance', label: 'Police Clearance Certificate', docType: 'POLICE_CLEARANCE' },
  { key: 'company_agreement', label: 'Company Agreement / Stamp', docType: 'COMPANY_AGREEMENT' },
  { key: 'affidavit', label: 'General Affidavit', docType: 'GENERAL_AFFIDAVIT' },
] as const;

function encodeError(msg: string) {
  return `/dashboard/onboarding?error=${encodeURIComponent(msg)}`;
}

export async function submitOnboarding(formData: FormData) {
  const user = await getCurrentUser();

  if (!user || (user.role !== 'CYBER_AGENT' && user.role !== 'PROCESSOR')) {
    redirect('/login');
  }

  if (user.onboarded) {
    redirect(ROLE_HOME_PATH[user.role]);
  }

  // ── Validate text fields ──────────────────────────────────────────────────
  const name = String(formData.get('name') ?? '').trim();
  const dobRaw = String(formData.get('dob') ?? '').trim();
  const district = String(formData.get('district') ?? '').trim();
  const taluka = String(formData.get('taluka') ?? '').trim();
  const villageTown = String(formData.get('villageTown') ?? '').trim();
  const mahaOnlineId = String(formData.get('mahaOnlineId') ?? '').trim();
  const termsAccepted = formData.get('termsAccepted') === 'on' || formData.get('termsAccepted') === 'true';
  const avatarFile = formData.get('avatar');

  if (!name || name.length < 2) {
    redirect(encodeError('Name must be at least 2 characters long.'));
  }

  if (!dobRaw) {
    redirect(encodeError('Date of Birth is required.'));
  }

  const dob = new Date(dobRaw);
  if (Number.isNaN(dob.getTime())) {
    redirect(encodeError('Invalid Date of Birth.'));
  }

  if (!district) {
    redirect(encodeError('District is required.'));
  }

  if (!taluka) {
    redirect(encodeError('Taluka is required.'));
  }

  if (!villageTown) {
    redirect(encodeError('Village / City is required.'));
  }

  if (!mahaOnlineId) {
    redirect(encodeError('MahaOnline ID or CSC ID is required.'));
  }

  if (!termsAccepted) {
    redirect(encodeError('You must accept the Terms and Conditions.'));
  }

  // ── Validate avatar ───────────────────────────────────────────────────────
  if (!avatarFile || !isUploadedFile(avatarFile)) {
    redirect(encodeError('Profile picture is required.'));
  }

  if (!['image/jpeg', 'image/png', 'image/webp'].includes(avatarFile.type)) {
    redirect(encodeError('Profile picture must be a JPEG, PNG, or WEBP image.'));
  }

  if (avatarFile.size > MAX_DOC_SIZE) {
    redirect(encodeError('Profile picture must be smaller than 5MB.'));
  }

  // ── Validate KYC documents ────────────────────────────────────────────────
  const docFiles: { key: string; label: string; docType: string; file: File }[] = [];

  for (const doc of REQUIRED_DOCS) {
    const rawFile = formData.get(doc.key);
    if (!rawFile || !isUploadedFile(rawFile)) {
      redirect(encodeError(`${doc.label} is required.`));
    }

    const file = rawFile as File;

    if (!ACCEPTED_DOC_TYPES.includes(file.type)) {
      redirect(encodeError(`${doc.label}: Only JPEG, PNG, WEBP, or PDF files are accepted.`));
    }

    if (file.size > MAX_DOC_SIZE) {
      redirect(encodeError(`${doc.label}: File must be smaller than 5MB.`));
    }

    docFiles.push({ key: doc.key, label: doc.label, docType: doc.docType, file });
  }

  // ── Persist files & update DB ─────────────────────────────────────────────
  try {
    // 1. Save avatar
    const avatarUrl = await persistAvatarFile(user.id, avatarFile);

    // 2. Save KYC document files
    const savedDocs: {
      userId: string;
      documentType: string;
      fileName: string;
      fileUrl: string;
      mimeType: string;
      fileSize: number;
    }[] = [];

    for (const doc of docFiles) {
      const fileUrl = await persistOnboardingDocument(user.id, doc.docType, doc.file);
      savedDocs.push({
        userId: user.id,
        documentType: doc.docType,
        fileName: doc.file.name,
        fileUrl,
        mimeType: doc.file.type || 'application/octet-stream',
        fileSize: doc.file.size,
      });
    }

    // 3. Delete any previous onboarding docs (in case of re-submission after rejection)
    await prisma.onboardingDocument.deleteMany({ where: { userId: user.id } });

    // 4. Save all documents in one transaction
    await prisma.onboardingDocument.createMany({ data: savedDocs });

    // 5. Update user record — set PENDING_REVIEW (NOT onboarded yet)
    await prisma.user.update({
      where: { id: user.id },
      data: {
        name,
        dob,
        district,
        taluka,
        villageTown,
        mahaOnlineId,
        avatarUrl,
        termsAccepted: true,
        onboardingStatus: 'PENDING_REVIEW',
        onboardingRejectionNote: null,
        // onboarded stays false until admin approves
      },
    });

    // 6. Notify all admins
    const admins = await prisma.user.findMany({
      where: { role: 'ADMIN', isActive: true },
      select: { id: true },
    });

    if (admins.length > 0) {
      await prisma.notification.createMany({
        data: admins.map((admin) => ({
          userId: admin.id,
          title: 'New Verification Request',
          message: `${name} has submitted their onboarding documents and is awaiting verification.`,
          type: 'ONBOARDING_VERIFICATION',
          href: '/dashboard/admin/verifications',
        })),
      });
    }
  } catch (error) {
    const message = error instanceof Error ? error.message : 'Unable to complete submission. Please try again.';
    redirect(encodeError(message));
  }

  // Reload the page — it will now show the PENDING_REVIEW state
  redirect('/dashboard/onboarding');
}
