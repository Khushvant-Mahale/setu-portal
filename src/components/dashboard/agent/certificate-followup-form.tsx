'use client';

import { useTransition } from 'react';

type CertificateFollowUpFormProps = {
  onSuccess: () => void;
};

async function createCertificateFollowUp(input: {
  certificateType: string;
  customerName: string;
  customerMobile: string;
  expiryDate: string;
  reminderDaysBefore: number;
  note?: string;
}) {
  const response = await fetch('/api/certificate-followups', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(input),
  });
  if (!response.ok) {
    throw new Error('Failed to create follow-up');
  }
  return response.json();
}

export function CertificateFollowUpForm({ onSuccess }: CertificateFollowUpFormProps) {
  const [isPending, startTransition] = useTransition();

  const handleSubmit = (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const form = e.currentTarget;
    const formData = new FormData(form);

    const input = {
      certificateType: formData.get('certificateType') as string,
      customerName: formData.get('customerName') as string,
      customerMobile: formData.get('customerMobile') as string,
      expiryDate: formData.get('expiryDate') as string,
      reminderDaysBefore: parseInt(formData.get('reminderDaysBefore') as string, 10),
      note: (formData.get('note') as string) || undefined,
    };

    startTransition(async () => {
      const result = await createCertificateFollowUp(input);
      if (result.success) {
        form.reset();
        onSuccess();
      } else {
        alert(result.error || 'Failed to create follow-up');
      }
    });
  };

  return (
    <form onSubmit={handleSubmit} className="rounded-2xl border border-slate-200 bg-white p-5">
      <h3 className="mb-4 text-lg font-semibold text-slate-900">Add New Certificate Follow-up</h3>

      <div className="grid gap-4 md:grid-cols-2">
        <label className="text-xs text-slate-700">
          <span className="mb-1 block uppercase tracking-[0.08em]">Certificate type</span>
          <select
            name="certificateType"
            required
            disabled={isPending}
            defaultValue="Income Certificate"
            className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 outline-none focus:border-blue-500 focus:ring-1 focus:ring-blue-500 disabled:opacity-50"
          >
            <option value="Income Certificate">Income Certificate</option>
            <option value="Caste Certificate">Caste Certificate</option>
          </select>
        </label>

        <label className="text-xs text-slate-700">
          <span className="mb-1 block uppercase tracking-[0.08em]">Expiry date</span>
          <input
            name="expiryDate"
            type="date"
            required
            disabled={isPending}
            className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 outline-none focus:border-blue-500 focus:ring-1 focus:ring-blue-500 disabled:opacity-50"
          />
        </label>

        <label className="text-xs text-slate-700">
          <span className="mb-1 block uppercase tracking-[0.08em]">Customer name</span>
          <input
            name="customerName"
            type="text"
            required
            disabled={isPending}
            placeholder="Full name"
            className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 outline-none focus:border-blue-500 focus:ring-1 focus:ring-blue-500 disabled:opacity-50"
          />
        </label>

        <label className="text-xs text-slate-700">
          <span className="mb-1 block uppercase tracking-[0.08em]">Customer mobile</span>
          <input
            name="customerMobile"
            type="tel"
            required
            minLength={10}
            maxLength={10}
            disabled={isPending}
            placeholder="9876543210"
            pattern="[0-9]{10}"
            className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 outline-none focus:border-blue-500 focus:ring-1 focus:ring-blue-500 disabled:opacity-50"
          />
        </label>

        <label className="text-xs text-slate-700">
          <span className="mb-1 block uppercase tracking-[0.08em]">Reminder days before</span>
          <input
            name="reminderDaysBefore"
            type="number"
            required
            min="1"
            disabled={isPending}
            defaultValue="30"
            className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 outline-none focus:border-blue-500 focus:ring-1 focus:ring-blue-500 disabled:opacity-50"
          />
        </label>

        <label className="text-xs text-slate-700">
          <span className="mb-1 block uppercase tracking-[0.08em]">Note (optional)</span>
          <input
            name="note"
            type="text"
            disabled={isPending}
            placeholder="Additional information"
            className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 outline-none focus:border-blue-500 focus:ring-1 focus:ring-blue-500 disabled:opacity-50"
          />
        </label>
      </div>

      <div className="mt-4 flex gap-2">
        <button
          type="submit"
          disabled={isPending}
          className="rounded-lg bg-blue-600 px-6 py-2 text-sm font-semibold text-white transition hover:bg-blue-700 disabled:opacity-50"
        >
          {isPending ? 'Adding...' : 'Add Follow-up'}
        </button>
      </div>
    </form>
  );
}
