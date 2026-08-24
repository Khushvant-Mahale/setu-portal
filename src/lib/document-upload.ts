import { randomUUID } from 'node:crypto';
import { mkdir, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { MAX_UPLOAD_SIZE_BYTES, MAX_UPLOAD_SIZE_MB } from '@/lib/upload-constants';

type DocumentRuleLike = {
  id: string;
  name: string;
  allowMultiple: boolean;
  acceptedTypes: string[];
  maxFiles: number | null;
};

export function isUploadedFile(value: FormDataEntryValue): value is File {
  if (!value || typeof value !== 'object') {
    return false;
  }

  const candidate = value as {
    arrayBuffer?: unknown;
    name?: unknown;
    size?: unknown;
    type?: unknown;
  };

  return (
    typeof candidate.arrayBuffer === 'function' &&
    typeof candidate.name === 'string' &&
    typeof candidate.size === 'number' &&
    candidate.size > 0
  );
}

function sanitizeFileName(value: string) {
  return value.replace(/[^a-zA-Z0-9._-]/g, '_');
}

function normalizeUploadPath(fileUrl: string) {
  return fileUrl.replace(/^\/+/, '').replace(/\\/g, '/');
}

function getPublicUploadPath(applicationNo: string, fileName: string) {
  const safeApplicationNo = sanitizeFileName(applicationNo);
  const safeFileName = sanitizeFileName(fileName);
  const uniqueName = `${Date.now()}-${randomUUID().slice(0, 8)}-${safeFileName}`;

  return {
    relativeUrl: `uploads/${safeApplicationNo}/${uniqueName}`,
    absolutePath: path.join(process.cwd(), 'storage', 'uploads', safeApplicationNo, uniqueName),
  };
}

async function sniffFileMimeType(file: File) {
  const header = new Uint8Array(await file.slice(0, 16).arrayBuffer());

  if (header.length >= 5 && String.fromCharCode(...header.slice(0, 5)) === '%PDF-') {
    return 'application/pdf';
  }

  if (
    header.length >= 8 &&
    header[0] === 0x89 &&
    header[1] === 0x50 &&
    header[2] === 0x4e &&
    header[3] === 0x47 &&
    header[4] === 0x0d &&
    header[5] === 0x0a &&
    header[6] === 0x1a &&
    header[7] === 0x0a
  ) {
    return 'image/png';
  }

  if (header.length >= 3 && header[0] === 0xff && header[1] === 0xd8 && header[2] === 0xff) {
    return 'image/jpeg';
  }

  if (
    header.length >= 12 &&
    String.fromCharCode(...header.slice(0, 4)) === 'RIFF' &&
    String.fromCharCode(...header.slice(8, 12)) === 'WEBP'
  ) {
    return 'image/webp';
  }

  return null;
}

export async function assertUploadedFileMatchesAcceptedTypes(
  rule: DocumentRuleLike,
  file: File,
  onError: (message: string) => never,
) {
  if (rule.acceptedTypes.length > 0 && !rule.acceptedTypes.includes(file.type)) {
    onError(`Invalid+file+type+for:+${encodeURIComponent(rule.name)}`);
  }

  if (file.size > MAX_UPLOAD_SIZE_BYTES) {
    onError(getErrorMessageForOversizedFile(rule.name, file));
  }

  const detectedType = await sniffFileMimeType(file);
  if (!detectedType) {
    onError(`Unable+to+verify+file+contents+for:+${encodeURIComponent(rule.name)}`);
  }

  if (rule.acceptedTypes.length > 0 && !rule.acceptedTypes.includes(detectedType)) {
    onError(`File+contents+do+not+match+the+allowed+type+for:+${encodeURIComponent(rule.name)}`);
  }
}

export function getErrorMessageForOversizedFile(ruleName: string, file: File) {
  const fileSizeMB = (file.size / (1024 * 1024)).toFixed(2);
  return `File+too+large+for+${encodeURIComponent(ruleName)}:+${encodeURIComponent(file.name)}+(${fileSizeMB}MB,+max+${MAX_UPLOAD_SIZE_MB}MB)`;
}

export async function validateDocumentFiles(rule: DocumentRuleLike, files: File[], onError: (message: string) => never) {
  if (!rule.allowMultiple && files.length > 1) {
    onError(`Only+one+file+allowed+for:+${encodeURIComponent(rule.name)}`);
  }

  if (rule.maxFiles && files.length > rule.maxFiles) {
    onError(`Too+many+files+for:+${encodeURIComponent(rule.name)}`);
  }

  for (const file of files) {
    await assertUploadedFileMatchesAcceptedTypes(rule, file, onError);
  }
}

export async function persistUploadFile(applicationNo: string, file: File) {
  const { absolutePath, relativeUrl } = getPublicUploadPath(applicationNo, file.name);
  await mkdir(path.dirname(absolutePath), { recursive: true });
  const buffer = Buffer.from(await file.arrayBuffer());
  await writeFile(absolutePath, buffer);

  return {
    fileName: file.name,
    fileUrl: relativeUrl,
    mimeType: file.type || 'application/octet-stream',
    fileSize: file.size,
  };
}

export function resolveDocumentAbsolutePath(fileUrl: string) {
  const normalizedFileUrl = normalizeUploadPath(fileUrl);
  const storageRoot = path.resolve(process.cwd(), 'storage');
  const absolutePath = path.resolve(storageRoot, normalizedFileUrl);

  if (!absolutePath.startsWith(storageRoot)) {
    throw new Error('Invalid document path.');
  }

  return absolutePath;
}

export async function persistAvatarFile(userId: string, file: File) {
  const uniqueName = `${Date.now()}-${randomUUID().slice(0, 8)}-${sanitizeFileName(file.name)}`;
  const relativeUrl = `uploads/avatars/${userId}/${uniqueName}`;
  const absolutePath = path.join(process.cwd(), 'storage', 'uploads', 'avatars', userId, uniqueName);
  
  await mkdir(path.dirname(absolutePath), { recursive: true });
  const buffer = Buffer.from(await file.arrayBuffer());
  await writeFile(absolutePath, buffer);
  
  return relativeUrl;
}

export async function persistOnboardingDocument(userId: string, docType: string, file: File) {
  const uniqueName = `${Date.now()}-${randomUUID().slice(0, 8)}-${sanitizeFileName(file.name)}`;
  const relativeUrl = `uploads/onboarding/${userId}/${docType}/${uniqueName}`;
  const absolutePath = path.join(process.cwd(), 'storage', relativeUrl);
  await mkdir(path.dirname(absolutePath), { recursive: true });
  const buffer = Buffer.from(await file.arrayBuffer());
  await writeFile(absolutePath, buffer);
  return relativeUrl;
}
