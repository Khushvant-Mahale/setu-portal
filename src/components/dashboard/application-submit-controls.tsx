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
  submitClassName = 'gov-action-solid rounded-lg px-4 py-2 text-sm font-semibold transition',
  draftClassName = 'rounded-lg border border-slate-300 bg-white px-4 py-2 text-sm font-semibold text-slate-700 transition hover:bg-slate-50',
  cancelClassName = 'rounded-lg border border-slate-300 bg-white px-4 py-2 text-sm font-semibold text-slate-700 transition hover:bg-slate-50',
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
