import { redirect } from 'next/navigation';
import { createFeedbackAction } from './actions';
import { getCurrentUser } from '@/lib/auth';
import { getPublicFeedbacks, getUserFeedbacks } from '@/lib/feedback';
import { SuggestionsTabbedView } from '@/components/dashboard/suggestions-tabbed-view';

export default async function SuggestionsPage({
  searchParams,
}: {
  searchParams: Promise<{ status?: string; message?: string }>;
}) {
  const user = await getCurrentUser();
  if (!user) {
    redirect('/login');
  }

  const resolvedSearchParams = await searchParams;
  const [userItems, publicItems] = await Promise.all([
    getUserFeedbacks(user.id),
    getPublicFeedbacks(),
  ]);

  const submitFormNode = (
    <section className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm space-y-4">
      <div>
        <h3 className="text-lg font-bold text-slate-900">Submit New Ticket</h3>
        <p className="text-xs text-slate-500">Your ideas help improve Setu Portal for everyone.</p>
      </div>

      <form action={createFeedbackAction} className="space-y-4">
        <div>
          <label className="block text-xs font-bold uppercase tracking-[0.08em] text-slate-700 mb-1">Ticket Type</label>
          <select
            name="type"
            className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 outline-none focus:border-blue-500 font-semibold"
          >
            <option value="SUGGESTION">💡 Suggestion / Feature Request</option>
            <option value="REPORT">⚠️ Issue / Support Report</option>
          </select>
        </div>

        <div>
          <label className="block text-xs font-bold uppercase tracking-[0.08em] text-slate-700 mb-1">Title</label>
          <input
            type="text"
            name="title"
            placeholder="Brief summary of your suggestion or issue..."
            required
            className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 outline-none focus:border-blue-500"
          />
        </div>

        <div>
          <label className="block text-xs font-bold uppercase tracking-[0.08em] text-slate-700 mb-1">Description</label>
          <textarea
            name="description"
            rows={4}
            placeholder="Provide details, steps to reproduce, or requested features..."
            required
            className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 outline-none focus:border-blue-500"
          />
        </div>

        <div className="flex items-center gap-2">
          <input type="checkbox" name="isPublic" id="isPublic" defaultChecked className="h-4 w-4 rounded border-slate-300 text-blue-600 focus:ring-blue-500" />
          <label htmlFor="isPublic" className="text-xs font-medium text-slate-700">Make visible in public community suggestions</label>
        </div>

        <button
          type="submit"
          className="w-full rounded-xl bg-blue-600 px-4 py-3 text-sm font-semibold text-white shadow-md transition hover:bg-blue-700"
        >
          Submit Ticket
        </button>
      </form>
    </section>
  );

  const userTicketsNode = (
    <section className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm space-y-4">
      <h3 className="text-lg font-bold text-slate-900">Your Submitted Tickets ({userItems.length})</h3>

      {userItems.length === 0 ? (
        <p className="text-sm text-slate-500 py-6 text-center">You have not submitted any suggestions or support reports yet.</p>
      ) : (
        <div className="space-y-3">
          {userItems.map((item) => (
            <article key={item.id} className="rounded-xl border border-slate-200 bg-slate-50/50 p-4 space-y-2">
              <div className="flex items-start justify-between gap-2">
                <div className="flex items-center gap-2">
                  <span className={`px-2 py-0.5 text-[10px] font-bold uppercase rounded-full ${item.type === 'SUGGESTION' ? 'bg-amber-100 text-amber-800' : 'bg-rose-100 text-rose-800'}`}>
                    {item.type}
                  </span>
                  <h4 className="text-sm font-bold text-slate-900">{item.title}</h4>
                </div>
                <span className={`px-2.5 py-0.5 text-[10px] font-bold uppercase rounded-full ${item.status === 'RESOLVED' ? 'bg-emerald-100 text-emerald-800' : item.status === 'IN_REVIEW' ? 'bg-blue-100 text-blue-800' : 'bg-slate-200 text-slate-700'}`}>
                  {item.status.replace(/_/g, ' ')}
                </span>
              </div>

              <p className="text-xs text-slate-700 whitespace-pre-line leading-relaxed">{item.description}</p>

              {item.adminResponse && (
                <div className="mt-2 rounded-lg bg-blue-50 border border-blue-200 p-3 text-xs text-blue-900 space-y-1">
                  <p className="font-bold">Admin Response:</p>
                  <p>{item.adminResponse}</p>
                </div>
              )}
            </article>
          ))}
        </div>
      )}
    </section>
  );

  const communityFeedNode = (
    <section className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm space-y-4">
      <h3 className="text-lg font-bold text-slate-900">Community Suggestions & Reports ({publicItems.length})</h3>

      <div className="space-y-3">
        {publicItems.map((item) => (
          <article key={item.id} className="rounded-xl border border-slate-200 bg-white p-4 space-y-2 hover:border-blue-300 transition shadow-sm">
            <div className="flex items-start justify-between gap-2">
              <div className="flex items-center gap-2">
                <span className={`px-2 py-0.5 text-[10px] font-bold uppercase rounded-full ${item.type === 'SUGGESTION' ? 'bg-amber-100 text-amber-800' : 'bg-rose-100 text-rose-800'}`}>
                  {item.type}
                </span>
                <h4 className="text-sm font-bold text-slate-900">{item.title}</h4>
              </div>
              <span className="text-[11px] font-medium text-slate-500">by {item.user.name} ({item.user.role})</span>
            </div>

            <p className="text-xs text-slate-700 whitespace-pre-line leading-relaxed">{item.description}</p>

            {item.adminResponse && (
              <div className="mt-2 rounded-lg bg-emerald-50 border border-emerald-200 p-2.5 text-xs text-emerald-900">
                <span className="font-bold">Official Resolution: </span>
                {item.adminResponse}
              </div>
            )}
          </article>
        ))}
      </div>
    </section>
  );

  return (
    <div className="space-y-4">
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

      <SuggestionsTabbedView
        submitFormNode={submitFormNode}
        userTicketsNode={userTicketsNode}
        communityFeedNode={communityFeedNode}
        userTicketsCount={userItems.length}
        communityCount={publicItems.length}
        isAdmin={user.role === 'ADMIN'}
      />
    </div>
  );
}
