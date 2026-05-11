import Link from 'next/link';
import { redirect } from 'next/navigation';
import { PortalUpdateCategory } from '@prisma/client';
import { SubmitButton } from '@/components/dashboard/submit-button';
import { getCurrentUser } from '@/lib/auth';
import { getAdminPortalUpdates } from '@/lib/updates';
import { createPortalUpdate, deletePortalUpdate, togglePortalUpdatePublish, updatePortalUpdate } from '@/app/(dashboard)/dashboard/admin/actions';

type AdminUpdatesPageProps = {
  searchParams?: Promise<{
    status?: string;
    message?: string;
    edit?: string;
  }>;
};

function formatDate(date: Date) {
  return new Intl.DateTimeFormat('en-IN', { dateStyle: 'medium' }).format(date);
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

export default async function AdminUpdatesPage({ searchParams }: AdminUpdatesPageProps) {
  const user = await getCurrentUser();
  if (!user || user.role !== 'ADMIN') {
    redirect('/login');
  }

  const resolved = await searchParams;
  const rows = await getAdminPortalUpdates();

  const isSuccess = resolved?.status === 'success';
  const hasMessage = Boolean(resolved?.message);
  const editId = resolved?.edit?.trim() || '';
  const editRow = editId ? rows.find((row) => row.id === editId) : null;

  return (
    <section className="space-y-5">
      <header className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
        <p className="text-xs font-semibold uppercase tracking-[0.16em] text-[#0b3b82]">Updates</p>
        <h3 className="mt-2 text-2xl font-semibold text-slate-950">Training / News Flash</h3>
        <p className="mt-2 max-w-3xl text-sm leading-6 text-slate-700">
          Publish official notices, training links, and portal updates for Cyber Agents. This module is content-only and does not affect application workflows.
        </p>
        <div className="mt-4 flex flex-wrap gap-2">
          <Link
            href="/dashboard/admin"
            className="rounded-xl border border-slate-300 bg-white px-4 py-2.5 text-sm font-semibold text-slate-800 transition hover:bg-slate-50"
          >
            Back to Admin Control Center
          </Link>
        </div>
      </header>

      {hasMessage ? (
        <p className={`rounded-xl border px-4 py-3 text-sm ${isSuccess ? 'border-emerald-300 bg-emerald-50 text-emerald-800' : 'border-rose-300 bg-rose-50 text-rose-800'}`}>
          {resolved?.message}
        </p>
      ) : null}

      <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
        <div className="mb-4">
          <p className="text-xs font-semibold uppercase tracking-[0.16em] text-[#0b3b82]">{editRow ? 'Edit Update' : 'Add Update'}</p>
          <h4 className="mt-2 text-xl font-semibold text-slate-950">{editRow ? `Update: ${editRow.title}` : 'Create a new update'}</h4>
          <p className="mt-2 text-sm text-slate-700">Only published updates are visible to Cyber Agents.</p>
        </div>

        <form action={editRow ? updatePortalUpdate : createPortalUpdate} className="space-y-4">
          <input type="hidden" name="redirectTo" value="/dashboard/admin/updates" />
          {editRow ? <input type="hidden" name="updateId" value={editRow.id} /> : null}

          <div className="grid gap-4 md:grid-cols-2">
            <label className="text-xs text-slate-700 md:col-span-2">
              <span className="mb-1 block uppercase tracking-[0.08em]">Title</span>
              <input
                name="title"
                defaultValue={editRow?.title ?? ''}
                className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 outline-none focus:border-blue-500 focus:ring-1 focus:ring-blue-500"
                placeholder="Example: Income certificate updated guidelines"
              />
            </label>

            <label className="text-xs text-slate-700">
              <span className="mb-1 block uppercase tracking-[0.08em]">Category</span>
              <select
                name="category"
                defaultValue={editRow?.category ?? 'PORTAL_UPDATES'}
                className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 outline-none focus:border-blue-500 focus:ring-1 focus:ring-blue-500"
              >
                <option value="NEW_GR_UPDATES">New GR Updates</option>
                <option value="FORM_FILLING_GUIDE">Form Filling Guide</option>
                <option value="PORTAL_UPDATES">Portal Updates</option>
                <option value="TRAINING_VIDEO">Training Video</option>
                <option value="IMPORTANT_NOTICE">Important Notice</option>
              </select>
            </label>

            <label className="text-xs text-slate-700">
              <span className="mb-1 block uppercase tracking-[0.08em]">Link / Video URL (optional)</span>
              <input
                name="linkUrl"
                defaultValue={editRow?.linkUrl ?? ''}
                className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 outline-none focus:border-blue-500 focus:ring-1 focus:ring-blue-500"
                placeholder="https://..."
              />
              <p className="mt-1 text-[11px] text-slate-500">Tip: Use a short link for YouTube videos.</p>
            </label>

            <label className="text-xs text-slate-700 md:col-span-2">
              <span className="mb-1 block uppercase tracking-[0.08em]">Description</span>
              <textarea
                name="description"
                defaultValue={editRow?.description ?? ''}
                rows={4}
                className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 outline-none focus:border-blue-500 focus:ring-1 focus:ring-blue-500"
                placeholder="Write the message or guide summary."
              />
            </label>

            <label className="text-xs text-slate-700">
              <span className="mb-1 block uppercase tracking-[0.08em]">Publish status</span>
              <select
                name="isPublished"
                defaultValue={editRow?.isPublished ? 'true' : 'false'}
                className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 outline-none focus:border-blue-500 focus:ring-1 focus:ring-blue-500"
              >
                <option value="false">Draft</option>
                <option value="true">Published</option>
              </select>
            </label>
          </div>

          <div className="flex flex-wrap items-center gap-3">
            <SubmitButton
              idleLabel={editRow ? 'Update' : 'Create'}
              pendingLabel="Saving..."
              className="rounded-xl bg-[#0b3b82] px-5 py-2.5 text-sm font-semibold text-white shadow-sm transition hover:bg-[#0a3370]"
            />
            {editRow ? (
              <Link href="/dashboard/admin/updates" className="rounded-xl border border-slate-300 bg-white px-4 py-2.5 text-sm font-semibold text-slate-800 transition hover:bg-slate-50">
                Cancel
              </Link>
            ) : null}
          </div>
        </form>
      </section>

      <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
        <div className="mb-4">
          <p className="text-xs font-semibold uppercase tracking-[0.16em] text-[#0b3b82]">Registry</p>
          <h4 className="mt-2 text-xl font-semibold text-slate-950">Published & Draft Updates</h4>
        </div>

        <div className="overflow-x-auto">
          <table className="min-w-full divide-y divide-slate-200 text-sm">
            <thead>
              <tr className="bg-slate-50 text-left text-xs font-semibold uppercase tracking-[0.08em] text-slate-600">
                <th className="px-4 py-3">Title</th>
                <th className="px-4 py-3">Category</th>
                <th className="px-4 py-3">Status</th>
                <th className="px-4 py-3">Created</th>
                <th className="px-4 py-3">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-200 text-slate-800">
              {rows.length === 0 ? (
                <tr>
                  <td colSpan={5} className="px-4 py-6 text-slate-600">
                    No updates created yet.
                  </td>
                </tr>
              ) : (
                rows.map((row) => (
                  <tr key={row.id}>
                    <td className="px-4 py-3">
                      <div className="font-semibold text-slate-950">{row.title}</div>
                      <div className="mt-1 text-xs text-slate-500">
                        {row.createdBy?.name ? `By ${row.createdBy.name} • ` : ''}
                        {row.linkUrl ? 'Link attached' : 'No link'}
                      </div>
                    </td>
                    <td className="px-4 py-3">{getCategoryLabel(row.category)}</td>
                    <td className="px-4 py-3">
                      <span className={`inline-flex rounded-full border px-2.5 py-1 text-xs font-semibold ${row.isPublished ? 'border-emerald-300 bg-emerald-50 text-emerald-700' : 'border-amber-300 bg-amber-50 text-amber-800'}`}>
                        {row.isPublished ? 'Published' : 'Draft'}
                      </span>
                    </td>
                    <td className="px-4 py-3 text-xs text-slate-500">{formatDate(row.createdAt)}</td>
                    <td className="px-4 py-3">
                      <div className="flex flex-wrap gap-2">
                        <Link href={`/dashboard/admin/updates?edit=${row.id}`} className="rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-xs font-semibold text-slate-800 transition hover:bg-slate-50">
                          Edit
                        </Link>
                        <form action={togglePortalUpdatePublish}>
                          <input type="hidden" name="updateId" value={row.id} />
                          <input type="hidden" name="nextIsPublished" value={row.isPublished ? 'false' : 'true'} />
                          <input type="hidden" name="redirectTo" value="/dashboard/admin/updates" />
                          <SubmitButton
                            idleLabel={row.isPublished ? 'Unpublish' : 'Publish'}
                            pendingLabel="Updating..."
                            className={`rounded-lg border px-3 py-1.5 text-xs font-semibold transition ${
                              row.isPublished
                                ? 'border-amber-300 bg-amber-50 text-amber-800 hover:bg-amber-100'
                                : 'border-emerald-300 bg-emerald-50 text-emerald-800 hover:bg-emerald-100'
                            }`}
                          />
                        </form>
                        <form action={deletePortalUpdate}>
                          <input type="hidden" name="updateId" value={row.id} />
                          <input type="hidden" name="redirectTo" value="/dashboard/admin/updates" />
                          <SubmitButton
                            idleLabel="Delete"
                            pendingLabel="Deleting..."
                            className="rounded-lg border border-rose-300 bg-rose-50 px-3 py-1.5 text-xs font-semibold text-rose-800 transition hover:bg-rose-100"
                          />
                        </form>
                      </div>
                    </td>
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
