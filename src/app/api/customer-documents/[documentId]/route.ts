import { constants as fsConstants } from 'node:fs';
import { access, readFile } from 'node:fs/promises';
import { NextResponse } from 'next/server';
import { getCurrentUser } from '@/lib/auth';
import { resolveDocumentAbsolutePath } from '@/lib/document-upload';
import { prisma } from '@/lib/prisma';

type RouteContext = {
  params: Promise<{
    documentId: string;
  }>;
};

function buildDownloadHeaders(fileName: string, mimeType: string, fileSize: number) {
  return {
    'Content-Type': mimeType || 'application/octet-stream',
    'Content-Length': String(fileSize),
    'Content-Disposition': `inline; filename="${encodeURIComponent(fileName)}"`,
    'Cache-Control': 'private, no-store, max-age=0',
  };
}

export async function GET(_request: Request, context: RouteContext) {
  const user = await getCurrentUser();

  if (!user) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  const { documentId } = await context.params;
  const document = await prisma.customerDocument.findUnique({
    where: { id: documentId },
    select: {
      id: true,
      agentId: true,
      fileName: true,
      fileUrl: true,
      mimeType: true,
      fileSize: true,
    },
  });

  if (!document || (user.role !== 'ADMIN' && document.agentId !== user.id)) {
    return NextResponse.json({ error: 'Document not found' }, { status: 404 });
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
    headers: buildDownloadHeaders(document.fileName, document.mimeType, document.fileSize),
  });
}
