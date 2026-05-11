'use client';

import { useRouter } from 'next/navigation';
import { useState, useMemo } from 'react';
import { FileText, Shield, Award, Zap, CheckCircle, Lock, BarChart3, BriefcaseBusiness, Building2, Calculator, ClipboardList, Landmark, Layers, Wrench } from 'lucide-react';

type Service = {
  id: string;
  name: string;
  description?: string | null;
};

type ServiceSelectorProps = {
  services: Service[];
};

const ICON_MAP: Record<string, React.ReactNode> = {
  'caste': <Shield className="h-8 w-8 text-blue-600" />,
  'domicile': <Zap className="h-8 w-8 text-amber-600" />,
  'income': <BarChart3 className="h-8 w-8 text-emerald-600" />,
  'certificate': <FileText className="h-8 w-8 text-indigo-600" />,
  'award': <Award className="h-8 w-8 text-purple-600" />,
  'authentic': <CheckCircle className="h-8 w-8 text-green-600" />,
  'verify': <Lock className="h-8 w-8 text-red-600" />,
};

const COMING_SOON_CATEGORIES = [
  {
    name: 'Revenue Department',
    description: 'Civil registration and revenue certificate services planned for expansion.',
    examples: ['Birth Certificate', 'Death Certificate', 'Marriage Certificate'],
    icon: <Landmark className="h-7 w-7 text-slate-500" />,
  },
  {
    name: 'Land Records',
    description: 'Record extract and property document services will be added in later phases.',
    examples: ['7/12 Extract', 'City Survey Extract', 'Property Card'],
    icon: <Layers className="h-7 w-7 text-slate-500" />,
  },
  {
    name: 'Tax Services',
    description: 'Tax filing and identity-linked tax support services are planned.',
    examples: ['Income Tax Filing', 'PAN Services'],
    icon: <Calculator className="h-7 w-7 text-slate-500" />,
  },
  {
    name: 'Job Forms',
    description: 'Employment and verification form assistance will be available later.',
    examples: ['Police Verification', 'Job Application Forms'],
    icon: <BriefcaseBusiness className="h-7 w-7 text-slate-500" />,
  },
  {
    name: 'Exam Forms',
    description: 'Education and recruitment exam form support is planned for future rollout.',
    examples: ['Entrance Exam Forms', 'Recruitment Forms'],
    icon: <ClipboardList className="h-7 w-7 text-slate-500" />,
  },
  {
    name: 'Utility Services',
    description: 'Daily cyber cafe utility services will be expanded gradually.',
    examples: ['Document Formatting', 'Online Utility Requests'],
    icon: <Wrench className="h-7 w-7 text-slate-500" />,
  },
  {
    name: 'Other Online Services',
    description: 'Additional public-service workflows can be activated by administration later.',
    examples: ['Department Forms', 'General Online Applications'],
    icon: <Building2 className="h-7 w-7 text-slate-500" />,
  },
];

function getServiceIcon(serviceName: string) {
  const normalized = serviceName.toLowerCase();
  for (const [key, icon] of Object.entries(ICON_MAP)) {
    if (normalized.includes(key)) {
      return icon;
    }
  }
  return <FileText className="h-8 w-8 text-slate-500" />;
}

function getServiceCategory(serviceName: string) {
  const normalized = serviceName.toLowerCase();

  if (normalized.includes('ration')) {
    return 'Ration Card';
  }

  if (normalized.includes('shop') || normalized.includes('license')) {
    return 'License';
  }

  if (normalized.includes('certificate') || normalized.includes('senior citizen')) {
    return 'Certificate';
  }

  return 'Other Active Services';
}

