'use client';

import { useEffect } from 'react';

function getDocumentDownloadHref(documentId: string) {
  return `/api/documents/${documentId}`;
}

function getDocumentPreviewHref(documentId: string) {
  return `/api/documents/${documentId}/preview`;
}

type DocumentPreviewModalProps = {
  isOpen: boolean;
  onClose: () => void;
  documentId: string | null;
  fileName: string | null;
  isApproved: boolean;
};

export function DocumentPreviewModal({ isOpen, onClose, documentId, fileName, isApproved }: DocumentPreviewModalProps) {
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (!isOpen) return;
      if (e.key === 'Escape') {
        onClose();
      }
      if ((e.ctrlKey || e.metaKey) && (e.key === 's' || e.key === 'p')) {
        e.preventDefault();
        alert('Downloading or printing unapproved deliverables is restricted during review.');
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isOpen, onClose]);

  if (!isOpen || !documentId) return null;

  const rawSrc = isApproved ? getDocumentDownloadHref(documentId) : getDocumentPreviewHref(documentId);
  const previewSrc = isApproved ? rawSrc : `${rawSrc}#toolbar=0&navpanes=0&scrollbar=1`;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/85 p-4 backdrop-blur-md animate-in fade-in duration-200">
      <div
        className="flex h-[92vh] w-full max-w-5xl flex-col rounded-2xl bg-slate-900 border border-slate-700 shadow-2xl overflow-hidden"
        onContextMenu={(e) => e.preventDefault()}
      >
        <header className="flex items-center justify-between border-b border-slate-800 bg-slate-900 px-6 py-4 z-30">
          <div className="flex items-center space-x-3">
            <span className={`inline-flex items-center rounded-md px-2.5 py-1 text-xs font-bold uppercase tracking-wider ${isApproved ? 'bg-emerald-500/20 text-emerald-300 border border-emerald-500/30' : 'bg-amber-500/20 text-amber-300 border border-amber-500/30'}`}>
              {isApproved ? 'Official Document' : '🔒 Watermarked Preview'}
            </span>
            <div>
              <h3 className="text-base font-semibold text-slate-100">{fileName ?? 'Document Deliverable'}</h3>
              {!isApproved ? (
                <p className="text-xs text-slate-400">Escrow Protected Preview — Direct download unlocks after approval</p>
              ) : (
                <p className="text-xs text-emerald-400">Approved Deliverable — Full access unlocked</p>
              )}
            </div>
          </div>
          <button
            onClick={onClose}
            className="rounded-lg bg-slate-800 px-3.5 py-1.5 text-xs font-semibold text-slate-300 transition hover:bg-slate-700 hover:text-white"
          >
            ✕ Close
          </button>
        </header>

        <div className="relative flex-1 bg-slate-950 select-none overflow-hidden">
          {!isApproved ? (
            <div
              className="absolute top-0 left-0 right-0 h-14 z-20 bg-transparent pointer-events-auto cursor-not-allowed"
              title="Toolbar actions disabled during escrow review"
              onClick={(e) => e.stopPropagation()}
            />
          ) : null}
          <iframe
            src={previewSrc}
            className="h-full w-full border-none"
            title="Document Deliverable Preview"
          />
        </div>
      </div>
    </div>
  );
}
