import { redirect } from 'next/navigation';
import { createBannerAction, deleteBannerAction, toggleBannerAction } from './actions';
import { getCurrentUser } from '@/lib/auth';
import { getAllAdminBanners } from '@/lib/banner';
import { AdminBannersView, BannerRecord } from '@/components/dashboard/admin/admin-banners-view';

export default async function AdminBannersPage({
  searchParams,
}: {
  searchParams: Promise<{ status?: string; message?: string }>;
}) {
  const user = await getCurrentUser();
  if (!user || user.role !== 'ADMIN') {
    redirect('/login');
  }

  const resolvedSearchParams = await searchParams;
  const banners = await getAllAdminBanners();

  const toggleFormNodes: Record<string, React.ReactNode> = {};
  const deleteFormNodes: Record<string, React.ReactNode> = {};

  banners.forEach((banner) => {
    toggleFormNodes[banner.id] = (
      <form action={toggleBannerAction}>
        <input type="hidden" name="id" value={banner.id} />
        <input type="hidden" name="nextIsActive" value={banner.isActive ? 'false' : 'true'} />
        <button
          type="submit"
          className={`px-3 py-1 text-xs font-bold rounded-full transition ${
            banner.isActive ? 'bg-emerald-100 text-emerald-800 hover:bg-emerald-200' : 'bg-slate-200 text-slate-600 hover:bg-slate-300'
          }`}
        >
          {banner.isActive ? 'ACTIVE' : 'INACTIVE'}
        </button>
      </form>
    );

    deleteFormNodes[banner.id] = (
      <form action={deleteBannerAction}>
        <input type="hidden" name="id" value={banner.id} />
        <button
          type="submit"
          className="px-3 py-1 text-xs font-bold rounded-full bg-rose-100 text-rose-700 hover:bg-rose-200 transition"
        >
          DELETE
        </button>
      </form>
    );
  });

  const createFormNode = (
    <section className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm space-y-4">
      <div>
        <h3 className="text-lg font-bold text-slate-900">Create New Banner</h3>
        <p className="text-xs text-slate-500">Configure slide content, image URL, and target role.</p>
      </div>

      <form action={createBannerAction} className="space-y-4">
        <div>
          <label className="block text-xs font-bold uppercase tracking-[0.08em] text-slate-700 mb-1">Target Role</label>
          <select
            name="targetRole"
            className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 outline-none focus:border-blue-500 font-semibold"
          >
            <option value="ALL">🌐 All Users & Guests</option>
            <option value="CYBER_AGENT">🏢 Cyber Agents Only</option>
            <option value="PROCESSOR">⚡ Processors Only</option>
            <option value="USER">👤 Citizens / Users Only</option>
          </select>
        </div>

        <div>
          <label className="block text-xs font-bold uppercase tracking-[0.08em] text-slate-700 mb-1">Badge Category Text</label>
          <input
            type="text"
            name="badgeText"
            defaultValue="MahaSeva Scheme Notice"
            required
            className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 outline-none focus:border-blue-500"
          />
        </div>

        <div>
          <label className="block text-xs font-bold uppercase tracking-[0.08em] text-slate-700 mb-1">Banner Title (Optional for pure graphic images)</label>
          <input
            type="text"
            name="title"
            placeholder="Headline for banner (leave blank for pure graphic)..."
            className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 outline-none focus:border-blue-500"
          />
        </div>

        <div>
          <label className="block text-xs font-bold uppercase tracking-[0.08em] text-slate-700 mb-1">Description (Optional for pure graphic images)</label>
          <textarea
            name="description"
            rows={3}
            placeholder="Details or instructions..."
            className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 outline-none focus:border-blue-500"
          />
        </div>

        <div>
          <label className="block text-xs font-bold uppercase tracking-[0.08em] text-slate-700 mb-1">Banner Image URL (Optional)</label>
          <input
            type="url"
            name="imageUrl"
            placeholder="https://images.unsplash.com/..."
            className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 outline-none focus:border-blue-500 font-mono text-xs"
          />
        </div>

        <div className="grid grid-cols-2 gap-3">
          <div>
            <label className="block text-xs font-bold uppercase tracking-[0.08em] text-slate-700 mb-1">Action CTA Text</label>
            <input
              type="text"
              name="actionText"
              placeholder="Apply Now"
              className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 outline-none focus:border-blue-500"
            />
          </div>

          <div>
            <label className="block text-xs font-bold uppercase tracking-[0.08em] text-slate-700 mb-1">Action Link URL</label>
            <input
              type="text"
              name="actionHref"
              placeholder="/dashboard/agent/new"
              className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 outline-none focus:border-blue-500 text-xs"
            />
          </div>
        </div>

        <div>
          <label className="block text-xs font-bold uppercase tracking-[0.08em] text-slate-700 mb-1">Color Style Preset</label>
          <select
            name="bgGradient"
            className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 outline-none focus:border-blue-500 text-xs font-semibold"
          >
            <option value="none">🖼️ None (Pure Full-Size Graphic Image)</option>
            <option value="from-blue-700 via-indigo-700 to-slate-900">💙 Royal Navy Blue</option>
            <option value="from-emerald-700 via-teal-800 to-slate-900">💚 Emerald Green</option>
            <option value="from-amber-600 via-orange-700 to-slate-900">🧡 Sunset Orange</option>
            <option value="from-purple-700 via-indigo-900 to-slate-950">💜 Deep Violet</option>
          </select>
        </div>

        <button
          type="submit"
          className="w-full rounded-xl bg-blue-600 px-4 py-3 text-sm font-semibold text-white shadow-md transition hover:bg-blue-700"
        >
          Add Banner to Carousel
        </button>
      </form>
    </section>
  );

  const mappedBanners: BannerRecord[] = banners.map((b) => ({
    id: b.id,
    badgeText: b.badgeText,
    title: b.title,
    description: b.description,
    imageUrl: b.imageUrl,
    actionText: b.actionText,
    actionHref: b.actionHref,
    targetRole: b.targetRole,
    bgGradient: b.bgGradient,
    isActive: b.isActive,
  }));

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

      <AdminBannersView
        createFormNode={createFormNode}
        banners={mappedBanners}
        toggleFormNodes={toggleFormNodes}
        deleteFormNodes={deleteFormNodes}
      />
    </div>
  );
}
