'use client';

import { useState } from 'react';

type ServicePricingFieldsProps = {
  defaultServiceType?: 'REGULAR' | 'FAST';
  regularServiceFee: number;
  fastServiceFee: number;
};

export function ServicePricingFields({ defaultServiceType = 'REGULAR', regularServiceFee, fastServiceFee }: ServicePricingFieldsProps) {
  const [serviceType, setServiceType] = useState<'REGULAR' | 'FAST'>(defaultServiceType);
  const amount = serviceType === 'FAST' ? fastServiceFee : regularServiceFee;

  return (
    <section className="rounded-2xl border border-blue-200 bg-blue-50 p-4">
      <p className="text-sm font-semibold text-slate-900">Service Speed & Pricing</p>
      <div className="mt-3 grid gap-3 md:grid-cols-2">
        <label className="text-xs text-slate-700">
          <span className="mb-1 block uppercase tracking-[0.08em]">Service type</span>
          <select
            name="serviceType"
            value={serviceType}
            onChange={(event) => setServiceType(event.target.value === 'FAST' ? 'FAST' : 'REGULAR')}
            className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 outline-none focus:border-blue-500 focus:ring-1 focus:ring-blue-500"
          >
            <option value="REGULAR">Regular Service - ₹{regularServiceFee.toFixed(2)}</option>
            <option value="FAST">Fast Service - ₹{fastServiceFee.toFixed(2)}</option>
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
      <input type="hidden" name="paymentStatus" value="PENDING" />
    </section>
  );
}
