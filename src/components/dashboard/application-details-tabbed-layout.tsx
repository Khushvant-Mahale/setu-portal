'use client';

import { useState } from 'react';

type ApplicationDetailsTabbedLayoutProps = {
  formFieldsTab: React.ReactNode;
  documentsTab: React.ReactNode;
  paymentTab?: React.ReactNode;
  timelineTab: React.ReactNode;
  formTabTitle?: string;
  documentsTabTitle?: string;
  timelineTabTitle?: string;
};

export function ApplicationDetailsTabbedLayout({
  formFieldsTab,
  documentsTab,
  paymentTab,
  timelineTab,
  formTabTitle = '📄 Form Details & Fields',
  documentsTabTitle = '📁 Documents & Checklist',
  timelineTabTitle = '⏱️ Status Timeline',
}: ApplicationDetailsTabbedLayoutProps) {
  const [activeTab, setActiveTab] = useState<'form' | 'documents' | 'payment' | 'timeline'>('form');

  return (
    <div className="space-y-4">
      {/* Sleek Tab Navigation Bar */}
      <nav className="flex flex-wrap items-center gap-2 rounded-2xl border border-white/10 bg-slate-900/80 p-2 shadow-lg backdrop-blur-md">
        <button
          onClick={() => setActiveTab('form')}
          className={`flex items-center gap-2 rounded-xl px-4 py-2.5 text-xs font-semibold transition ${
            activeTab === 'form'
              ? 'bg-sky-500 text-slate-950 shadow-md shadow-sky-500/20'
              : 'text-slate-300 hover:bg-white/5 hover:text-white'
          }`}
        >
          {formTabTitle}
        </button>

        <button
          onClick={() => setActiveTab('documents')}
          className={`flex items-center gap-2 rounded-xl px-4 py-2.5 text-xs font-semibold transition ${
            activeTab === 'documents'
              ? 'bg-sky-500 text-slate-950 shadow-md shadow-sky-500/20'
              : 'text-slate-300 hover:bg-white/5 hover:text-white'
          }`}
        >
          {documentsTabTitle}
        </button>

        {paymentTab ? (
          <button
            onClick={() => setActiveTab('payment')}
            className={`flex items-center gap-2 rounded-xl px-4 py-2.5 text-xs font-semibold transition ${
              activeTab === 'payment'
                ? 'bg-sky-500 text-slate-950 shadow-md shadow-sky-500/20'
                : 'text-slate-300 hover:bg-white/5 hover:text-white'
            }`}
          >
            <span>💳</span> Payment Tracking
          </button>
        ) : null}

        <button
          onClick={() => setActiveTab('timeline')}
          className={`flex items-center gap-2 rounded-xl px-4 py-2.5 text-xs font-semibold transition ${
            activeTab === 'timeline'
              ? 'bg-sky-500 text-slate-950 shadow-md shadow-sky-500/20'
              : 'text-slate-300 hover:bg-white/5 hover:text-white'
          }`}
        >
          {timelineTabTitle}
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
