'use client';

import { useState, type ReactNode } from 'react';

type AdminDashboardTabbedViewProps = {
  overviewTab: ReactNode;
  activityTab: ReactNode;
  readinessTab: ReactNode;
};

export function AdminDashboardTabbedView({
  overviewTab,
  activityTab,
  readinessTab,
}: AdminDashboardTabbedViewProps) {
  const [activeTab, setActiveTab] = useState<'overview' | 'activity' | 'readiness'>('overview');

  return (
    <div className="space-y-6">
      {/* Navigation Tab Bar */}
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-white/10 pb-3">
        <nav className="flex flex-wrap gap-2" aria-label="Admin Dashboard Tabs">
          <button
            onClick={() => setActiveTab('overview')}
            className={`flex items-center gap-2 rounded-xl px-4 py-2.5 text-xs font-semibold transition-all duration-200 ${
              activeTab === 'overview'
                ? 'bg-[#0b3b82] text-white shadow-md shadow-blue-900/40 ring-1 ring-white/20'
                : 'border border-white/10 bg-slate-900/60 text-slate-300 hover:bg-slate-800/80 hover:text-white'
            }`}
          >
            📊 Overview & Shortcuts
          </button>
          <button
            onClick={() => setActiveTab('activity')}
            className={`flex items-center gap-2 rounded-xl px-4 py-2.5 text-xs font-semibold transition-all duration-200 ${
              activeTab === 'activity'
                ? 'bg-[#0b3b82] text-white shadow-md shadow-blue-900/40 ring-1 ring-white/20'
                : 'border border-white/10 bg-slate-900/60 text-slate-300 hover:bg-slate-800/80 hover:text-white'
            }`}
          >
            ⚡ Application Activity & Workflow
          </button>
          <button
            onClick={() => setActiveTab('readiness')}
            className={`flex items-center gap-2 rounded-xl px-4 py-2.5 text-xs font-semibold transition-all duration-200 ${
              activeTab === 'readiness'
                ? 'bg-[#0b3b82] text-white shadow-md shadow-blue-900/40 ring-1 ring-white/20'
                : 'border border-white/10 bg-slate-900/60 text-slate-300 hover:bg-slate-800/80 hover:text-white'
            }`}
          >
            🛠️ Platform Readiness
          </button>
        </nav>
      </div>

      {/* Tab Content Panes */}
      <div>
        {activeTab === 'overview' && overviewTab}
        {activeTab === 'activity' && activityTab}
        {activeTab === 'readiness' && readinessTab}
      </div>
    </div>
  );
}
