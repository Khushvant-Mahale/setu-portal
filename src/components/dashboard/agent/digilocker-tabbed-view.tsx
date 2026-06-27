'use client';

import type { CustomerDocumentType } from '@prisma/client';
import { useState } from 'react';
import { SubmitButton } from '@/components/dashboard/submit-button';
import { CUSTOMER_DOCUMENT_TYPES } from '@/lib/agent-mvp-modules';

type CustomerDocument = {
  id: string;
  documentType: string;
  customType?: string | null;
  fileName: string;
  fileSize: number;
  note?: string | null;
  createdAt: Date;
};

type SelectedCustomer = {
  id: string;
  name: string;
  mobile: string;
  email?: string | null;
  customerDocuments: CustomerDocument[];
};

type DigiLockerTabbedViewProps = {
  selectedCustomer: SelectedCustomer;
  customerDocumentTypes: Array<{ value: string; label: string }>;
  uploadAction: (formData: FormData) => Promise<void>;
};

function formatFileSize(bytes: number) {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}

function formatDateTime(date: Date | string) {
  if (!date) return '-';
  return new Intl.DateTimeFormat('en-IN', { dateStyle: 'medium', timeStyle: 'short' }).format(new Date(date));
}

function getTypeLabel(type: CustomerDocumentType, customType?: string | null) {
  if (type === 'OTHER' && customType) {
    return customType;
  }
  return CUSTOMER_DOCUMENT_TYPES.find((item) => item.value === type)?.label ?? type;
}

