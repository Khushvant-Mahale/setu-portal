'use client';

import { useState } from 'react';
import { DocumentPreviewModal } from '@/components/dashboard/document-preview-modal';

type DocumentItem = {
  id: string;
  fileName: string;
  createdAt: string | Date;
  uploadedBy: {
    name: string;
  };
};

type AdminDeliverableReviewSectionProps = {
  documents: DocumentItem[];
};

export function AdminDeliverableReviewSection({ documents }: AdminDeliverableReviewSectionProps) {
  const [activePreviewDoc, setActivePreviewDoc] = useState<{ id: string; name: string } | null>(null);

  const formatDateTime = (date: string | Date) => {
    return new Date(date).toLocaleString('en-IN', {
      day: '2-digit',
      month: 'short',
      year: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
    });
  };

  if (documents.length === 0) return null;

  return (
    <section className="rounded-2xl border border-sky-300 bg-sky-50/70 p-5 text-slate-900 space-y-4 shadow-sm">
      <header className="flex flex-wrap items-center justify-between gap-2 border-b border-sky-200 pb-3">
        <div>
          <p className="text-xs uppercase tracking-[0.16em] font-bold text-sky-700">Processor Deliverables for Review</p>
          <h4 className="mt-1 text-lg font-bold text-slate-900">Output Document(s) Uploaded by Processor</h4>
          <p className="mt-1 text-xs text-slate-600">
            Review the delivered output files uploaded by the processor before finalizing the application status or resolving disputes.
          </p>
        </div>
      </header>

      <ul className="space-y-2.5">
        {documents.map((doc) => (
          <li key={doc.id} className="flex flex-wrap items-center justify-between gap-3 rounded-lg border border-slate-200 bg-white p-3.5 text-sm transition hover:border-sky-300 shadow-sm">
            <div className="flex items-center space-x-3">
              <div className="rounded-lg bg-sky-100 p-2 text-sky-700 font-bold">📄</div>
              <div>
                <p className="font-semibold text-slate-900">{doc.fileName}</p>
                <p className="text-xs text-slate-500">
                  Uploaded on {formatDateTime(doc.createdAt)} by {doc.uploadedBy.name}
                </p>
              </div>
            </div>
            <div className="flex items-center gap-2">
              <button
                onClick={() => setActivePreviewDoc({ id: doc.id, name: doc.fileName })}
                className="rounded-lg bg-sky-700 px-3.5 py-2 text-xs font-bold text-white shadow-sm transition hover:bg-sky-800 flex items-center space-x-1.5"
              >
                <span>👁️</span>
                <span>Preview Document</span>
              </button>
              <a
                href={`/api/documents/${doc.id}`}
                target="_blank"
                rel="noreferrer"
                className="rounded-lg bg-slate-100 hover:bg-slate-200 border border-slate-300 px-3.5 py-2 text-xs font-bold text-slate-700 shadow-sm transition flex items-center space-x-1"
              >
                <span>📥</span>
                <span>Download</span>
              </a>
            </div>
          </li>
        ))}
      </ul>

      <DocumentPreviewModal
        isOpen={Boolean(activePreviewDoc)}
        onClose={() => setActivePreviewDoc(null)}
        documentId={activePreviewDoc?.id ?? null}
        fileName={activePreviewDoc?.name ?? null}
        isApproved={true}
      />
    </section>
  );
}
