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

function getPublicUploadPath(applicationNo: string, fileName: string) {
  const safeApplicationNo = sanitizeFileName(applicationNo);
  const safeFileName = sanitizeFileName(fileName);
  const uniqueName = `${Date.now()}-${randomUUID().slice(0, 8)}-${safeFileName}`;

  return {
    relativeUrl: `uploads/${safeApplicationNo}/${uniqueName}`,
    absolutePath: path.join(process.cwd(), 'storage', 'uploads', safeApplicationNo, uniqueName),
  };
}

export function getErrorMessageForOversizedFile(ruleName: string, file: File) {
  const fileSizeMB = (file.size / (1024 * 1024)).toFixed(2);
  return `File+too+large+for+${encodeURIComponent(ruleName)}:+${encodeURIComponent(file.name)}+(${fileSizeMB}MB,+max+${MAX_UPLOAD_SIZE_MB}MB)`;
}

export function validateDocumentFiles(rule: DocumentRuleLike, files: File[], onError: (message: string) => never) {
  if (!rule.allowMultiple && files.length > 1) {
    onError(`Only+one+file+allowed+for:+${encodeURIComponent(rule.name)}`);
  }

  if (rule.maxFiles && files.length > rule.maxFiles) {
    onError(`Too+many+files+for:+${encodeURIComponent(rule.name)}`);
  }

  for (const file of files) {
    if (rule.acceptedTypes.length > 0 && !rule.acceptedTypes.includes(file.type)) {
      onError(`Invalid+file+type+for:+${encodeURIComponent(rule.name)}`);
    }

    if (file.size > MAX_UPLOAD_SIZE_BYTES) {
      onError(getErrorMessageForOversizedFile(rule.name, file));
    }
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
  if (fileUrl.startsWith('/uploads/')) {
    return path.join(process.cwd(), 'public', fileUrl.replace(/^\//, ''));
  }

  return path.join(process.cwd(), 'storage', fileUrl);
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
