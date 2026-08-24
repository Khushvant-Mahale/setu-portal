'use client';

import { useState } from 'react';

type ServiceOption = {
  id: string;
  name: string;
  code: string;
  isActive: boolean;
  description: string | null;
};

interface ServiceAccessSelectorProps {
  serviceOptions: ServiceOption[];
  assignedServiceIds: string[];
}

export function ServiceAccessSelector({ serviceOptions, assignedServiceIds }: ServiceAccessSelectorProps) {
  const [selectedIds, setSelectedIds] = useState<string[]>(() => {
    // If no services were previously assigned, default to ALL active/available services checked.
    if (assignedServiceIds.length === 0) {
      return serviceOptions.map((s) => s.id);
    }
    return assignedServiceIds;
  });

  const toggleAll = (checked: boolean) => {
    if (checked) {
      setSelectedIds(serviceOptions.map((s) => s.id));
    } else {
      setSelectedIds([]);
    }
  };

  const toggleService = (id: string, checked: boolean) => {
    if (checked) {
      setSelectedIds((prev) => [...prev, id]);
    } else {
      setSelectedIds((prev) => prev.filter((item) => item !== id));
    }
  };

  const allSelected = selectedIds.length === serviceOptions.length;

  return (
    <div className="space-y-4">
      {/* Tick/Untick All Button/Checkbox */}
      <div className="flex items-center gap-2 pb-2 border-b border-slate-200">
        <label className="inline-flex items-center gap-2 cursor-pointer text-sm font-semibold text-slate-700 select-none">
          <input
            type="checkbox"
            checked={allSelected}
            onChange={(e) => toggleAll(e.target.checked)}
            className="h-4 w-4 rounded border-slate-300 text-blue-600 focus:ring-blue-500"
          />
          <span>{allSelected ? 'Deselect All Services' : 'Select All Services'}</span>
        </label>
      </div>

      <div className="grid gap-3 md:grid-cols-2 xl:grid-cols-3">
        {serviceOptions.map((service) => {
          const isChecked = selectedIds.includes(service.id);
          return (
            <label
              key={service.id}
              className={`rounded-xl border px-4 py-3 text-sm cursor-pointer transition select-none ${
                isChecked
                  ? 'border-blue-200 bg-blue-50/50 text-blue-900'
                  : 'border-slate-200 bg-slate-50/50 text-slate-700 hover:bg-slate-50'
              }`}
            >
              <span className="flex items-start gap-3">
                <input
                  type="checkbox"
                  name="serviceIds"
                  value={service.id}
                  checked={isChecked}
                  onChange={(e) => toggleService(service.id, e.target.checked)}
                  className="mt-1 h-4 w-4 rounded border-slate-300 text-blue-600 focus:ring-blue-500"
                />
                <span>
                  <span className="block font-bold text-slate-900">{service.name}</span>
                  <span className="mt-1 block text-xs text-slate-500">
                    {service.code}
                    {service.isActive ? '' : ' | inactive service'}
                  </span>
                  {service.description ? (
                    <span className="mt-1 block text-xs text-slate-500">{service.description}</span>
                  ) : null}
                </span>
              </span>
            </label>
          );
        })}
      </div>
    </div>
  );
}
