import { access, readFile } from 'node:fs/promises';
import { constants as fsConstants } from 'node:fs';
import { NextResponse } from 'next/server';
import { PDFDocument, rgb, degrees } from 'pdf-lib';
import { getCurrentUser } from '@/lib/auth';
import { getAuthorizedDocument } from '@/lib/document-access';
import { resolveDocumentAbsolutePath } from '@/lib/document-upload';

type RouteContext = {
  params: Promise<{
    documentId: string;
  }>;
};

export async function GET(_request: Request, context: RouteContext) {
  const user = await getCurrentUser();
  if (!user) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  const { documentId } = await context.params;
  const document = await getAuthorizedDocument(documentId, user.id, user.role);
  if (!document) {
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

  const fileBuffer = await readFile(absolutePath);

  if (document.mimeType === 'application/pdf') {
    try {
      const pdfDoc = await PDFDocument.load(fileBuffer);
      const pages = pdfDoc.getPages();

      for (const page of pages) {
        const { width, height } = page.getSize();
        const fontSize = Math.max(14, Math.min(width, height) * 0.04);

        page.drawText('PROTECTED PREVIEW - PENDING APPROVAL', {
          x: width * 0.1,
          y: height * 0.5,
          size: fontSize,
          color: rgb(0.85, 0.1, 0.1),
          opacity: 0.5,
          rotate: degrees(45),
        });

        page.drawText('SETU PORTAL - UNAPPROVED ESCROW DELIVERY', {
          x: width * 0.15,
          y: height * 0.3,
          size: fontSize * 0.8,
          color: rgb(0.1, 0.3, 0.8),
          opacity: 0.5,
          rotate: degrees(45),
        });

        page.drawText('NOT FOR OFFICIAL USE - DO NOT ACCEPT', {
          x: width * 0.05,
          y: height * 0.7,
          size: fontSize * 0.75,
          color: rgb(0.8, 0.2, 0.2),
          opacity: 0.4,
          rotate: degrees(45),
        });
      }

      const watermarkedPdfBytes = await pdfDoc.save();

      return new NextResponse(Buffer.from(watermarkedPdfBytes), {
        status: 200,
        headers: {
          'Content-Type': 'application/pdf',
          'Content-Disposition': `inline; filename="preview_${encodeURIComponent(document.fileName)}"`,
          'Cache-Control': 'no-store, max-age=0, must-revalidate',
          'X-Content-Type-Options': 'nosniff',
        },
      });
    } catch (err) {
      console.error('PDF watermarking error:', err);
    }
  }

  return new NextResponse(fileBuffer, {
    status: 200,
    headers: {
      'Content-Type': document.mimeType || 'application/octet-stream',
      'Content-Disposition': `inline; filename="preview_${encodeURIComponent(document.fileName)}"`,
      'Cache-Control': 'no-store, max-age=0, must-revalidate',
      'X-Content-Type-Options': 'nosniff',
    },
  });
}
