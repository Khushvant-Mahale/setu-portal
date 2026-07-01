'use client';

import { useState, ReactNode } from 'react';
import Link from 'next/link';
import { Sparkles, PlusCircle, UserCheck, Globe } from 'lucide-react';

type SuggestionsTabbedViewProps = {
  submitFormNode: ReactNode;
  userTicketsNode: ReactNode;
  communityFeedNode: ReactNode;
  userTicketsCount: number;
  communityCount: number;
  isAdmin: boolean;
};

export function SuggestionsTabbedView({
  submitFormNode,
  userTicketsNode,
  communityFeedNode,
  userTicketsCount,
  communityCount,
  isAdmin,
}: SuggestionsTabbedViewProps) {
  const [activeTab, setActiveTab] = useState<'submit' | 'user' | 'community'>('submit');

  return (
    <div className="space-y-6">
      {/* Vibrant Gradient Header */}
      <header className="relative overflow-hidden rounded-2xl bg-gradient-to-r from-indigo-800 via-purple-800 to-slate-900 p-6 text-white shadow-lg border border-white/10">
        <div className="absolute -right-10 -top-10 h-40 w-40 rounded-full bg-purple-400/20 blur-2xl pointer-events-none" />
        <div className="relative z-10 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <div className="inline-flex items-center gap-2 rounded-full bg-white/15 backdrop-blur-md px-3 py-1 text-xs font-bold uppercase tracking-wider text-amber-300 border border-white/20 mb-2">
              <Sparkles className="h-3.5 w-3.5" />
              <span>Community & Help Support Portal</span>
            </div>
            <h2 className="text-2xl font-bold text-white leading-tight">Suggestions & Admin Support Reports</h2>
            <p className="mt-1 text-xs sm:text-sm text-slate-200">
              Submit new feature requests, report technical issues, or browse public community suggestions.
            </p>
          </div>

          {isAdmin && (
            <Link
              href="/dashboard/admin/suggestions"
              className="inline-flex items-center gap-2 rounded-xl bg-amber-400 hover:bg-amber-300 px-4 py-2.5 text-xs font-bold text-slate-950 shadow-md transition shrink-0 w-fit"
            >
              <span>Manage All Reports (Admin)</span>
            </Link>
          )}
        </div>
      </header>

      {/* Navigation Tabs */}
      <div className="flex flex-wrap items-center gap-2 border-b border-slate-200 pb-2">
        <button
          onClick={() => setActiveTab('submit')}
          className={`flex items-center gap-2 rounded-xl px-4 py-2.5 text-xs font-bold transition ${
            activeTab === 'submit'
              ? 'bg-blue-600 text-white shadow-sm'
              : 'bg-white text-slate-700 hover:bg-slate-100 border border-slate-200'
          }`}
        >
          <PlusCircle className="h-4 w-4" />
          <span>Submit New Ticket</span>
        </button>

        <button
          onClick={() => setActiveTab('user')}
          className={`flex items-center gap-2 rounded-xl px-4 py-2.5 text-xs font-bold transition ${
            activeTab === 'user'
              ? 'bg-blue-600 text-white shadow-sm'
              : 'bg-white text-slate-700 hover:bg-slate-100 border border-slate-200'
          }`}
        >
          <UserCheck className="h-4 w-4" />
          <span>Your Submitted Tickets ({userTicketsCount})</span>
        </button>

        <button
          onClick={() => setActiveTab('community')}
          className={`flex items-center gap-2 rounded-xl px-4 py-2.5 text-xs font-bold transition ${
            activeTab === 'community'
              ? 'bg-blue-600 text-white shadow-sm'
              : 'bg-white text-slate-700 hover:bg-slate-100 border border-slate-200'
          }`}
        >
          <Globe className="h-4 w-4" />
          <span>Community Feed ({communityCount})</span>
        </button>
      </div>

      {/* Active Tab View */}
      <div>
        {activeTab === 'submit' && <div className="max-w-2xl">{submitFormNode}</div>}
        {activeTab === 'user' && <div className="space-y-4">{userTicketsNode}</div>}
        {activeTab === 'community' && <div className="space-y-4">{communityFeedNode}</div>}
      </div>
    </div>
  );
}
