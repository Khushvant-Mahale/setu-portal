'use client';

import { useState } from 'react';
import { claimInviteAction } from './actions';

type Props = {
  token: string;
  applicationNo: string;
};

export function ClaimInviteButton({ token, applicationNo }: Props) {
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleClaim = async () => {
    setLoading(true);
    setError(null);
    try {
      const result = await claimInviteAction(token);
      if (result?.error) {
        setError(result.error);
        setLoading(false);
      }
      // On success, the server action redirects — no need to do anything here
    } catch {
      setError('Something went wrong. Please try again.');
      setLoading(false);
    }
  };

  return (
    <div className="space-y-2">
      {error && (
        <div className="rounded-xl border border-red-500/30 bg-red-900/20 px-4 py-2 text-sm text-red-300">
          {error}
        </div>
      )}
      <button
        id="claim-application-btn"
        type="button"
        onClick={handleClaim}
        disabled={loading}
        className="w-full rounded-xl bg-indigo-600 px-4 py-3 text-sm font-bold text-white shadow-lg transition hover:bg-indigo-500 disabled:opacity-50 disabled:cursor-not-allowed"
      >
        {loading ? 'Claiming application…' : '🎯 Claim & Process This Application'}
      </button>
      <p className="text-center text-[11px] text-slate-500">
        Application <span className="font-mono text-slate-400">{applicationNo}</span> will be added to your assigned queue.
      </p>
    </div>
  );
}
