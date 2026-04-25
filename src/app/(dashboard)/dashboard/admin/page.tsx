import Link from 'next/link';
import { redirect } from 'next/navigation';
import { createAdminService, installIncomeCertificateService } from '@/app/(dashboard)/dashboard/admin/actions';
import { getCurrentUser } from '@/lib/auth';
import { prisma } from '@/lib/prisma';

type AdminPageProps = {
  searchParams?: Promise<{
    status?: string;
    message?: string;
  }>;
};

const FIELD_JSON_EXAMPLE = `[
  {
    "label": "Applicant Name",
    "key": "applicant_name",
    "fieldType": "TEXT",
    "isRequired": true,
    "placeholder": "Enter full name"
  },
  {
    "label": "Date of Birth",
    "key": "dob",
    "fieldType": "DATE",
    "isRequired": true
  }
]`;

const DOCUMENT_JSON_EXAMPLE = `[
  {
    "name": "Aadhaar Card",
    "key": "aadhaar_card",
    "category": "REQUIRED",
    "isRequired": true,
    "acceptedTypes": ["application/pdf", "image/jpeg", "image/png"]
  }
]`;

export default async function AdminDashboardPage({ searchParams }: AdminPageProps) {
  const user = await getCurrentUser();

  if (!user || user.role !== 'ADMIN') {
    redirect('/login');
  }

  const resolvedSearchParams = await searchParams;
  const services = await prisma.service.findMany({
    include: {
      fields: {
        where: {
          isActive: true,
        },
        select: {
          id: true,
        },
      },
      documents: {
        select: {
          id: true,
        },
      },
      applications: {
        select: {
          id: true,
        },
      },
    },
    orderBy: {
      createdAt: 'desc',
    },
  });

  const isSuccess = resolvedSearchParams?.status === 'success';
  const hasMessage = Boolean(resolvedSearchParams?.message);

  return (
    <section className="space-y-5">
      <header className="rounded-2xl border border-white/10 bg-white/5 p-5">
        <p className="text-xs uppercase tracking-[0.16em] text-sky-300">Admin Service Management</p>
        <h3 className="mt-2 text-2xl font-semibold text-white">Portal Service Administration</h3>
        <p className="mt-2 text-sm text-slate-300">
          Configure active services, define metadata-based service forms, and make them available for assisted and citizen-side application workflows.
        </p>
        <div className="mt-4 flex flex-wrap gap-2">
          <form action={installIncomeCertificateService}>
            <button
              type="submit"
              className="rounded-xl border border-emerald-300/40 bg-emerald-500/10 px-4 py-2.5 text-sm font-semibold text-emerald-200 transition hover:bg-emerald-500/20"
            >
              Install Income Certificate Service
            </button>
          </form>
          <Link href="/dashboard/admin/users" className="rounded-xl border border-white/15 px-4 py-2.5 text-sm font-semibold text-slate-100 transition hover:bg-white/10">
            Manage Internal Users
          </Link>
        </div>
      </header>

      {hasMessage ? (
        <p
          className={`rounded-xl border px-4 py-3 text-sm ${
            isSuccess ? 'border-emerald-300/40 bg-emerald-500/10 text-emerald-200' : 'border-red-300/40 bg-red-500/10 text-red-200'
          }`}
        >
          {resolvedSearchParams?.message}
        </p>
      ) : null}

      <form action={createAdminService} className="space-y-4 rounded-2xl border border-white/10 bg-slate-900/70 p-5">
        <div className="grid gap-3 md:grid-cols-2">
          <label className="text-xs text-slate-300">
            <span className="mb-1 block uppercase tracking-[0.08em]">Service code</span>
            <input
              name="code"
              required
              placeholder="INCOME_CERT"
              className="w-full rounded-lg border border-white/15 bg-slate-950/70 px-3 py-2 text-sm text-white outline-none focus:border-sky-300"
            />
          </label>

          <label className="text-xs text-slate-300">
            <span className="mb-1 block uppercase tracking-[0.08em]">Service name</span>
            <input
              name="name"
              required
              placeholder="Income Certificate"
              className="w-full rounded-lg border border-white/15 bg-slate-950/70 px-3 py-2 text-sm text-white outline-none focus:border-sky-300"
            />
          </label>

          <label className="text-xs text-slate-300 md:col-span-2">
            <span className="mb-1 block uppercase tracking-[0.08em]">Description</span>
            <textarea
              name="description"
              rows={3}
              placeholder="Purpose and processing notes"
              className="w-full rounded-lg border border-white/15 bg-slate-950/70 px-3 py-2 text-sm text-white outline-none focus:border-sky-300"
            />
          </label>

          <label className="text-xs text-slate-300">
            <span className="mb-1 block uppercase tracking-[0.08em]">Turnaround days</span>
            <input
              name="turnaroundDays"
              type="number"
              min={0}
              placeholder="7"
              className="w-full rounded-lg border border-white/15 bg-slate-950/70 px-3 py-2 text-sm text-white outline-none focus:border-sky-300"
            />
          </label>
        </div>

        <label className="text-xs text-slate-300">
          <span className="mb-1 block uppercase tracking-[0.08em]">Dynamic fields JSON (optional)</span>
          <textarea
            name="fieldsJson"
            rows={10}
            defaultValue={FIELD_JSON_EXAMPLE}
            className="w-full rounded-lg border border-white/15 bg-slate-950/70 px-3 py-2 text-xs text-white outline-none focus:border-sky-300"
          />
        </label>

        <label className="text-xs text-slate-300">
          <span className="mb-1 block uppercase tracking-[0.08em]">Document rules JSON (optional)</span>
          <textarea
            name="documentsJson"
            rows={8}
            defaultValue={DOCUMENT_JSON_EXAMPLE}
            className="w-full rounded-lg border border-white/15 bg-slate-950/70 px-3 py-2 text-xs text-white outline-none focus:border-sky-300"
          />
        </label>

        <button
          type="submit"
          className="rounded-xl bg-sky-500 px-4 py-2.5 text-sm font-semibold text-slate-950 transition hover:bg-sky-400"
        >
          Create Active Service
        </button>
      </form>

      <section className="overflow-hidden rounded-2xl border border-white/10 bg-slate-900/70">
        <div className="overflow-x-auto">
          <table className="min-w-full divide-y divide-white/10 text-sm">
            <thead>
              <tr className="text-left text-xs uppercase tracking-[0.08em] text-slate-400">
                <th className="px-4 py-3">Service</th>
                <th className="px-4 py-3">Code</th>
                <th className="px-4 py-3">Status</th>
                <th className="px-4 py-3">Fields</th>
                <th className="px-4 py-3">Documents</th>
                <th className="px-4 py-3">Applications</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-white/5 text-slate-200">
              {services.length === 0 ? (
                <tr>
                  <td colSpan={6} className="px-4 py-6 text-slate-400">
                    No services configured yet.
                  </td>
                </tr>
              ) : (
                services.map((service) => (
                  <tr key={service.id}>
                    <td className="px-4 py-3 font-medium text-slate-100">{service.name}</td>
                    <td className="px-4 py-3">{service.code}</td>
                    <td className="px-4 py-3">
                      <span
                        className={`inline-flex rounded-full border px-2.5 py-1 text-xs font-semibold ${
                          service.isActive
                            ? 'border-emerald-300 bg-emerald-100 text-emerald-700'
                            : 'border-rose-300 bg-rose-100 text-rose-700'
                        }`}
                      >
                        {service.isActive ? 'Active' : 'Inactive'}
                      </span>
                    </td>
                    <td className="px-4 py-3">{service.fields.length}</td>
                    <td className="px-4 py-3">{service.documents.length}</td>
                    <td className="px-4 py-3">{service.applications.length}</td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </section>
    </section>
  );
}
