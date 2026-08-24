'use client';

import { useState, useRef, useCallback } from 'react';
import { directAssignSubmittedApplication, generateSubmittedApplicationInvite } from '@/app/(dashboard)/dashboard/agent/applications/actions';

type User = {
  id: string;
  name: string;
  phone: string | null;
  district: string | null;
  taluka: string | null;
  villageTown: string | null;
};

type Props = {
  applicationNo: string;
  hasInvite: boolean;
  inviteToken?: string | null;
};

export function RerouteSubmittedApplicationControl({ applicationNo, hasInvite, inviteToken }: Props) {
  const [activeTab, setActiveTab] = useState<'DIRECT' | 'INVITE'>('DIRECT');

  // Direct Search states
  const [query, setQuery] = useState('');
  const [results, setResults] = useState<User[]>([]);
  const [selectedUser, setSelectedUser] = useState<User | null>(null);
  const [loadingSearch, setLoadingSearch] = useState(false);
  const debounceRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const search = useCallback(async (q: string) => {
    if (q.length < 2) {
      setResults([]);
      return;
    }
    setLoadingSearch(true);
    try {
      const res = await fetch(`/api/users/search?q=${encodeURIComponent(q)}`);
      const data = await res.json();
      setResults(data.users ?? []);
    } catch {
      setResults([]);
    } finally {
      setLoadingSearch(false);
    }
  }, []);

  const handleQueryChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const v = e.target.value;
    setQuery(v);
    setSelectedUser(null);
    if (debounceRef.current) clearTimeout(debounceRef.current);
    debounceRef.current = setTimeout(() => search(v), 300);
  };

  const selectUser = (u: User) => {
    setSelectedUser(u);
    setQuery(u.name);
    setResults([]);
  };

  return (
    <div className="rounded-2xl border border-indigo-200 bg-gradient-to-r from-indigo-50/80 via-white to-blue-50/50 p-5 shadow-sm space-y-4">
      <div>
        <div className="flex items-center gap-2">
          <span className="text-xl">🚀</span>
          <h4 className="text-base font-bold text-slate-900">Re-route Application / दुसरीकडे पाठवा</h4>
        </div>
        <p className="text-xs text-slate-600 mt-0.5">
          Currently unassigned in public pool. Assign directly to a specific operator or generate a shareable link.
        </p>
      </div>

      {/* Tab Switcher */}
      <div className="flex gap-2 border-b border-slate-200 pb-2">
        <button
          type="button"
          onClick={() => setActiveTab('DIRECT')}
          className={`rounded-xl px-4 py-2 text-xs font-bold transition ${
            activeTab === 'DIRECT'
              ? 'bg-indigo-600 text-white shadow-sm'
              : 'bg-white text-slate-700 hover:bg-slate-100 border border-slate-200'
          }`}
        >
          👤 Send Direct to Account
        </button>

        <button
          type="button"
          onClick={() => setActiveTab('INVITE')}
          className={`rounded-xl px-4 py-2 text-xs font-bold transition ${
            activeTab === 'INVITE'
              ? 'bg-indigo-600 text-white shadow-sm'
              : 'bg-white text-slate-700 hover:bg-slate-100 border border-slate-200'
          }`}
        >
          🔗 Send via Link
        </button>
      </div>

      {/* DIRECT TAB */}
      {activeTab === 'DIRECT' && (
        <form action={directAssignSubmittedApplication} className="space-y-3">
          <input type="hidden" name="applicationNo" value={applicationNo} />
          <input type="hidden" name="targetProcessorId" value={selectedUser?.id ?? ''} />

          <div className="relative">
            <label className="block text-xs font-semibold text-slate-700 mb-1">
              Search & Select Operator / ऑपरेटर शोधा *
            </label>
            <input
              type="text"
              value={query}
              onChange={handleQueryChange}
              placeholder="Search operator by name, phone, district, village..."
              className="w-full rounded-xl border border-indigo-200 bg-white px-3.5 py-2.5 text-sm text-slate-900 outline-none focus:border-indigo-600 focus:ring-1 focus:ring-indigo-600"
              autoComplete="off"
            />
            {loadingSearch && <p className="mt-1 text-[11px] text-slate-400">Searching operators…</p>}

            {/* Results dropdown */}
            {results.length > 0 && (
              <div className="absolute z-50 left-0 right-0 mt-1 max-h-56 overflow-auto rounded-xl border border-slate-200 bg-white shadow-xl">
                <div className="border-b border-slate-100 bg-slate-50 px-4 py-2 text-xs font-semibold text-slate-600 flex justify-between">
                  <span>Operators Found</span>
                  <span className="rounded-full bg-indigo-100 px-2 py-0.5 text-indigo-700">{results.length}</span>
                </div>
                <ul className="divide-y divide-slate-100">
                  {results.map((u) => (
                    <li key={u.id}>
                      <button
                        type="button"
                        onClick={() => selectUser(u)}
                        className="w-full px-4 py-2.5 text-left text-sm hover:bg-indigo-50 transition"
                      >
                        <span className="block font-semibold text-slate-900">{u.name}</span>
                        <span className="block text-[11px] text-slate-500">
                          {[u.phone, u.district, u.taluka, u.villageTown].filter(Boolean).join(' · ')}
                        </span>
                      </button>
                    </li>
                  ))}
                </ul>
              </div>
            )}
          </div>

          {selectedUser && (
            <div className="flex items-center justify-between rounded-xl border border-green-200 bg-green-50 p-3 text-xs text-green-800">
              <div>
                <span>Selected Operator: </span>
                <span className="font-bold text-green-950">{selectedUser.name}</span>
                <span className="text-green-700"> ({selectedUser.phone ?? 'No mobile'})</span>
              </div>
              <button
                type="button"
                onClick={() => { setSelectedUser(null); setQuery(''); }}
                className="text-xs font-semibold text-green-700 underline"
              >
                Change
              </button>
            </div>
          )}

          <div className="flex justify-end pt-1">
            <button
              type="submit"
              disabled={!selectedUser}
              className="rounded-xl bg-indigo-600 px-5 py-2.5 text-xs font-bold text-white shadow-sm transition hover:bg-indigo-700 disabled:opacity-50 disabled:cursor-not-allowed"
            >
              Assign & Send Directly
            </button>
          </div>
        </form>
      )}

      {/* INVITE TAB */}
      {activeTab === 'INVITE' && (
        <form action={generateSubmittedApplicationInvite} className="space-y-3">
          <input type="hidden" name="applicationNo" value={applicationNo} />
          <p className="text-xs text-slate-600 leading-relaxed">
            Generate a shareable link for application <span className="font-mono font-semibold text-indigo-900">{applicationNo}</span>. Anyone with the link can open the application details and claim it to start processing.
          </p>

          <div className="flex justify-end pt-1">
            <button
              type="submit"
              className="rounded-xl bg-indigo-600 px-5 py-2.5 text-xs font-bold text-white shadow-sm transition hover:bg-indigo-700"
            >
              {hasInvite && inviteToken ? '🔗 View / Share Invite Link' : '⚡ Generate Shareable Invite Link'}
            </button>
          </div>
        </form>
      )}
    </div>
  );
}
