import { access, readFile } from 'node:fs/promises';
import { constants as fsConstants } from 'node:fs';
import { NextResponse } from 'next/server';
import { getCurrentUser } from '@/lib/auth';
import { getAuthorizedDocument } from '@/lib/document-access';
import { resolveDocumentAbsolutePath } from '@/lib/document-upload';

type RouteContext = {
  params: Promise<{
    documentId: string;
  }>;
};

function buildDownloadHeaders(fileName: string, mimeType: string, fileSize: number, isAttachment = false) {
  const dispositionType = isAttachment ? 'attachment' : 'inline';
  return {
    'Content-Type': mimeType || 'application/octet-stream',
    'Content-Length': String(fileSize),
    'Content-Disposition': `${dispositionType}; filename="${encodeURIComponent(fileName)}"`,
    'Cache-Control': 'private, no-store, max-age=0',
  };
}

export async function GET(request: Request, context: RouteContext) {
  const user = await getCurrentUser();

  if (!user) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  const { searchParams } = new URL(request.url);
  const isAttachment = searchParams.get('download') === '1' || searchParams.get('download') === 'true';

  const { documentId } = await context.params;
  const document = await getAuthorizedDocument(documentId, user.id, user.role);

  if (!document) {
    return NextResponse.json({ error: 'Document not found' }, { status: 404 });
  }

  const isBypassedRole = user.role === 'ADMIN' || user.role === 'PROCESSOR';
  if (document.isFinalOutput && document.application.currentStatus !== 'COMPLETED' && !isBypassedRole) {
    return NextResponse.json(
      { error: 'Clean document download is locked until delivery is approved and escrow funds are released.' },
      { status: 403 },
    );
  }

  let absolutePath: string;
  try {
    absolutePath = resolveDocumentAbsolutePath(document.fileUrl);
  } catch {
    return NextResponse.json({ error: 'Stored document file not found' }, { status: 404 });
  }

  try {
    await access(absolutePath, fsConstants.R_OK);
  } catch {
    return NextResponse.json({ error: 'Stored document file not found' }, { status: 404 });
  }

  const buffer = await readFile(absolutePath);

  return new NextResponse(buffer, {
    status: 200,
    headers: buildDownloadHeaders(document.fileName, document.mimeType, document.fileSize, isAttachment),
  });
}
