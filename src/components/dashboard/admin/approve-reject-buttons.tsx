'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { approveOnboarding, rejectOnboarding } from '@/app/(dashboard)/dashboard/admin/actions';

interface Props {
  userId: string;
  agentName: string;
}

export function ApproveRejectButtons({ userId, agentName }: Props) {
  const router = useRouter();
  const [showRejectForm, setShowRejectForm] = useState(false);
  const [rejectionNote, setRejectionNote] = useState('');
  const [loading, setLoading] = useState<'approve' | 'reject' | null>(null);
  const [error, setError] = useState('');

  async function handleApprove() {
    if (!confirm(`Approve ${agentName}'s onboarding request?`)) return;
    setLoading('approve');
    setError('');
    try {
      const result = await approveOnboarding(userId);
      if (result?.error) {
        setError(result.error);
      } else {
        router.refresh();
      }
    } catch {
      setError('Something went wrong. Please try again.');
    } finally {
      setLoading(null);
    }
  }

  async function handleReject() {
    if (!rejectionNote.trim()) {
      setError('Please enter a rejection reason.');
      return;
    }
    setLoading('reject');
    setError('');
    try {
      const result = await rejectOnboarding(userId, rejectionNote.trim());
      if (result?.error) {
        setError(result.error);
      } else {
        router.refresh();
      }
    } catch {
      setError('Something went wrong. Please try again.');
    } finally {
      setLoading(null);
    }
  }

  return (
    <div className="flex flex-col gap-2 items-end shrink-0">
      {error && (
        <p className="text-xs text-rose-600 font-medium">{error}</p>
      )}

      {!showRejectForm ? (
        <div className="flex gap-2">
          <button
            onClick={handleApprove}
            disabled={loading !== null}
            className="rounded-xl bg-emerald-600 px-4 py-2 text-xs font-bold text-white shadow-sm transition hover:bg-emerald-700 disabled:opacity-60 flex items-center gap-1.5"
          >
            {loading === 'approve' ? (
              <svg className="h-3.5 w-3.5 animate-spin" viewBox="0 0 24 24" fill="none">
                <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
                <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8v8z" />
              </svg>
            ) : (
              <svg className="h-3.5 w-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2.5}>
                <path strokeLinecap="round" strokeLinejoin="round" d="M5 13l4 4L19 7" />
              </svg>
            )}
            Approve
          </button>
          <button
            onClick={() => setShowRejectForm(true)}
            disabled={loading !== null}
            className="rounded-xl border border-rose-200 bg-rose-50 px-4 py-2 text-xs font-bold text-rose-700 shadow-sm transition hover:bg-rose-100 disabled:opacity-60 flex items-center gap-1.5"
          >
            <svg className="h-3.5 w-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2.5}>
              <path strokeLinecap="round" strokeLinejoin="round" d="M6 18L18 6M6 6l12 12" />
            </svg>
            Reject
          </button>
        </div>
      ) : (
        <div className="w-72 space-y-2 rounded-xl border border-rose-200 bg-rose-50 p-3">
          <p className="text-xs font-bold text-rose-700">Rejection Reason</p>
          <textarea
            value={rejectionNote}
            onChange={(e) => setRejectionNote(e.target.value)}
            placeholder="Explain why this request is being rejected..."
            rows={3}
            className="w-full rounded-lg border border-rose-200 bg-white px-3 py-2 text-xs text-slate-700 outline-none focus:border-rose-400 resize-none"
          />
          <div className="flex gap-2">
            <button
              onClick={handleReject}
              disabled={loading !== null}
              className="flex-1 rounded-lg bg-rose-600 px-3 py-1.5 text-xs font-bold text-white transition hover:bg-rose-700 disabled:opacity-60"
            >
              {loading === 'reject' ? 'Rejecting...' : 'Confirm Reject'}
            </button>
            <button
              onClick={() => { setShowRejectForm(false); setRejectionNote(''); setError(''); }}
              className="rounded-lg border border-rose-200 bg-white px-3 py-1.5 text-xs font-semibold text-rose-600 transition hover:bg-rose-50"
            >
              Cancel
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
