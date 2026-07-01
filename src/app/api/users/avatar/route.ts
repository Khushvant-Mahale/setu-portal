import { access, readFile } from 'node:fs/promises';
import { constants as fsConstants } from 'node:fs';
import { NextResponse } from 'next/server';
import { getCurrentUser } from '@/lib/auth';
import { resolveDocumentAbsolutePath } from '@/lib/document-upload';

const DEFAULT_AVATAR = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="#94a3b8" width="96" height="96"><circle cx="12" cy="8" r="4" fill="#64748b" /><path d="M12 14c-6.1 0-8 4-8 4v2h16v-2s-1.9-4-8-4z" fill="#64748b" /></svg>`;

export async function GET() {
  const user = await getCurrentUser();

  if (!user || !user.avatarUrl) {
    return new NextResponse(DEFAULT_AVATAR, {
      status: 200,
      headers: {
        'Content-Type': 'image/svg+xml',
        'Cache-Control': 'private, no-store, max-age=0',
      },
    });
  }

  let absolutePath: string;
  try {
    absolutePath = resolveDocumentAbsolutePath(user.avatarUrl);
  } catch {
    return new NextResponse(DEFAULT_AVATAR, {
      status: 200,
      headers: {
        'Content-Type': 'image/svg+xml',
        'Cache-Control': 'private, no-store, max-age=0',
      },
    });
  }

  try {
    await access(absolutePath, fsConstants.R_OK);
    const buffer = await readFile(absolutePath);
    
    let mimeType = 'image/jpeg';
    if (user.avatarUrl.endsWith('.png')) {
      mimeType = 'image/png';
    } else if (user.avatarUrl.endsWith('.webp')) {
      mimeType = 'image/webp';
    }

    return new NextResponse(buffer, {
      status: 200,
      headers: {
        'Content-Type': mimeType,
        'Content-Length': String(buffer.byteLength),
        'Cache-Control': 'private, no-store, max-age=0',
      },
    });
  } catch {
    return new NextResponse(DEFAULT_AVATAR, {
      status: 200,
      headers: {
        'Content-Type': 'image/svg+xml',
        'Cache-Control': 'private, no-store, max-age=0',
      },
    });
  }
}
