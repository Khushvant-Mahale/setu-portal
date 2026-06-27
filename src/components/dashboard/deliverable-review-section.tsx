'use client';

import { useState } from 'react';
import { DocumentPreviewModal } from '@/components/dashboard/document-preview-modal';

type DocumentItem = {
  id: string;
  fileName: string;
  createdAt: string | Date;
};

type DeliverableReviewSectionProps = {
  applicationNo: string;
  documents: DocumentItem[];
  isCompleted: boolean;
  approveAction: (formData: FormData) => Promise<void>;
  revisionAction: (formData: FormData) => Promise<void>;
  fileIssueAction: (formData: FormData) => Promise<void>;
};

export function DeliverableReviewSection({
  applicationNo,
  documents,
  isCompleted,
  approveAction,
  revisionAction,
  fileIssueAction,
}: DeliverableReviewSectionProps) {
  const [activePreviewDoc, setActivePreviewDoc] = useState<{ id: string; name: string } | null>(null);
  const [isAccordionOpen, setIsAccordionOpen] = useState(false);
  const [activeTab, setActiveTab] = useState<'revision' | 'issue'>('revision');

  const formatDateTime = (date: string | Date) => {
    return new Date(date).toLocaleString('en-IN', {
      day: '2-digit',
      month: 'short',
      year: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
    });
  };

  return (
    <section className="rounded-2xl border border-sky-300 bg-sky-50/70 p-5 text-slate-900 space-y-5 shadow-sm">
      <header className="flex flex-wrap items-center justify-between gap-2 border-b border-sky-200 pb-4">
        <div>
          <p className="text-xs uppercase tracking-[0.16em] font-bold text-sky-700">Deliverable Ready for Review</p>
          <h4 className="mt-1 text-xl font-bold text-slate-900">Document Uploaded by Processor</h4>
          <p className="mt-1 text-sm text-slate-600">
            Preview the work directly inside the portal. Escrow funds remain safely locked until you inspect and approve.
          </p>
        </div>
      </header>

      {documents.length > 0 ? (
        <div className="rounded-xl border border-sky-200 bg-white p-4 space-y-3">
          <p className="text-xs font-semibold uppercase tracking-[0.08em] text-sky-800">Delivered Output Files</p>
          <ul className="space-y-2.5">
            {documents.map((doc) => (
              <li key={doc.id} className="flex flex-wrap items-center justify-between gap-3 rounded-lg border border-slate-200 bg-slate-50 p-3.5 text-sm transition hover:border-sky-300">
                <div className="flex items-center space-x-3">
                  <div className="rounded-lg bg-sky-100 p-2 text-sky-700">📄</div>
                  <div>
                    <p className="font-semibold text-slate-900">{doc.fileName}</p>
                    <p className="text-xs text-slate-500">Uploaded on {formatDateTime(doc.createdAt)}</p>
                  </div>
                </div>
                <button
                  onClick={() => setActivePreviewDoc({ id: doc.id, name: doc.fileName })}
                  className="rounded-lg bg-sky-700 px-3.5 py-2 text-xs font-bold text-white shadow-sm transition hover:bg-sky-800 flex items-center space-x-1.5"
                >
                  <span>👁️</span>
                  <span>Preview Document</span>
                </button>
              </li>
            ))}
          </ul>
        </div>
      ) : null}

      <div className="pt-2">
        <form action={approveAction} className="rounded-xl border border-emerald-300 bg-emerald-50/90 p-4 space-y-3 shadow-sm">
          <input type="hidden" name="applicationNo" value={applicationNo} />
          <div>
            <p className="text-sm font-bold text-emerald-950">Approve Delivery & Release Escrow Funds</p>
            <p className="mt-1 text-xs text-emerald-800">Confirms deliverable accuracy, unlocks clean official downloads, and credits worker earnings to the processor.</p>
          </div>
          <button type="submit" className="w-full sm:w-auto rounded-xl bg-emerald-600 px-6 py-3 text-sm font-bold text-white transition hover:bg-emerald-700 shadow-md flex items-center justify-center space-x-2">
            <span>✓</span>
            <span>Approve & Release Funds</span>
          </button>
        </form>
      </div>

      <div className="rounded-xl border border-slate-300 bg-white overflow-hidden shadow-sm">
        <button
          onClick={() => setIsAccordionOpen(!isAccordionOpen)}
          className="w-full flex items-center justify-between p-4 bg-slate-100/80 hover:bg-slate-200/80 transition text-left"
        >
          <div className="flex items-center space-x-2">
            <span className="text-amber-600 font-bold">⚠️</span>
            <span className="text-sm font-bold text-slate-800">Need Changes or Have an Issue? (Click to expand options)</span>
          </div>
          <span className="text-slate-500 text-sm font-bold">{isAccordionOpen ? '▲ Hide' : '▼ Expand Options'}</span>
        </button>

        {isAccordionOpen ? (
          <div className="p-4 bg-slate-50 border-t border-slate-200 space-y-4 animate-in fade-in duration-150">
            <div className="flex border-b border-slate-200">
              <button
                onClick={() => setActiveTab('revision')}
                className={`px-4 py-2 text-xs font-bold border-b-2 transition ${activeTab === 'revision' ? 'border-amber-600 text-amber-900 bg-amber-50/50' : 'border-transparent text-slate-500 hover:text-slate-800'}`}
              >
                ↺ Request Processor Revision
              </button>
              <button
                onClick={() => setActiveTab('issue')}
                className={`px-4 py-2 text-xs font-bold border-b-2 transition ${activeTab === 'issue' ? 'border-rose-600 text-rose-900 bg-rose-50/50' : 'border-transparent text-slate-500 hover:text-slate-800'}`}
              >
                🚨 File Issue (Admin Dispute)
              </button>
            </div>

            {activeTab === 'revision' ? (
              <form action={revisionAction} className="rounded-xl border border-amber-300 bg-amber-50 p-4 space-y-3">
                <input type="hidden" name="applicationNo" value={applicationNo} />
                <div>
                  <p className="text-xs font-bold text-amber-900 uppercase tracking-wider">Request Minor Revision from Processor</p>
                  <p className="mt-1 text-xs text-amber-800">Send notes directly to the processor to correct typos or missing attachments. Escrow funds stay safely locked.</p>
                </div>
                <textarea
                  name="reason"
                  required
                  minLength={5}
                  rows={3}
                  placeholder="Explain exactly what needs correction by the processor..."
                  className="w-full rounded-lg border border-amber-300 bg-white p-3 text-xs text-slate-900 outline-none focus:border-amber-600"
                />
                <button type="submit" className="rounded-lg bg-amber-600 px-4 py-2.5 text-xs font-bold text-white transition hover:bg-amber-700 shadow-sm">
                  ↺ Submit Revision Request
                </button>
              </form>
            ) : (
              <form action={fileIssueAction} className="rounded-xl border border-rose-300 bg-rose-50 p-4 space-y-3">
                <input type="hidden" name="applicationNo" value={applicationNo} />
                <div>
                  <p className="text-xs font-bold text-rose-900 uppercase tracking-wider">File Official Dispute / Issue for Admin Arbitration</p>
                  <p className="mt-1 text-xs text-rose-800">Use this for serious problems (e.g. wrong document, fake certificate, uncooperative worker). An admin will arbitrate and refund your wallet if justified.</p>
                </div>
                <div>
                  <label className="block text-xs font-semibold text-rose-900 mb-1">Select Issue Category</label>
                  <select
                    name="category"
                    required
                    className="w-full rounded-lg border border-rose-300 bg-white px-3 py-2 text-xs text-slate-900 outline-none focus:border-rose-600 font-semibold"
                  >
                    <option value="">-- Choose reason --</option>
                    <option value="Wrong Document Uploaded">Wrong Document Uploaded</option>
                    <option value="Incorrect Applicant Details in Output">Incorrect Applicant Details in Output</option>
                    <option value="Invalid / Corrupted File">Invalid / Corrupted File</option>
                    <option value="Processor Refusing Corrections">Processor Refusing Corrections</option>
                    <option value="Suspected Fraud or Fake Document">Suspected Fraud or Fake Document</option>
                    <option value="Other Severe Issue">Other Severe Issue</option>
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-semibold text-rose-900 mb-1">Detailed Explanation</label>
                  <textarea
                    name="details"
                    required
                    minLength={5}
                    rows={3}
                    placeholder="Provide full evidence and context for the platform administrator..."
                    className="w-full rounded-lg border border-rose-300 bg-white p-3 text-xs text-slate-900 outline-none focus:border-rose-600"
                  />
                </div>
                <button type="submit" className="rounded-lg bg-rose-600 px-4 py-2.5 text-xs font-bold text-white transition hover:bg-rose-700 shadow-md flex items-center space-x-1">
                  <span>🚨</span>
                  <span>File Issue</span>
                </button>
              </form>
            )}
          </div>
        ) : null}
      </div>

      <DocumentPreviewModal
        isOpen={Boolean(activePreviewDoc)}
        onClose={() => setActivePreviewDoc(null)}
        documentId={activePreviewDoc?.id ?? null}
        fileName={activePreviewDoc?.name ?? null}
        isApproved={isCompleted}
      />
    </section>
  );
}
