'use client';

import { useTransition, useState, useEffect } from 'react';

type CustomerOption = {
  id: string;
  name: string;
  mobile: string;
};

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
  customerProfileId?: string;
}) {
  const response = await fetch('/api/certificate-followups', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(input),
  });
  if (!response.ok) {
    throw new Error('Failed to create expiry reminder');
  }
  return response.json();
}

export function CertificateFollowUpForm({ onSuccess }: CertificateFollowUpFormProps) {
  const [isPending, startTransition] = useTransition();
  const [customers, setCustomers] = useState<CustomerOption[]>([]);
  const [selectedCustomerId, setSelectedCustomerId] = useState<string>('');
  const [customerName, setCustomerName] = useState<string>('');
  const [customerMobile, setCustomerMobile] = useState<string>('');

  useEffect(() => {
    async function loadCustomers() {
      try {
        const res = await fetch('/api/agent/customers');
        if (res.ok) {
          const json = await res.json();
          if (json?.success && Array.isArray(json.data)) {
            setCustomers(json.data);
          }
        }
      } catch (err) {
        console.error('Failed to load customer profiles:', err);
      }
    }
    loadCustomers();
  }, []);

  const handleCustomerChange = (e: React.ChangeEvent<HTMLSelectElement>) => {
    const cid = e.target.value;
    setSelectedCustomerId(cid);
    if (cid) {
      const match = customers.find((c) => c.id === cid);
      if (match) {
        setCustomerName(match.name);
        setCustomerMobile(match.mobile);
      }
    } else {
      setCustomerName('');
      setCustomerMobile('');
    }
  };

  const handleSubmit = (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const form = e.currentTarget;
    const formData = new FormData(form);

    const input = {
      certificateType: formData.get('certificateType') as string,
      customerName: customerName,
      customerMobile: customerMobile,
      expiryDate: formData.get('expiryDate') as string,
      reminderDaysBefore: parseInt(formData.get('reminderDaysBefore') as string, 10),
      note: (formData.get('note') as string) || undefined,
      customerProfileId: selectedCustomerId || undefined,
    };

    startTransition(async () => {
      const result = await createCertificateFollowUp(input);
      if (result.success) {
        form.reset();
        setSelectedCustomerId('');
        setCustomerName('');
        setCustomerMobile('');
        onSuccess();
      } else {
        alert(result.error || 'Failed to create expiry reminder');
      }
    });
  };

  return (
    <form onSubmit={handleSubmit} className="rounded-2xl border border-slate-200 bg-white p-5">
      <h3 className="mb-4 text-lg font-semibold text-slate-900">Add New Expiry Reminder</h3>

      <div className="grid gap-4 md:grid-cols-2">
        <label className="text-xs text-slate-700 md:col-span-2">
          <span className="mb-1 block font-bold uppercase tracking-[0.08em] text-blue-600">Select Existing Customer (Optional)</span>
          <select
            value={selectedCustomerId}
            onChange={handleCustomerChange}
            disabled={isPending}
            className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 outline-none focus:border-blue-500 focus:ring-1 focus:ring-blue-500 disabled:opacity-50"
          >
            <option value="">-- Or enter custom customer details below --</option>
            {customers.map((c) => (
              <option key={c.id} value={c.id}>
                {c.name} ({c.mobile})
              </option>
            ))}
          </select>
        </label>

        <label className="text-xs text-slate-700">
          <span className="mb-1 block uppercase tracking-[0.08em]">Certificate type</span>
          <select
            name="certificateType"
            required
            disabled={isPending}
            defaultValue="Income certificate"
            className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 outline-none focus:border-blue-500 focus:ring-1 focus:ring-blue-500 disabled:opacity-50"
          >
            <option value="Income certificate">Income certificate</option>
            <option value="Central cast">Central cast</option>
            <option value="EWS">EWS</option>
            <option value="Non criminal">Non criminal</option>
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
            value={customerName}
            onChange={(e) => setCustomerName(e.target.value)}
            disabled={isPending || !!selectedCustomerId}
            placeholder="Full name"
            className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 outline-none focus:border-blue-500 focus:ring-1 focus:ring-blue-500 disabled:opacity-50 disabled:bg-slate-50"
          />
        </label>

        <label className="text-xs text-slate-700">
          <span className="mb-1 block uppercase tracking-[0.08em]">Customer mobile</span>
          <input
            name="customerMobile"
            type="tel"
            required
            value={customerMobile}
            onChange={(e) => setCustomerMobile(e.target.value)}
            minLength={10}
            maxLength={10}
            disabled={isPending || !!selectedCustomerId}
            placeholder="9876543210"
            pattern="[0-9]{10}"
            className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 outline-none focus:border-blue-500 focus:ring-1 focus:ring-blue-500 disabled:opacity-50 disabled:bg-slate-50"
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
          className="rounded-lg bg-blue-600 px-6 py-2 text-sm font-semibold text-white transition hover:bg-blue-700 disabled:opacity-50 cursor-pointer"
        >
          {isPending ? 'Adding...' : 'Add Expiry Reminder'}
        </button>
      </div>
    </form>
  );
}
