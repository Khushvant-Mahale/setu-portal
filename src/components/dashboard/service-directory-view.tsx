import Link from 'next/link';
import type { DirectoryCategoryWithCounts, DirectoryServiceWithLink } from '@/lib/service-directory';

type ServiceDirectoryViewProps = {
  categories: DirectoryCategoryWithCounts[];
  role: 'agent' | 'user';
};

function getStatusBadge(status: DirectoryServiceWithLink['status'], canStart: boolean) {
  if (canStart) {
    return 'border-emerald-200 bg-emerald-50 text-emerald-800';
  }

  if (status === 'EXTERNAL') {
    return 'border-blue-200 bg-blue-50 text-blue-800';
  }

  return 'border-slate-200 bg-slate-100 text-slate-600';
}

function getStatusLabel(status: DirectoryServiceWithLink['status'], canStart: boolean) {
  if (canStart) return 'Available';
  if (status === 'EXTERNAL') return 'External Link';
  return 'Coming Soon';
}

function getStartHref(role: 'agent' | 'user', serviceId: string) {
  return role === 'agent' ? `/dashboard/agent/new?serviceId=${serviceId}` : `/dashboard/user/new?serviceId=${serviceId}`;
}

function getInfoHref(role: 'agent' | 'user', service: DirectoryServiceWithLink) {
  if (service.externalUrl?.startsWith('/dashboard/agent') && role === 'agent') {
    return service.externalUrl;
  }

  if (service.externalUrl?.startsWith('/dashboard/agent') && role === 'user') {
    return null;
  }

  return service.externalUrl ?? null;
}

export function ServiceDirectoryView({ categories, role }: ServiceDirectoryViewProps) {
  return (
    <section className="space-y-5">
      <header className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
        <p className="text-xs font-semibold uppercase tracking-[0.16em] text-[#0b3b82]">Service Directory</p>
        <h3 className="mt-2 text-2xl font-semibold text-slate-950">All Services Directory</h3>
        <p className="mt-2 max-w-4xl text-sm leading-6 text-slate-700">
          Browse available Setu services, future service categories, and official-link placeholders in one UMANG-style directory. Only configured active services can start applications.
        </p>
        <div className="mt-4 rounded-xl border border-amber-200 bg-amber-50 px-4 py-3 text-sm text-amber-900">
          No UMANG, DigiLocker, PayGov, or private government account integration is active here. Coming soon and external rows are informational only.
        </div>
      </header>

      <section className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
        {categories.map((category) => {
          const statusLabel = category.availableCount > 0 ? 'Available' : category.externalCount > 0 ? 'External' : 'Coming Soon';
          const statusClass =
            category.availableCount > 0
              ? 'border-emerald-200 bg-emerald-50 text-emerald-800'
              : category.externalCount > 0
                ? 'border-blue-200 bg-blue-50 text-blue-800'
                : 'border-slate-200 bg-slate-100 text-slate-600';

          return (
            <a key={category.name} href={`#${category.name.replace(/[^a-zA-Z0-9]+/g, '-').toLowerCase()}`} className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm transition hover:border-blue-200 hover:shadow-md">
              <div className="flex items-start justify-between gap-3">
                <h4 className="font-semibold text-slate-950">{category.name}</h4>
                <span className={`rounded-full border px-2.5 py-1 text-[11px] font-semibold ${statusClass}`}>{statusLabel}</span>
              </div>
              <p className="mt-2 text-sm leading-5 text-slate-600">{category.description}</p>
              <div className="mt-3 flex flex-wrap gap-2 text-[11px] font-semibold">
                <span className="rounded-full bg-emerald-50 px-2 py-1 text-emerald-800">{category.availableCount} available</span>
                <span className="rounded-full bg-slate-100 px-2 py-1 text-slate-700">{category.comingSoonCount} coming soon</span>
                {category.externalCount ? <span className="rounded-full bg-blue-50 px-2 py-1 text-blue-800">{category.externalCount} external</span> : null}
              </div>
            </a>
          );
        })}
      </section>

      <section className="space-y-5">
        {categories.map((category) => (
          <article key={category.name} id={category.name.replace(/[^a-zA-Z0-9]+/g, '-').toLowerCase()} className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
            <div className="border-b border-slate-200 bg-slate-50 px-5 py-4">
              <p className="text-xs font-semibold uppercase tracking-[0.16em] text-[#0b3b82]">Category</p>
              <h4 className="mt-1 text-xl font-semibold text-slate-950">{category.name}</h4>
              <p className="mt-1 text-sm text-slate-600">{category.description}</p>
            </div>

            <div className="grid gap-4 p-5 lg:grid-cols-2">
              {category.services.map((service) => {
                const canStart = service.status === 'AVAILABLE' && Boolean(service.linkedService);
                const infoHref = getInfoHref(role, service);

                return (
                  <div key={`${category.name}-${service.name}`} className={`rounded-2xl border p-4 ${canStart ? 'border-emerald-200 bg-white' : 'border-slate-200 bg-slate-50'}`}>
                    <div className="flex flex-wrap items-start justify-between gap-3">
                      <div>
                        <h5 className="font-semibold text-slate-950">{service.linkedService?.name ?? service.name}</h5>
                        <p className="mt-1 text-sm leading-5 text-slate-600">{service.description}</p>
                      </div>
                      <span className={`rounded-full border px-2.5 py-1 text-[11px] font-semibold ${getStatusBadge(service.status, canStart)}`}>{getStatusLabel(service.status, canStart)}</span>
                    </div>

                    <dl className="mt-4 grid gap-3 text-xs text-slate-600 sm:grid-cols-3">
                      <div className="rounded-xl border border-slate-200 bg-white p-3">
                        <dt className="font-semibold uppercase tracking-[0.08em] text-slate-500">Documents</dt>
                        <dd className="mt-1">{service.requiredDocuments.join(', ')}</dd>
                      </div>
                      <div className="rounded-xl border border-slate-200 bg-white p-3">
                        <dt className="font-semibold uppercase tracking-[0.08em] text-slate-500">Fee</dt>
                        <dd className="mt-1">{service.feeNote}</dd>
                      </div>
                      <div className="rounded-xl border border-slate-200 bg-white p-3">
                        <dt className="font-semibold uppercase tracking-[0.08em] text-slate-500">Time</dt>
                        <dd className="mt-1">{service.processingTime}</dd>
                      </div>
                    </dl>

                    <div className="mt-4 flex flex-wrap gap-2">
                      {canStart && service.linkedService ? (
                        <Link href={getStartHref(role, service.linkedService.id)} className="rounded-xl bg-[#0b3b82] px-4 py-2 text-sm font-semibold text-white transition hover:bg-[#092f68]">
                          Start Application
                        </Link>
                      ) : infoHref ? (
                        <Link href={infoHref} className="rounded-xl border border-blue-200 bg-blue-50 px-4 py-2 text-sm font-semibold text-blue-800 transition hover:bg-blue-100">
                          {service.status === 'EXTERNAL' ? 'Open Official Website' : 'View Details'}
                        </Link>
                      ) : service.status === 'EXTERNAL' ? (
                        <button type="button" disabled className="rounded-xl border border-blue-100 bg-blue-50 px-4 py-2 text-sm font-semibold text-blue-500 opacity-80">
                          Official link will be added
                        </button>
                      ) : (
                        <button type="button" disabled className="rounded-xl border border-slate-200 bg-slate-100 px-4 py-2 text-sm font-semibold text-slate-500">
                          Coming Soon
                        </button>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          </article>
        ))}
      </section>
    </section>
  );
}
