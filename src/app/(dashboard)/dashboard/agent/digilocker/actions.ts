'use server';

import type { CustomerDocumentType } from '@prisma/client';
import { revalidatePath } from 'next/cache';
import { redirect } from 'next/navigation';
import { getCurrentUser } from '@/lib/auth';
import { CUSTOMER_DOCUMENT_TYPES, normalizeOptionalTextInput } from '@/lib/agent-mvp-modules';
import { isUploadedFile, persistUploadFile, validateDocumentFiles } from '@/lib/document-upload';
import { prisma } from '@/lib/prisma';

function redirectWithError(customerId: string | null, message: string): never {
  const params = new URLSearchParams({ error: message });
  if (customerId) {
    params.set('customerId', customerId);
  }
  redirect(`/dashboard/agent/digilocker?${params.toString()}`);
}

async function requireCyberAgent() {
  const user = await getCurrentUser();

  if (!user || user.role !== 'CYBER_AGENT') {
    redirect('/login');
  }

  return user;
}

export async function uploadCustomerFolderDocument(formData: FormData) {
  const user = await requireCyberAgent();
  const customerId = String(formData.get('customerId') ?? '').trim();
  const rawDocumentType = String(formData.get('documentType') ?? '').trim() as CustomerDocumentType;
  const customType = normalizeOptionalTextInput(formData.get('customType'));
  const note = normalizeOptionalTextInput(formData.get('note'));
  const file = formData.get('file');

  if (!customerId) {
    redirectWithError(null, 'Select a customer before uploading a document.');
  }

  const documentType = CUSTOMER_DOCUMENT_TYPES.some((item) => item.value === rawDocumentType) ? rawDocumentType : null;
  if (!documentType) {
    redirectWithError(customerId, 'Select a valid document type.');
  }

  if (!file || !isUploadedFile(file)) {
    redirectWithError(customerId, 'Choose a document file to upload.');
  }

  await validateDocumentFiles(
    {
      id: 'manual_folder_document',
      name: 'Manual folder document',
      allowMultiple: false,
      acceptedTypes: ['application/pdf', 'image/jpeg', 'image/png'],
      maxFiles: 1,
    },
    [file],
    (message) => redirectWithError(customerId, decodeURIComponent(message.replace(/\+/g, ' '))),
  );

  const customer = await prisma.customerProfile.findFirst({
    where: { id: customerId, agentId: user.id },
    select: { id: true },
  });

  if (!customer) {
    redirectWithError(null, 'Customer not found for this agent account.');
  }

  const storedFile = await persistUploadFile(`customer-${customer.id}`, file);

  await prisma.customerDocument.create({
    data: {
      agentId: user.id,
      customerProfileId: customer.id,
      documentType,
      customType: documentType === 'OTHER' ? customType : null,
      note,
      uploadedById: user.id,
      ...storedFile,
    },
  });

  const redirectTab = String(formData.get('redirectTab') ?? '').trim();

  revalidatePath('/dashboard/agent/digilocker');
  revalidatePath(`/dashboard/agent/customers/${customer.id}`);
  if (redirectTab) {
    redirect(`/dashboard/agent/customers/${customer.id}?tab=${redirectTab}`);
  }
  redirect(`/dashboard/agent/digilocker?customerId=${customer.id}`);
}
