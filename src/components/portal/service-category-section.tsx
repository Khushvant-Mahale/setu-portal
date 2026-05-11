import type { LucideIcon } from 'lucide-react';
import { ServiceGridCard } from '@/components/portal/service-grid-card';

export type ServiceItem = {
  label: string;
  href: string;
  icon: LucideIcon;
};

type ServiceCategorySectionProps = {
  title: string;
  services: ServiceItem[];
};

export function ServiceCategorySection({ title, services }: ServiceCategorySectionProps) {
  return (
    <section className="space-y-4">
      <div className="flex items-center justify-between gap-2">
        <h3 className="text-sm font-semibold tracking-[0.04em] text-white sm:text-base">{title}</h3>
        <span className="rounded-full border border-white/25 bg-white/10 px-2.5 py-1 text-[11px] font-semibold uppercase tracking-[0.08em] text-sky-100">
          {services.length} services
        </span>
      </div>
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4">
        {services.map((service) => (
          <ServiceGridCard key={service.label} label={service.label} href={service.href} icon={service.icon} />
        ))}
      </div>
    </section>
  );
}
