'use client';

import { useState, useEffect } from 'react';
import { X, Send, CheckCircle, AlertCircle, FileText, Sparkles } from 'lucide-react';
import type { OperatorItem } from './operator-card';

type OperatorInviteModalProps = {
  operator: OperatorItem | null;
  onClose: () => void;
};

type UserApplicationItem = {
  id: string;
  applicationNo: string;
  currentStatus: string;
  district: string | null;
  amountCharged: number | string | null;
  createdAt: string;
  service: {
    name: string;
  };
  applicant: {
    name: string;
    phone: string | null;
  };
};

export function OperatorInviteModal({ operator, onClose }: OperatorInviteModalProps) {
  const [myApplications, setMyApplications] = useState<UserApplicationItem[]>([]);
  const [isLoadingApps, setIsLoadingApps] = useState(true);
  const [selectedAppId, setSelectedAppId] = useState<string>('');
  const [customAppNo, setCustomAppNo] = useState<string>('');
  const [isManualInput, setIsManualInput] = useState(false);
  const [note, setNote] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [successMessage, setSuccessMessage] = useState<string | null>(null);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  useEffect(() => {
    if (!operator) return;
    async function fetchUserApplications() {
      setIsLoadingApps(true);
      try {
        const res = await fetch('/api/network/my-applications');
        if (res.ok) {
          const data = await res.json();
          const apps = data.applications || [];
          setMyApplications(apps);
          if (apps.length > 0) {
            setSelectedAppId(apps[0].applicationNo);
          } else {
            setIsManualInput(true);
          }
        }
      } catch (err) {
        console.error('Failed to load user applications:', err);
      } finally {
        setIsLoadingApps(false);
      }
    }
    fetchUserApplications();
  }, [operator]);

  if (!operator) return null;

  const activeAppNo = isManualInput ? customAppNo.trim() : selectedAppId;
  const selectedAppObj = myApplications.find((app) => app.applicationNo === activeAppNo);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!activeAppNo) {
      setErrorMessage('Please select or enter an application number');
      return;
    }

    setIsSubmitting(true);
    setErrorMessage(null);
    setSuccessMessage(null);

    try {
      const res = await fetch('/api/network/invite', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          targetUserId: operator.id,
          applicationNo: activeAppNo,
          note: note.trim(),
        }),
      });

      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || 'Failed to send collaboration invite.');
      }

      setSuccessMessage(`Transfer request & collaboration invite sent to ${operator.name}!`);
      setTimeout(() => {
        onClose();
      }, 2000);
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : 'Failed to send invite';
      setErrorMessage(msg);
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/60 p-4 backdrop-blur-xs">
      <div className="w-full max-w-lg rounded-2xl border border-slate-200 bg-white p-6 shadow-xl animate-in fade-in zoom-in duration-150">
        <div className="flex items-center justify-between border-b border-slate-100 pb-3">
          <div>
            <p className="text-xs font-bold uppercase tracking-[0.16em] text-blue-700 flex items-center gap-1">
              <Sparkles className="h-3.5 w-3.5" />
              <span>Inter-Operator Ticket Transfer</span>
            </p>
            <h3 className="text-lg font-extrabold text-slate-950 mt-0.5">
              Transfer Application to {operator.name} 🤝
            </h3>
          </div>
          <button
            onClick={onClose}
            className="rounded-lg p-1 text-slate-400 hover:bg-slate-100 hover:text-slate-600 transition"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {successMessage ? (
          <div className="mt-4 rounded-xl border border-emerald-300 bg-emerald-50 p-6 text-center text-sm font-semibold text-emerald-900">
            <CheckCircle className="mx-auto h-10 w-10 text-emerald-600 mb-2 animate-bounce" />
            <p className="text-base font-bold">{successMessage}</p>
            <p className="text-xs text-emerald-700 mt-1">
              Real-time alert notification sent to {operator.name}&apos;s dashboard feed.
            </p>
          </div>
        ) : (
          <form onSubmit={handleSubmit} className="mt-4 space-y-4">
            {errorMessage && (
              <div className="rounded-xl border border-rose-200 bg-rose-50 p-3 text-xs font-semibold text-rose-800 flex items-center gap-2">
                <AlertCircle className="h-4 w-4 text-rose-600 shrink-0" />
                <span>{errorMessage}</span>
              </div>
            )}

            {/* Target Operator Summary Card */}
            <div>
              <label className="block text-xs font-bold uppercase tracking-wider text-slate-600 mb-1">
                Target Operator / Specialist
              </label>
              <div className="flex items-center gap-3 rounded-xl border border-slate-200 bg-slate-50 p-3">
                <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-blue-600 font-extrabold text-white text-base shadow-2xs">
                  {operator.name.charAt(0).toUpperCase()}
                </div>
                <div>
                  <p className="text-sm font-bold text-slate-900">{operator.name}</p>
                  <p className="text-xs text-slate-500 font-medium">
                    {operator.district ? `${operator.district} ${operator.taluka ? `› ${operator.taluka}` : ''}` : 'All Districts'} | {operator.role === 'CYBER_AGENT' ? 'Setu Operator' : 'District Processor'}
                  </p>
                </div>
              </div>
            </div>

            {/* Application Dropdown / Selector */}
            <div>
              <div className="flex items-center justify-between mb-1">
                <label className="block text-xs font-bold uppercase tracking-wider text-slate-700">
                  Select Application to Transfer <span className="text-rose-500">*</span>
                </label>
                <button
                  type="button"
                  onClick={() => setIsManualInput(!isManualInput)}
                  className="text-xs font-bold text-blue-600 hover:underline"
                >
                  {isManualInput ? 'Choose from my applications list' : 'Enter application ID manually'}
                </button>
              </div>

              {!isManualInput ? (
                isLoadingApps ? (
                  <div className="rounded-xl border border-slate-200 bg-slate-50 p-3 text-center text-xs text-slate-500 font-medium animate-pulse">
                    Loading your submitted applications...
                  </div>
                ) : myApplications.length === 0 ? (
                  <div className="rounded-xl border border-amber-200 bg-amber-50/80 p-3 text-xs text-amber-900 font-medium">
                    No active submitted applications found in your queue.
                    <button
                      type="button"
                      onClick={() => setIsManualInput(true)}
                      className="block mt-1 font-bold text-blue-700 underline"
                    >
                      Enter application number manually instead
                    </button>
                  </div>
                ) : (
                  <div className="relative">
                    <select
                      value={selectedAppId}
                      onChange={(e) => setSelectedAppId(e.target.value)}
                      className="w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 text-sm font-semibold text-slate-900 outline-none focus:border-blue-600 cursor-pointer pr-8"
                    >
                      {myApplications.map((app) => (
                        <option key={app.id} value={app.applicationNo}>
                          {app.applicationNo} — {app.applicant.name} ({app.service.name}) [{app.currentStatus}]
                        </option>
                      ))}
                    </select>
                  </div>
                )
              ) : (
                <div className="relative">
                  <FileText className="absolute left-3 top-3 h-4 w-4 text-slate-400" />
                  <input
                    type="text"
                    required
                    value={customAppNo}
                    onChange={(e) => setCustomAppNo(e.target.value)}
                    placeholder="e.g. SETU-1786300704381-E2EE0A5D"
                    className="w-full rounded-xl border border-slate-300 bg-white pl-9 pr-3.5 py-2.5 text-sm font-mono font-semibold text-slate-900 outline-none focus:border-blue-600"
                  />
                </div>
              )}

              {/* Rich Selected Application Summary Preview Box */}
              {selectedAppObj && !isManualInput && (
                <div className="mt-2.5 rounded-xl border border-blue-100 bg-blue-50/60 p-3 text-xs space-y-1 text-slate-800">
                  <div className="flex items-center justify-between">
                    <span className="font-bold text-blue-900">{selectedAppObj.service.name}</span>
                    <span className="rounded-full bg-blue-200/80 px-2 py-0.2 font-extrabold text-blue-900 text-[10px]">
                      {selectedAppObj.currentStatus}
                    </span>
                  </div>
                  <div className="flex items-center justify-between text-slate-600 font-medium">
                    <span>Applicant: <strong className="text-slate-900">{selectedAppObj.applicant.name}</strong></span>
                    <span>No: <strong className="font-mono text-slate-900">{selectedAppObj.applicationNo}</strong></span>
                  </div>
                </div>
              )}
            </div>

            <div>
              <label className="block text-xs font-bold uppercase tracking-wider text-slate-700 mb-1">
                Processing Notes / Transfer Instructions
              </label>
              <textarea
                rows={3}
                value={note}
                onChange={(e) => setNote(e.target.value)}
                placeholder="Add special instructions, document verification notes, or urgent timeline requests..."
                className="w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 text-sm font-medium text-slate-900 outline-none focus:border-blue-600"
              />
            </div>

            <div className="flex items-center justify-end gap-2 pt-3 border-t border-slate-100">
              <button
                type="button"
                onClick={onClose}
                className="rounded-xl border border-slate-200 px-4 py-2 text-xs font-bold text-slate-600 hover:bg-slate-100 transition"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={isSubmitting || (!isManualInput && myApplications.length === 0)}
                className="flex items-center gap-1.5 rounded-xl bg-blue-600 px-5 py-2 text-xs font-bold text-white hover:bg-blue-700 disabled:opacity-50 transition shadow-xs"
              >
                <Send className="h-3.5 w-3.5" />
                <span>{isSubmitting ? 'Transferring...' : 'Send Transfer Request'}</span>
              </button>
            </div>
          </form>
        )}
      </div>
    </div>
  );
}