export function ServiceSelector({ services }: ServiceSelectorProps) {
  const router = useRouter();
  const [searchQuery, setSearchQuery] = useState('');

  const filteredServices = useMemo(
    () =>
      services.filter((service) =>
        service.name.toLowerCase().includes(searchQuery.toLowerCase()),
      ),
    [services, searchQuery],
  );

  const groupedServices = useMemo(() => {
    const groups = new Map<string, Service[]>();

    filteredServices.forEach((service) => {
      const category = getServiceCategory(service.name);
      groups.set(category, [...(groups.get(category) ?? []), service]);
    });

    const categoryOrder = ['Certificate', 'Ration Card', 'License', 'Other Active Services'];
    return Array.from(groups.entries()).sort(([left], [right]) => {
      const leftIndex = categoryOrder.indexOf(left);
      const rightIndex = categoryOrder.indexOf(right);
      return (leftIndex === -1 ? 999 : leftIndex) - (rightIndex === -1 ? 999 : rightIndex);
    });
  }, [filteredServices]);

  const handleSelectService = (serviceId: string) => {
    const url = new URL(window.location.href);
    url.searchParams.set('serviceId', serviceId);
    router.push(url.toString().replace(url.origin, ''));
  };

  return (
    <div className="space-y-6">
      <section className="rounded-2xl border border-slate-200 bg-white p-5">
        <div className="flex flex-col gap-4 lg:flex-row lg:items-end lg:justify-between">
          <div>
            <p className="text-xs uppercase tracking-[0.16em] text-blue-600">Available Services</p>
            <h4 className="mt-2 text-xl font-semibold text-slate-900">Start a configured service application</h4>
            <p className="mt-1 text-sm text-slate-600">Only active services installed by admin are available for application creation.</p>
          </div>
          <label className="w-full text-sm font-semibold text-slate-900 lg:max-w-sm">
            Search Services
            <input
              type="text"
              placeholder="Search by service name..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="mt-2 w-full rounded-xl border border-slate-300 bg-white px-4 py-3 text-sm text-slate-900 outline-none placeholder:text-slate-500 focus:border-blue-500 focus:ring-1 focus:ring-blue-500"
            />
          </label>
        </div>

        {filteredServices.length === 0 ? (
          <div className="mt-5 rounded-xl border border-slate-200 bg-slate-50 px-6 py-10 text-center">
            <p className="text-slate-600">No active services found matching &quot;{searchQuery}&quot;.</p>
          </div>
        ) : (
          <div className="mt-5 space-y-6">
            {groupedServices.map(([category, categoryServices]) => (
              <section key={category} className="rounded-2xl border border-slate-200 bg-slate-50 p-4">
                <div className="flex items-center justify-between gap-3">
                  <h5 className="text-sm font-semibold uppercase tracking-[0.12em] text-slate-700">{category}</h5>
                  <span className="rounded-full border border-blue-200 bg-blue-50 px-2.5 py-1 text-[11px] font-semibold text-blue-700">
                    {categoryServices.length} active
                  </span>
                </div>
                <div className="mt-4 grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
                  {categoryServices.map((service) => (
                    <button
                      key={service.id}
                      onClick={() => handleSelectService(service.id)}
                      type="button"
                      className="group rounded-xl border border-slate-200 bg-white p-5 text-left shadow-sm transition hover:border-blue-300 hover:shadow-md"
                    >
                      <div className="mb-4 flex h-12 w-12 items-center justify-center rounded-lg bg-slate-100 group-hover:bg-blue-50">
                        {getServiceIcon(service.name)}
                      </div>
                      <h4 className="font-semibold text-slate-900 group-hover:text-blue-600">
                        {service.name}
                      </h4>
                      {service.description && (
                        <p className="mt-2 text-sm text-slate-600 group-hover:text-slate-700">
                          {service.description}
                        </p>
                      )}
                      <div className="mt-4 inline-flex rounded-lg border border-blue-300 bg-blue-50 px-3 py-1.5 text-xs font-semibold text-blue-700 group-hover:bg-blue-100">
                        Start Application
                      </div>
                    </button>
                  ))}
                </div>
              </section>
            ))}
          </div>
        )}
      </section>

      <section className="rounded-2xl border border-slate-200 bg-slate-50 p-5">
        <p className="text-xs uppercase tracking-[0.16em] text-slate-500">More Service Categories</p>
        <h4 className="mt-2 text-xl font-semibold text-slate-800">Coming Soon</h4>
        <p className="mt-1 text-sm text-slate-600">
          These are future expansion areas only. They are not active services and cannot be used to create applications yet.
        </p>

        <div className="mt-5 grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
          {COMING_SOON_CATEGORIES.map((category) => (
            <article key={category.name} className="rounded-xl border border-slate-200 bg-white/70 p-5 opacity-80 shadow-sm">
              <div className="flex items-start justify-between gap-3">
                <div className="flex h-12 w-12 items-center justify-center rounded-lg border border-slate-200 bg-slate-100">
                  {category.icon}
                </div>
                <span className="rounded-full border border-slate-300 bg-slate-100 px-2.5 py-1 text-[11px] font-semibold uppercase tracking-[0.08em] text-slate-600">
                  Coming Soon
                </span>
              </div>
              <h5 className="mt-4 font-semibold text-slate-800">{category.name}</h5>
              <p className="mt-2 text-sm text-slate-600">{category.description}</p>
              <div className="mt-3 text-xs text-slate-500">
                <span className="font-semibold text-slate-600">Examples: </span>
                {category.examples.join(', ')}
              </div>
              <button
                type="button"
                disabled
                className="mt-4 rounded-lg border border-slate-300 bg-slate-100 px-3 py-1.5 text-xs font-semibold text-slate-500"
              >
                Not Available Yet
              </button>
            </article>
          ))}
        </div>
      </section>
    </div>
  );
}
