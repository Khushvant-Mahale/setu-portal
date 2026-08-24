'use client';

import Link from 'next/link';
import { useFormStatus } from 'react-dom';

type ApplicationSubmitControlsProps = {
  draftLabel: string;
  submitLabel: string;
  cancelHref: string;
  draftPendingLabel?: string;
  submitPendingLabel?: string;
  submitClassName?: string;
  draftClassName?: string;
  cancelClassName?: string;
};

export function ApplicationSubmitControls({
  draftLabel,
  submitLabel,
  cancelHref,
  draftPendingLabel = 'Saving...',
  submitPendingLabel = 'Submitting...',
  submitClassName = 'rounded-xl border border-blue-600 bg-blue-600 px-5 py-2.5 text-sm font-bold text-white shadow-xs transition hover:bg-blue-700 hover:border-blue-700 active:bg-blue-800 disabled:opacity-50 cursor-pointer',
  draftClassName = 'rounded-xl border border-slate-300 bg-white px-4 py-2.5 text-sm font-semibold text-slate-700 shadow-xs transition hover:bg-slate-50 active:bg-slate-100 disabled:opacity-50 cursor-pointer',
  cancelClassName = 'rounded-xl border border-slate-300 bg-white px-4 py-2.5 text-sm font-semibold text-slate-700 shadow-xs transition hover:bg-slate-50 active:bg-slate-100 cursor-pointer',
}: ApplicationSubmitControlsProps) {
  const { pending } = useFormStatus();

  return (
    <div className="flex flex-wrap gap-2">
      <button type="submit" name="submitMode" value="DRAFT" formNoValidate disabled={pending} className={draftClassName}>
        {pending ? draftPendingLabel : draftLabel}
      </button>
      <button type="submit" name="submitMode" value="SUBMIT" disabled={pending} className={submitClassName}>
        {pending ? submitPendingLabel : submitLabel}
      </button>
      <Link href={cancelHref} className={cancelClassName}>
        Cancel
      </Link>
    </div>
  );
}