export function DigiLockerTabbedView({
  selectedCustomer,
  customerDocumentTypes,
  uploadAction,
}: DigiLockerTabbedViewProps) {
  const [activeTab, setActiveTab] = useState<'documents' | 'upload'>('documents');

  return (
    <div className="space-y-4">
      {/* Customer Header Summary */}
      <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm flex flex-wrap items-center justify-between gap-4">
        <div>
          <p className="text-xs font-semibold uppercase tracking-[0.16em] text-[#0b3b82]">Active Customer Vault</p>
          <h4 className="mt-1 text-xl font-semibold text-slate-950">{selectedCustomer.name}</h4>
          <p className="mt-1 text-sm text-slate-600">
            📱 {selectedCustomer.mobile} {selectedCustomer.email ? `| ✉️ ${selectedCustomer.email}` : ''}
          </p>
        </div>
        <div className="flex gap-2">
          <button
            onClick={() => setActiveTab('documents')}
            className={`rounded-xl px-4 py-2 text-xs font-semibold transition ${
              activeTab === 'documents'
                ? 'bg-[#0b3b82] text-white shadow-sm'
                : 'border border-slate-300 bg-white text-slate-700 hover:bg-slate-50'
            }`}
          >
            📂 Vault Documents ({selectedCustomer.customerDocuments.length})
          </button>
          <button
            onClick={() => setActiveTab('upload')}
            className={`rounded-xl px-4 py-2 text-xs font-semibold transition ${
              activeTab === 'upload'
                ? 'bg-[#0b3b82] text-white shadow-sm'
                : 'border border-slate-300 bg-white text-slate-700 hover:bg-slate-50'
            }`}
          >
            📤 Upload Document
          </button>
        </div>
      </section>

      {/* Tab Contents */}
      {activeTab === 'documents' ? (
        <section className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
          <div className="border-b border-slate-200 px-5 py-4 flex items-center justify-between">
            <h4 className="text-lg font-semibold text-slate-950">Customer Document Library</h4>
            <span className="text-xs font-medium text-slate-500">Total: {selectedCustomer.customerDocuments.length} files</span>
          </div>
          <div className="divide-y divide-slate-100">
            {selectedCustomer.customerDocuments.length === 0 ? (
              <div className="p-8 text-center text-slate-500 text-sm">
                <p>📂 No reusable documents uploaded in this folder yet.</p>
                <button
                  onClick={() => setActiveTab('upload')}
                  className="mt-3 inline-block rounded-xl bg-sky-50 px-4 py-2 text-xs font-semibold text-sky-700 hover:bg-sky-100"
                >
                  + Upload First Document
                </button>
              </div>
            ) : (
              selectedCustomer.customerDocuments.map((document) => (
                <div key={document.id} className="flex flex-wrap items-center justify-between gap-3 px-5 py-4 text-sm hover:bg-slate-50/50 transition">
                  <div>
                    <p className="font-semibold text-slate-950">{getTypeLabel(document.documentType as CustomerDocumentType, document.customType)}</p>
                    <p className="mt-1 text-xs text-slate-600">
                      📄 {document.fileName} | ⚖️ {formatFileSize(document.fileSize)} | 🕒 {formatDateTime(document.createdAt)}
                    </p>
                    {document.note ? <p className="mt-1 text-xs text-slate-500 italic">&quot;{document.note}&quot;</p> : null}
                  </div>
                  <a
                    href={`/api/customer-documents/${document.id}`}
                    target="_blank"
                    rel="noreferrer"
                    className="rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-xs font-semibold text-[#0b3b82] transition hover:bg-slate-50 shadow-sm"
                  >
                    View / Download
                  </a>
                </div>
              ))
            )}
          </div>
        </section>
      ) : (
        <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
          <div className="border-b border-slate-100 pb-3 mb-4">
            <p className="text-xs font-semibold uppercase tracking-[0.16em] text-[#0b3b82]">New Document Handoff</p>
            <h4 className="text-lg font-semibold text-slate-950">Upload File to Vault</h4>
          </div>
          <form action={uploadAction} className="grid gap-4 md:grid-cols-2" encType="multipart/form-data">
            <input type="hidden" name="customerId" value={selectedCustomer.id} />
            <label className="text-xs font-semibold uppercase tracking-[0.08em] text-slate-600">
              Document Type
              <select name="documentType" className="mt-1.5 w-full rounded-xl border border-slate-300 bg-white px-3 py-2.5 text-sm text-slate-900 outline-none focus:border-[#0b3b82]">
                {customerDocumentTypes.map((type) => (
                  <option key={type.value} value={type.value}>
                    {type.label}
                  </option>
                ))}
              </select>
            </label>
            <label className="text-xs font-semibold uppercase tracking-[0.08em] text-slate-600">
              Other Type
              <input name="customType" placeholder="Only if document type is Other" className="mt-1.5 w-full rounded-xl border border-slate-300 bg-white px-3 py-2.5 text-sm text-slate-900 outline-none focus:border-[#0b3b82]" />
            </label>
            <label className="text-xs font-semibold uppercase tracking-[0.08em] text-slate-600 md:col-span-2">
              Select File (PDF / JPEG / PNG)
              <input name="file" type="file" accept="application/pdf,image/jpeg,image/png" required className="mt-1.5 w-full rounded-xl border border-slate-300 bg-white px-3 py-2.5 text-sm text-slate-900 outline-none" />
            </label>
            <label className="text-xs font-semibold uppercase tracking-[0.08em] text-slate-600 md:col-span-2">
              Note / Reference
              <textarea name="note" rows={2} placeholder="Optional notes for this file..." className="mt-1.5 w-full rounded-xl border border-slate-300 bg-white px-3 py-2.5 text-sm text-slate-900 outline-none focus:border-[#0b3b82]" />
            </label>
            <div className="md:col-span-2 flex justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setActiveTab('documents')}
                className="rounded-xl border border-slate-300 bg-white px-4 py-2.5 text-sm font-semibold text-slate-700 hover:bg-slate-50"
              >
                Cancel
              </button>
              <SubmitButton idleLabel="Upload Secure Document" pendingLabel="Uploading..." className="rounded-xl bg-[#0b3b82] px-5 py-2.5 text-sm font-semibold text-white transition hover:bg-[#092f68]" />
            </div>
          </form>
        </section>
      )}
    </div>
  );
}
