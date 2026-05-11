'use client';

import { useFormStatus } from 'react-dom';

type PendingSubmitButtonProps = {
  label: string;
  pendingLabel: string;
  className: string;
};

export function PendingSubmitButton({ label, pendingLabel, className }: PendingSubmitButtonProps) {
  const { pending } = useFormStatus();

  return (
    <button
      type="submit"
      disabled={pending}
      aria-disabled={pending}
      className={`${className} disabled:cursor-not-allowed disabled:opacity-60`}
    >
      {pending ? pendingLabel : label}
    </button>
  );
}