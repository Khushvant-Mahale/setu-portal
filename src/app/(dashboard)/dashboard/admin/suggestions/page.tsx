import Link from 'next/link';
import { redirect } from 'next/navigation';
import { updateFeedbackStatusAction } from '@/app/(dashboard)/dashboard/suggestions/actions';
import { getCurrentUser } from '@/lib/auth';
import { getAllAdminFeedbacks } from '@/lib/feedback';

export default async function AdminSuggestionsPage({
  searchParams,
}: {
  searchParams: Promise<{ status?: string; message?: string }>;
}) {
  const user = await getCurrentUser();
  if (!user || user.role !== 'ADMIN') {
    redirect('/login');
  }

  const resolvedSearchParams = await searchParams;
  const items = await getAllAdminFeedbacks();

  return (
    <div className="space-y-6">
      <header className="relative overflow-hidden rounded-2xl bg-gradient-to-r from-blue-700 via-indigo-700 to-slate-900 p-6 text-white shadow-lg border border-white/10">
        <div className="absolute -right-10 -top-10 h-40 w-40 rounded-full bg-blue-400/20 blur-2xl pointer-events-none" />
        <div className="relative z-10 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <span className="inline-flex items-center gap-2 rounded-full bg-white/15 backdrop-blur-md px-3 py-1 text-xs font-bold uppercase tracking-wider text-amber-300 border border-white/20 mb-2">
              <span>Admin Control Center</span>
            </span>
            <h2 className="text-2xl font-bold text-white leading-tight">User Suggestions & Support Reports Control Center</h2>
            <p className="mt-1 text-xs sm:text-sm text-slate-200">Review user-submitted tickets, provide official replies, and update resolution status.</p>
          </div>
          <Link
            href="/dashboard/suggestions"
            className="inline-flex items-center gap-2 rounded-xl bg-white/10 hover:bg-white/20 px-4 py-2.5 text-xs font-bold text-white border border-white/20 transition backdrop-blur-md shrink-0 w-fit"
          >
            <span>View Public Feed</span>
          </Link>
        </div>
      </header>

      {resolvedSearchParams.message && (
        <div
          className={`rounded-xl border p-4 text-sm font-medium ${
            resolvedSearchParams.status === 'error'
              ? 'border-red-200 bg-red-50 text-red-800'
              : 'border-emerald-200 bg-emerald-50 text-emerald-800'
          }`}
        >
          {resolvedSearchParams.message}
        </div>
      )}

      <div className="space-y-4">
        {items.length === 0 ? (
          <div className="rounded-2xl border border-slate-200 bg-white p-8 text-center text-sm font-medium text-slate-500 shadow-sm">
            No suggestions or support reports found.
          </div>
        ) : (
          items.map((item) => (
            <article key={item.id} className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm space-y-4">
              <div className="flex flex-wrap items-start justify-between gap-3 border-b border-slate-100 pb-3">
                <div className="space-y-1">
                  <div className="flex items-center gap-2">
                    <span
                      className={`px-2.5 py-0.5 text-[11px] font-bold uppercase rounded-full ${
                        item.type === 'SUGGESTION' ? 'bg-amber-100 text-amber-800' : 'bg-rose-100 text-rose-800'
                      }`}
                    >
                      {item.type}
                    </span>
                    <h3 className="text-base font-bold text-slate-900">{item.title}</h3>
                  </div>
                  <p className="text-xs text-slate-500">
                    Submitted by <span className="font-bold text-slate-800">{item.user.name}</span> ({item.user.email}) • Role: <span className="font-semibold">{item.user.role}</span>
                  </p>
                </div>

                <div className="flex items-center gap-2">
                  <span
                    className={`px-3 py-1 text-xs font-bold uppercase rounded-full ${
                      item.status === 'RESOLVED'
                        ? 'bg-emerald-100 text-emerald-800'
                        : item.status === 'IN_REVIEW'
                        ? 'bg-blue-100 text-blue-800'
                        : item.status === 'DISMISSED'
                        ? 'bg-slate-200 text-slate-700'
                        : 'bg-amber-100 text-amber-800'
                    }`}
                  >
                    {item.status.replace(/_/g, ' ')}
                  </span>
                </div>
              </div>

              <div className="text-sm text-slate-800 whitespace-pre-line bg-slate-50 p-4 rounded-xl border border-slate-100">
                {item.description}
              </div>

              {/* Admin Action Form */}
              <form action={updateFeedbackStatusAction} className="rounded-xl border border-slate-200 bg-slate-50/70 p-4 space-y-3">
                <input type="hidden" name="id" value={item.id} />
                <input type="hidden" name="redirectTo" value="/dashboard/admin/suggestions" />

                <div className="grid gap-4 md:grid-cols-3">
                  <div>
                    <label className="block text-xs font-bold uppercase tracking-[0.08em] text-slate-700 mb-1">Update Status</label>
                    <select
                      name="status"
                      defaultValue={item.status}
                      className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 outline-none focus:border-blue-500"
                    >
                      <option value="PENDING">PENDING</option>
                      <option value="IN_REVIEW">IN REVIEW</option>
                      <option value="RESOLVED">RESOLVED</option>
                      <option value="DISMISSED">DISMISSED</option>
                    </select>
                  </div>

                  <div className="md:col-span-2">
                    <label className="block text-xs font-bold uppercase tracking-[0.08em] text-slate-700 mb-1">Admin Response / Note</label>
                    <input
                      type="text"
                      name="adminResponse"
                      defaultValue={item.adminResponse ?? ''}
                      placeholder="Type official response to show user and community..."
                      className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 outline-none focus:border-blue-500"
                    />
                  </div>
                </div>

                <div className="flex justify-end pt-1">
                  <button
                    type="submit"
                    className="rounded-lg bg-blue-600 px-4 py-2 text-xs font-bold text-white transition hover:bg-blue-700 shadow-sm"
                  >
                    Save Response & Status
                  </button>
                </div>
              </form>
            </article>
          ))
        )}
      </div>
    </div>
  );
}
