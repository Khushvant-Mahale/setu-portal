'use client';

import { useState } from 'react';

type ApplicationDetailsTabbedLayoutProps = {
  formFieldsTab: React.ReactNode;
  documentsTab: React.ReactNode;
  paymentTab?: React.ReactNode;
  timelineTab: React.ReactNode;
};

export function ApplicationDetailsTabbedLayout({
  formFieldsTab,
  documentsTab,
  paymentTab,
  timelineTab,
}: ApplicationDetailsTabbedLayoutProps) {
  const [activeTab, setActiveTab] = useState<'form' | 'documents' | 'payment' | 'timeline'>('form');

  return (
    <div className="space-y-4">
      {/* Sleek Tab Navigation Bar */}
      <nav className="flex flex-wrap items-center gap-2 rounded-2xl border border-slate-200 bg-white p-2 shadow-sm">
        <button
          onClick={() => setActiveTab('form')}
          className={`flex items-center gap-2 rounded-xl px-4 py-2.5 text-xs font-semibold transition ${
            activeTab === 'form'
              ? 'bg-[#0b3b82] text-white shadow-sm'
              : 'text-slate-600 hover:bg-slate-50 hover:text-slate-900'
          }`}
        >
          <span>📄</span> Form Details & Fields
        </button>

        <button
          onClick={() => setActiveTab('documents')}
          className={`flex items-center gap-2 rounded-xl px-4 py-2.5 text-xs font-semibold transition ${
            activeTab === 'documents'
              ? 'bg-[#0b3b82] text-white shadow-sm'
              : 'text-slate-600 hover:bg-slate-50 hover:text-slate-900'
          }`}
        >
          <span>📁</span> Documents & Checklist
        </button>

        {paymentTab ? (
          <button
            onClick={() => setActiveTab('payment')}
            className={`flex items-center gap-2 rounded-xl px-4 py-2.5 text-xs font-semibold transition ${
              activeTab === 'payment'
                ? 'bg-[#0b3b82] text-white shadow-sm'
                : 'text-slate-600 hover:bg-slate-50 hover:text-slate-900'
            }`}
          >
            <span>💳</span> Payment Tracking
          </button>
        ) : null}

        <button
          onClick={() => setActiveTab('timeline')}
          className={`flex items-center gap-2 rounded-xl px-4 py-2.5 text-xs font-semibold transition ${
            activeTab === 'timeline'
              ? 'bg-[#0b3b82] text-white shadow-sm'
              : 'text-slate-600 hover:bg-slate-50 hover:text-slate-900'
          }`}
        >
          <span>⏱️</span> Status Timeline
        </button>
      </nav>

      {/* Dynamic Tab Contents */}
      <div className="transition-all duration-200">
        {activeTab === 'form' && <div className="space-y-4">{formFieldsTab}</div>}
        {activeTab === 'documents' && <div className="space-y-4">{documentsTab}</div>}
        {activeTab === 'payment' && paymentTab && <div className="space-y-4">{paymentTab}</div>}
        {activeTab === 'timeline' && <div className="space-y-4">{timelineTab}</div>}
      </div>
    </div>
  );
}
