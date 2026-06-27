'use client';

import { useEffect, useRef, useState } from 'react';

type ServicePricingFieldsProps = {
  defaultServiceType?: 'REGULAR' | 'FAST';
  regularServiceFee: number;
  fastServiceFee: number;
  walletBalance: number;
};

export function ServicePricingFields({ defaultServiceType = 'REGULAR', regularServiceFee, fastServiceFee, walletBalance }: ServicePricingFieldsProps) {
  const sectionRef = useRef<HTMLElement>(null);
  const [serviceType, setServiceType] = useState<'REGULAR' | 'FAST'>(defaultServiceType);
  const amount = serviceType === 'FAST' ? fastServiceFee : regularServiceFee;
  const balanceAfterDeduction = walletBalance - amount;
  const hasEnoughBalance = balanceAfterDeduction >= 0;

  useEffect(() => {
    const form = sectionRef.current?.closest('form');
    const submitButton = form?.querySelector<HTMLButtonElement>('button[name="submitMode"][value="SUBMIT"]');

    if (!submitButton) {
      return;
    }

    submitButton.disabled = !hasEnoughBalance;
    submitButton.title = hasEnoughBalance ? '' : 'Insufficient wallet balance. Please recharge before submitting.';
    submitButton.classList.toggle('cursor-not-allowed', !hasEnoughBalance);
    submitButton.classList.toggle('opacity-60', !hasEnoughBalance);

    return () => {
      submitButton.disabled = false;
      submitButton.title = '';
      submitButton.classList.remove('cursor-not-allowed', 'opacity-60');
    };
  }, [hasEnoughBalance]);

  return (
    <section ref={sectionRef} className="rounded-2xl border border-blue-200 bg-blue-50 p-4">
      <p className="text-sm font-semibold text-slate-900">Service Speed & Pricing</p>
      <p className="mt-1 text-xs text-slate-600">District-specific fee overrides may apply when the application is submitted.</p>
      <div className="mt-3 grid gap-3 md:grid-cols-2">
        <label className="text-xs text-slate-700">
          <span className="mb-1 block uppercase tracking-[0.08em]">Service type</span>
          <select
            name="serviceType"
            value={serviceType}
            onChange={(event) => setServiceType(event.target.value === 'FAST' ? 'FAST' : 'REGULAR')}
            className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 outline-none focus:border-blue-500 focus:ring-1 focus:ring-blue-500"
          >
            <option value="REGULAR">Regular Service - Rs. {regularServiceFee.toFixed(2)}</option>
            <option value="FAST">Fast Service - Rs. {fastServiceFee.toFixed(2)}</option>
          </select>
        </label>
        <label className="text-xs text-slate-700">
          <span className="mb-1 block uppercase tracking-[0.08em]">Service fee</span>
          <input
            name="amountCharged"
            type="number"
            min="0"
            step="0.01"
            value={amount}
            readOnly
            className="w-full rounded-lg border border-slate-300 bg-slate-100 px-3 py-2 text-sm text-slate-900 outline-none"
          />
        </label>
      </div>

      <div className="mt-3 grid gap-3 md:grid-cols-3">
        <div className="rounded-xl border border-blue-200 bg-white px-3 py-2">
          <p className="text-[11px] font-semibold uppercase tracking-[0.08em] text-slate-500">Wallet balance</p>
          <p className="mt-1 text-sm font-semibold text-slate-950">Rs. {walletBalance.toFixed(2)}</p>
        </div>
        <div className="rounded-xl border border-blue-200 bg-white px-3 py-2">
          <p className="text-[11px] font-semibold uppercase tracking-[0.08em] text-slate-500">Service charge</p>
          <p className="mt-1 text-sm font-semibold text-slate-950">Rs. {amount.toFixed(2)}</p>
        </div>
        <div className={`rounded-xl border px-3 py-2 ${hasEnoughBalance ? 'border-emerald-200 bg-emerald-50' : 'border-rose-200 bg-rose-50'}`}>
          <p className={`text-[11px] font-semibold uppercase tracking-[0.08em] ${hasEnoughBalance ? 'text-emerald-700' : 'text-rose-700'}`}>After deduction</p>
          <p className={`mt-1 text-sm font-semibold ${hasEnoughBalance ? 'text-emerald-900' : 'text-rose-900'}`}>Rs. {balanceAfterDeduction.toFixed(2)}</p>
        </div>
      </div>

      {!hasEnoughBalance ? (
        <div className="mt-3 flex flex-wrap items-center gap-3 rounded-xl border border-rose-200 bg-white px-3 py-2 text-sm text-rose-800">
          <span>Insufficient wallet balance. Please recharge before submitting.</span>
          <a href="/dashboard/agent/wallet" className="rounded-lg bg-rose-700 px-3 py-1.5 text-xs font-semibold text-white">
            Add Money
          </a>
        </div>
      ) : null}

      <input type="hidden" name="paymentStatus" value="PENDING" />
    </section>
  );
}
