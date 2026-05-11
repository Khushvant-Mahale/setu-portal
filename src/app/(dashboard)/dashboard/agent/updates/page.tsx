import Link from 'next/link';
import { redirect } from 'next/navigation';
import { PortalUpdateCategory } from '@prisma/client';
import { getCurrentUser } from '@/lib/auth';
import { getPortalUpdates } from '@/lib/updates';

type AgentUpdatesPageProps = {
  searchParams?: Promise<{
    category?: string;
  }>;
};

function formatDateTime(date: Date) {
  return new Intl.DateTimeFormat('en-IN', { dateStyle: 'medium', timeStyle: 'short' }).format(date);
}

function getCategoryLabel(category: PortalUpdateCategory) {
  switch (category) {
    case 'NEW_GR_UPDATES':
      return 'New GR Updates';
    case 'FORM_FILLING_GUIDE':
      return 'Form Filling Guide';
    case 'PORTAL_UPDATES':
      return 'Portal Updates';
    case 'TRAINING_VIDEO':
      return 'Training Video';
    case 'IMPORTANT_NOTICE':
      return 'Important Notice';
    default:
      return category;
  }
}

export default async function AgentUpdatesPage({ searchParams }: AgentUpdatesPageProps) {
  const user = await getCurrentUser();
  if (!user || user.role !== 'CYBER_AGENT') {
    redirect('/login');
  }

  const resolved = await searchParams;
  const selectedCategory = (resolved?.category?.trim().toUpperCase() as PortalUpdateCategory) || '';
  const categoryFilter = Object.values(PortalUpdateCategory).includes(selectedCategory as PortalUpdateCategory)
    ? (selectedCategory as PortalUpdateCategory)
    : null;

  const updates = await getPortalUpdates({ category: categoryFilter, publishedOnly: true, take: 30 });

  return (
    <section className="space-y-5">
      <header className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
        <p className="text-xs font-semibold uppercase tracking-[0.16em] text-[#0b3b82]">Updates</p>
        <h3 className="mt-2 text-2xl font-semibold text-slate-950">Training & Notices</h3>
        <p className="mt-2 max-w-3xl text-sm leading-6 text-slate-700">
          Latest GR updates, portal notices, and training links published by the administrator.
        </p>
        <div className="mt-4 flex flex-wrap items-center gap-2">
          <Link
            href="/dashboard/agent"
            className="rounded-xl border border-slate-300 bg-white px-4 py-2.5 text-sm font-semibold text-slate-800 transition hover:bg-slate-50"
          >
            Back to Dashboard
          </Link>
        </div>
      </header>

      <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
        <div className="flex flex-wrap items-end justify-between gap-3">
          <div>
            <p className="text-xs font-semibold uppercase tracking-[0.16em] text-[#0b3b82]">Filters</p>
            <h4 className="mt-2 text-lg font-semibold text-slate-950">Category</h4>
          </div>
          <form className="flex flex-wrap items-end gap-3">
            <label className="block">
              <span className="text-xs font-semibold uppercase tracking-[0.14em] text-slate-600">Category</span>
              <select
                name="category"
                defaultValue={categoryFilter ?? ''}
                className="mt-2 w-64 rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm text-slate-700"
              >
                <option value="">All categories</option>
                <option value="NEW_GR_UPDATES">New GR Updates</option>
                <option value="FORM_FILLING_GUIDE">Form Filling Guide</option>
                <option value="PORTAL_UPDATES">Portal Updates</option>
                <option value="TRAINING_VIDEO">Training Video</option>
                <option value="IMPORTANT_NOTICE">Important Notice</option>
              </select>
            </label>
            <button type="submit" className="rounded-xl bg-[#0b3b82] px-5 py-2.5 text-sm font-semibold text-white shadow-sm transition hover:bg-[#0a3370]">
              Apply
            </button>
            <Link href="/dashboard/agent/updates" className="rounded-xl border border-slate-300 bg-white px-4 py-2.5 text-sm font-semibold text-slate-800 transition hover:bg-slate-50">
              Reset
            </Link>
          </form>
        </div>
      </section>

      <section className="space-y-4">
        {updates.length === 0 ? (
          <div className="rounded-2xl border border-slate-200 bg-white p-6 text-sm text-slate-700 shadow-sm">
            No updates published yet.
          </div>
        ) : (
          updates.map((update) => (
            <article key={update.id} className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div>
                  <p className="text-xs font-semibold uppercase tracking-[0.14em] text-slate-500">{getCategoryLabel(update.category)}</p>
                  <h4 className="mt-2 text-lg font-semibold text-slate-950">{update.title}</h4>
                  <p className="mt-2 whitespace-pre-line text-sm leading-6 text-slate-700">{update.description}</p>
                </div>
                <div className="text-right text-xs text-slate-500">
                  <div>{formatDateTime(update.createdAt)}</div>
                  {update.createdBy?.name ? <div className="mt-1">By {update.createdBy.name}</div> : null}
                </div>
              </div>

              {update.linkUrl ? (
                <div className="mt-4">
                  <a
                    href={update.linkUrl}
                    target="_blank"
                    rel="noreferrer"
                    className="inline-flex rounded-xl border border-slate-300 bg-white px-4 py-2 text-sm font-semibold text-[#0b3b82] transition hover:bg-slate-50"
                  >
                    Open Link / Video
                  </a>
                </div>
              ) : null}
            </article>
          ))
        )}
      </section>
    </section>
  );
}

