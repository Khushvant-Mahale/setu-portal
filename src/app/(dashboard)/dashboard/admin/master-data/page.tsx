import Link from 'next/link';
import { redirect } from 'next/navigation';
import { getCurrentUser } from '@/lib/auth';
import { getMasterDataSummary } from '@/lib/master-data';

function formatDateTime(date: Date) {
  return new Intl.DateTimeFormat('en-IN', {
    dateStyle: 'medium',
    timeStyle: 'short',
  }).format(date);
}

function SummaryCard({ label, value, helper }: { label: string; value: number | string; helper?: string }) {
  return (
    <article className="rounded-xl border border-slate-200 bg-white p-4 shadow-sm">
      <p className="text-xs font-semibold uppercase tracking-[0.14em] text-slate-600">{label}</p>
      <p className="mt-3 text-3xl font-semibold text-slate-950">{value}</p>
      {helper ? <p className="mt-2 text-xs leading-5 text-slate-600">{helper}</p> : null}
    </article>
  );
}

export default async function AdminMasterDataPage() {
  const user = await getCurrentUser();

  if (!user || user.role !== 'ADMIN') {
    redirect('/login');
  }

  const summary = await getMasterDataSummary();

  return (
    <section className="space-y-5">
      <header className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
        <div className="flex flex-col gap-4 lg:flex-row lg:items-start lg:justify-between">
          <div>
            <p className="text-xs font-semibold uppercase tracking-[0.16em] text-[#0b3b82]">Master Data</p>
            <h3 className="mt-2 text-2xl font-semibold text-slate-950">Maharashtra Location Master</h3>
            <p className="mt-2 max-w-3xl text-sm leading-6 text-slate-700">
              District, taluka, and village/town records used by all metadata-driven service forms.
            </p>
          </div>
          <Link href="/dashboard/admin" className="rounded-xl border border-slate-300 bg-white px-4 py-2.5 text-sm font-semibold text-slate-800 transition hover:bg-slate-50">
            Back to Admin Control Center
          </Link>
        </div>
      </header>

      <section className="grid gap-4 md:grid-cols-3">
        <SummaryCard label="Districts" value={summary.districtCount} helper="Active district records available to forms." />
        <SummaryCard label="Talukas / Sub-districts" value={summary.talukaCount} helper="Active taluka records linked to districts." />
        <SummaryCard label="Villages / Towns" value={summary.villageCount} helper="Active village and town records linked to talukas." />
      </section>

      <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
        <p className="text-xs font-semibold uppercase tracking-[0.16em] text-[#0b3b82]">Import Status</p>
        <h4 className="mt-2 text-xl font-semibold text-slate-950">Latest Master Data Import</h4>
        {summary.latestImport ? (
          <dl className="mt-4 grid gap-3 md:grid-cols-2 xl:grid-cols-4">
            <div className="rounded-xl border border-slate-200 bg-slate-50 px-4 py-3">
              <dt className="text-xs font-semibold uppercase tracking-[0.12em] text-slate-600">Imported At</dt>
              <dd className="mt-2 text-sm font-semibold text-slate-950">{formatDateTime(summary.latestImport.createdAt)}</dd>
            </div>
            <div className="rounded-xl border border-slate-200 bg-slate-50 px-4 py-3">
              <dt className="text-xs font-semibold uppercase tracking-[0.12em] text-slate-600">District Rows</dt>
              <dd className="mt-2 text-sm font-semibold text-slate-950">{summary.latestImport.districtCount}</dd>
            </div>
            <div className="rounded-xl border border-slate-200 bg-slate-50 px-4 py-3">
              <dt className="text-xs font-semibold uppercase tracking-[0.12em] text-slate-600">Taluka Rows</dt>
              <dd className="mt-2 text-sm font-semibold text-slate-950">{summary.latestImport.talukaCount}</dd>
            </div>
            <div className="rounded-xl border border-slate-200 bg-slate-50 px-4 py-3">
              <dt className="text-xs font-semibold uppercase tracking-[0.12em] text-slate-600">Village Rows</dt>
              <dd className="mt-2 text-sm font-semibold text-slate-950">{summary.latestImport.villageCount}</dd>
            </div>
          </dl>
        ) : (
          <p className="mt-4 rounded-xl border border-amber-200 bg-amber-50 px-4 py-3 text-sm text-amber-800">
            No import has been recorded yet. Add official CSV files under <span className="font-semibold">data/master</span> and run <span className="font-semibold">npm run master:import</span>.
          </p>
        )}
      </section>

      <section className="rounded-2xl border border-slate-200 bg-slate-50 p-5 shadow-sm">
        <p className="text-xs font-semibold uppercase tracking-[0.16em] text-[#0b3b82]">CSV Format</p>
        <h4 className="mt-2 text-xl font-semibold text-slate-950">Import Instructions</h4>
        <div className="mt-4 grid gap-3 text-sm text-slate-700 lg:grid-cols-3">
          <div className="rounded-xl border border-slate-200 bg-white p-4">
            <p className="font-semibold text-slate-950">maharashtra-districts.csv</p>
            <p className="mt-2">districtCode, districtNameEn, districtNameMr</p>
          </div>
          <div className="rounded-xl border border-slate-200 bg-white p-4">
            <p className="font-semibold text-slate-950">maharashtra-talukas.csv</p>
            <p className="mt-2">talukaCode, talukaNameEn, talukaNameMr, districtCode</p>
          </div>
          <div className="rounded-xl border border-slate-200 bg-white p-4">
            <p className="font-semibold text-slate-950">maharashtra-villages.csv</p>
            <p className="mt-2">villageCode, villageNameEn, villageNameMr, talukaCode, districtCode, pincode, isUrban</p>
          </div>
        </div>
      </section>
    </section>
  );
}
