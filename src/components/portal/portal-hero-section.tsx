import { ServiceCategorySection, type ServiceItem } from '@/components/portal/service-category-section';

type ServiceCategory = {
  title: string;
  services: ServiceItem[];
};

type PortalHeroSectionProps = {
  categories: ServiceCategory[];
};

export function PortalHeroSection({ categories }: PortalHeroSectionProps) {
  return (
    <section className="space-y-7 text-slate-100 xl:pr-4">
      <div className="max-w-4xl">
        <p className="inline-flex rounded-full border border-white/30 bg-white/10 px-3 py-1 text-xs font-semibold uppercase tracking-[0.28em] text-sky-100">
          Setu Portal
        </p>
        <h1 className="mt-4 text-5xl font-extrabold leading-[1.02] text-white sm:text-6xl lg:text-7xl">E-Seva Services Hub</h1>
        <h2 className="mt-3 text-[1.65rem] font-semibold leading-tight text-sky-50 sm:text-[2rem]">Maharashtra E-Seva Portal</h2>
        <p className="mt-4 max-w-3xl text-sm leading-7 text-slate-100/95 sm:text-base sm:leading-8">
          Access certificates, welfare services, utility tools, and application tracking through one trusted public service portal.
        </p>

        <div className="mt-5 flex flex-wrap gap-2 text-xs font-semibold uppercase tracking-[0.16em] text-sky-100/95 sm:gap-3">
          <span className="rounded-full border border-white/25 bg-white/10 px-3 py-1.5">Digital services</span>
          <span className="rounded-full border border-white/25 bg-white/10 px-3 py-1.5">Document workflows</span>
          <span className="rounded-full border border-white/25 bg-white/10 px-3 py-1.5">Role-based processing</span>
        </div>
      </div>

      <div className="overflow-hidden rounded-[2rem] border border-white/30 bg-gradient-to-b from-[#1b3f9b]/60 via-[#11337f]/60 to-[#0f2a69]/60 shadow-[0_30px_80px_rgba(1,9,33,0.55)] ring-1 ring-white/10 backdrop-blur-lg">
        <div className="border-b border-white/20 bg-white/10 px-5 py-4 sm:px-7">
          <p className="text-sm font-semibold tracking-[0.06em] text-white sm:text-base">Public Service Categories</p>
          <p className="mt-1 text-xs text-sky-100/85 sm:text-sm">Select a service tile to continue with online or assisted processing.</p>
        </div>
        <div className="space-y-6 px-4 py-5 sm:px-6 sm:py-6 lg:px-7">
          {categories.map((category) => (
            <ServiceCategorySection key={category.title} title={category.title} services={category.services} />
          ))}
        </div>
      </div>
    </section>
  );
}
