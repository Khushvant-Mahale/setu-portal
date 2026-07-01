'use client';

import { useTransition, useState, useEffect } from 'react';

type CustomerOption = {
  id: string;
  name: string;
  mobile: string;
};

type FollowUpFormProps = {
  onSuccess: () => void;
};

const REMINDER_TYPES = [
  { value: 'FORM_FOLLOW_UP', label: 'Form Follow-up' },
  { value: 'PAYMENT_FOLLOW_UP', label: 'Payment Follow-up' },
  { value: 'LOAN_FOLLOW_UP', label: 'Loan Follow-up' },
  { value: 'BIRTHDAY', label: 'Birthday' },
  { value: 'GENERAL_TASK', label: 'General Task' },
];

export function FollowUpForm({ onSuccess }: FollowUpFormProps) {
  const [isPending, startTransition] = useTransition();
  const [customers, setCustomers] = useState<CustomerOption[]>([]);
  const [selectedCustomerId, setSelectedCustomerId] = useState<string>('');
  const [customerName, setCustomerName] = useState<string>('');
  const [customerMobile, setCustomerMobile] = useState<string>('');
  const [reminderDate, setReminderDate] = useState<string>('');
  const [reminderTime, setReminderTime] = useState<string>('');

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

    // Set real-time local date and time on mount
    const now = new Date();
    const yyyy = now.getFullYear();
    const mm = String(now.getMonth() + 1).padStart(2, '0');
    const dd = String(now.getDate()).padStart(2, '0');
    setReminderDate(`${yyyy}-${mm}-${dd}`);

    const hh = String(now.getHours()).padStart(2, '0');
    const min = String(now.getMinutes()).padStart(2, '0');
    setReminderTime(`${hh}:${min}`);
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

    const reminderDate = formData.get('reminderDate') as string;
    const reminderTime = formData.get('reminderTime') as string;

    const input = {
      title: formData.get('title') as string,
      type: formData.get('type') as string,
      reminderAt: `${reminderDate}T${reminderTime || '09:00'}:00`,
      reminderTime: reminderTime || undefined,
      customerName: customerName || undefined,
      mobile: customerMobile || undefined,
      notes: (formData.get('notes') as string) || undefined,
      customerProfileId: selectedCustomerId || undefined,
    };

    startTransition(async () => {
      try {
        const response = await fetch('/api/agent/reminders', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(input),
        });
        const result = await response.json();
        if (result.success) {
          form.reset();
          setSelectedCustomerId('');
          setCustomerName('');
          setCustomerMobile('');
          
          const now = new Date();
          const yyyy = now.getFullYear();
          const mm = String(now.getMonth() + 1).padStart(2, '0');
          const dd = String(now.getDate()).padStart(2, '0');
          setReminderDate(`${yyyy}-${mm}-${dd}`);

          const hh = String(now.getHours()).padStart(2, '0');
          const min = String(now.getMinutes()).padStart(2, '0');
          setReminderTime(`${hh}:${min}`);

          onSuccess();
        } else {
          alert(result.error || 'Failed to create reminder');
        }
      } catch (err) {
        console.error(err);
        alert('An error occurred. Please try again.');
      }
    });
  };

  return (
    <form onSubmit={handleSubmit} className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
      <h3 className="mb-4 text-lg font-semibold text-slate-900">Add New Follow-up Reminder</h3>

      <div className="grid gap-4 md:grid-cols-2">
        <label className="text-xs text-slate-700 md:col-span-2">
          <span className="mb-1 block font-bold uppercase tracking-[0.08em] text-blue-600">Select Existing Customer (Optional)</span>
          <select
            value={selectedCustomerId}
            onChange={handleCustomerChange}
            disabled={isPending}
            className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 outline-none focus:border-blue-500 focus:ring-1 focus:ring-blue-500 disabled:opacity-50"
          >
            <option value="">-- Or enter custom details below --</option>
            {customers.map((c) => (
              <option key={c.id} value={c.id}>
                {c.name} ({c.mobile})
              </option>
            ))}
          </select>
        </label>

        <label className="text-xs text-slate-700 md:col-span-2">
          <span className="mb-1 block uppercase tracking-[0.08em] font-semibold text-slate-900">Reminder Title / Purpose</span>
          <input
            name="title"
            type="text"
            required
            disabled={isPending}
            placeholder="e.g. Call for Aadhaar Card correction docs"
            className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 outline-none focus:border-blue-500 focus:ring-1 focus:ring-blue-500 disabled:opacity-50"
          />
        </label>

        <label className="text-xs text-slate-700">
          <span className="mb-1 block uppercase tracking-[0.08em]">Reminder Type</span>
          <select
            name="type"
            required
            disabled={isPending}
            defaultValue="FORM_FOLLOW_UP"
            className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 outline-none focus:border-blue-500 focus:ring-1 focus:ring-blue-500 disabled:opacity-50"
          >
            {REMINDER_TYPES.map((t) => (
              <option key={t.value} value={t.value}>
                {t.label}
              </option>
            ))}
          </select>
        </label>

        <div className="grid grid-cols-2 gap-2">
          <label className="text-xs text-slate-700">
            <span className="mb-1 block uppercase tracking-[0.08em]">Date</span>
            <input
              name="reminderDate"
              type="date"
              required
              value={reminderDate}
              onChange={(e) => setReminderDate(e.target.value)}
              disabled={isPending}
              className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 outline-none focus:border-blue-500 focus:ring-1 focus:ring-blue-500 disabled:opacity-50"
            />
          </label>

          <label className="text-xs text-slate-700">
            <span className="mb-1 block uppercase tracking-[0.08em]">Time</span>
            <input
              name="reminderTime"
              type="time"
              required
              value={reminderTime}
              onChange={(e) => setReminderTime(e.target.value)}
              disabled={isPending}
              className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 outline-none focus:border-blue-500 focus:ring-1 focus:ring-blue-500 disabled:opacity-50"
            />
          </label>
        </div>

        <label className="text-xs text-slate-700">
          <span className="mb-1 block uppercase tracking-[0.08em]">Contact Name</span>
          <input
            name="customerName"
            type="text"
            value={customerName}
            onChange={(e) => setCustomerName(e.target.value)}
            disabled={isPending || !!selectedCustomerId}
            placeholder="Full name"
            className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 outline-none focus:border-blue-500 focus:ring-1 focus:ring-blue-500 disabled:opacity-50 disabled:bg-slate-50"
          />
        </label>

        <label className="text-xs text-slate-700">
          <span className="mb-1 block uppercase tracking-[0.08em]">Contact Mobile</span>
          <input
            name="customerMobile"
            type="tel"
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

        <label className="text-xs text-slate-700 md:col-span-2">
          <span className="mb-1 block uppercase tracking-[0.08em]">Notes (optional)</span>
          <textarea
            name="notes"
            rows={2}
            disabled={isPending}
            placeholder="Any specific reminder details or instructions..."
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
          {isPending ? 'Adding...' : 'Add Follow-up'}
        </button>
      </div>
    </form>
  );
}
