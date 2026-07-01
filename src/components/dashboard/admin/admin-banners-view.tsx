'use client';

import { useState, ReactNode } from 'react';
import Link from 'next/link';
import { Sparkles, PlusCircle, LayoutList, ArrowLeft, Edit3, X } from 'lucide-react';
import { updateBannerAction } from '@/app/(dashboard)/dashboard/admin/banners/actions';

export type BannerRecord = {
  id: string;
  badgeText: string;
  title: string;
  description: string;
  imageUrl?: string | null;
  actionText?: string | null;
  actionHref?: string | null;
  targetRole: string;
  bgGradient?: string | null;
  isActive: boolean;
};

type AdminBannersViewProps = {
  createFormNode: ReactNode;
  banners: BannerRecord[];
  toggleFormNodes: Record<string, ReactNode>;
  deleteFormNodes: Record<string, ReactNode>;
};

export function AdminBannersView({
  createFormNode,
  banners,
  toggleFormNodes,
  deleteFormNodes,
}: AdminBannersViewProps) {
  const [activeTab, setActiveTab] = useState<'list' | 'create'>('list');
  const [editingBanner, setEditingBanner] = useState<BannerRecord | null>(null);

  return (
    <div className="space-y-6">
      {/* Vibrant Header Banner */}
      <header className="relative overflow-hidden rounded-2xl bg-gradient-to-r from-blue-700 via-indigo-700 to-slate-900 p-6 text-white shadow-lg border border-white/10">
        <div className="absolute -right-10 -top-10 h-40 w-40 rounded-full bg-blue-400/20 blur-2xl pointer-events-none" />
        <div className="relative z-10 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <div className="inline-flex items-center gap-2 rounded-full bg-white/15 backdrop-blur-md px-3 py-1 text-xs font-bold uppercase tracking-wider text-amber-300 border border-white/20 mb-2">
              <Sparkles className="h-3.5 w-3.5" />
              <span>Admin Content Management</span>
            </div>
            <h2 className="text-2xl font-bold text-white leading-tight">Portal Banner Management Center</h2>
            <p className="mt-1 text-xs sm:text-sm text-slate-200">
              Configure dynamic sliding promotional banners with custom full-size graphics and targeted user role access.
            </p>
          </div>

          <Link
            href="/dashboard/admin"
            className="inline-flex items-center gap-2 rounded-xl bg-white/10 hover:bg-white/20 px-4 py-2.5 text-xs font-bold text-white border border-white/20 transition backdrop-blur-md shrink-0 w-fit"
          >
            <ArrowLeft className="h-4 w-4" />
            <span>Back to Admin Control</span>
          </Link>
        </div>
      </header>

      {/* Tabs Switcher */}
      <div className="flex items-center gap-2 border-b border-slate-200 pb-2">
        <button
          onClick={() => {
            setActiveTab('list');
            setEditingBanner(null);
          }}
          className={`flex items-center gap-2 rounded-xl px-4 py-2.5 text-xs font-bold transition ${
            activeTab === 'list' && !editingBanner
              ? 'bg-blue-600 text-white shadow-sm'
              : 'bg-white text-slate-700 hover:bg-slate-100 border border-slate-200'
          }`}
        >
          <LayoutList className="h-4 w-4" />
          <span>Configured Slide Banners ({banners.length})</span>
        </button>

        <button
          onClick={() => {
            setActiveTab('create');
            setEditingBanner(null);
          }}
          className={`flex items-center gap-2 rounded-xl px-4 py-2.5 text-xs font-bold transition ${
            activeTab === 'create' && !editingBanner
              ? 'bg-blue-600 text-white shadow-sm'
              : 'bg-white text-slate-700 hover:bg-slate-100 border border-slate-200'
          }`}
        >
          <PlusCircle className="h-4 w-4" />
          <span>Create New Slide Banner</span>
        </button>
      </div>

      {/* Edit Banner Modal/Section */}
      {editingBanner && (
        <section className="rounded-2xl border border-blue-200 bg-blue-50/60 p-6 shadow-md space-y-4 max-w-2xl relative">
          <div className="flex items-center justify-between border-b border-blue-200/80 pb-3">
            <div className="flex items-center gap-2 text-blue-900 font-bold">
              <Edit3 className="h-5 w-5 text-blue-600" />
              <h3 className="text-lg">Edit Banner: {editingBanner.title}</h3>
            </div>
            <button
              onClick={() => setEditingBanner(null)}
              className="p-1 text-slate-500 hover:text-slate-900 rounded-lg hover:bg-white/50"
            >
              <X className="h-5 w-5" />
            </button>
          </div>

          <form action={updateBannerAction} className="space-y-4">
            <input type="hidden" name="id" value={editingBanner.id} />

            <div>
              <label className="block text-xs font-bold uppercase tracking-[0.08em] text-slate-700 mb-1">Target Role</label>
              <select
                name="targetRole"
                defaultValue={editingBanner.targetRole}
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
                defaultValue={editingBanner.badgeText}
                required
                className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 outline-none focus:border-blue-500"
              />
            </div>

            <div>
              <label className="block text-xs font-bold uppercase tracking-[0.08em] text-slate-700 mb-1">Banner Title (Optional for pure graphic images)</label>
              <input
                type="text"
                name="title"
                defaultValue={editingBanner.title}
                className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 outline-none focus:border-blue-500"
              />
            </div>

            <div>
              <label className="block text-xs font-bold uppercase tracking-[0.08em] text-slate-700 mb-1">Description (Optional for pure graphic images)</label>
              <textarea
                name="description"
                rows={3}
                defaultValue={editingBanner.description}
                className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 outline-none focus:border-blue-500"
              />
            </div>

            <div>
              <label className="block text-xs font-bold uppercase tracking-[0.08em] text-slate-700 mb-1">Banner Image URL (Optional)</label>
              <input
                type="url"
                name="imageUrl"
                defaultValue={editingBanner.imageUrl ?? ''}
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
                  defaultValue={editingBanner.actionText ?? ''}
                  placeholder="Apply Now"
                  className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 outline-none focus:border-blue-500"
                />
              </div>

              <div>
                <label className="block text-xs font-bold uppercase tracking-[0.08em] text-slate-700 mb-1">Action Link URL</label>
                <input
                  type="text"
                  name="actionHref"
                  defaultValue={editingBanner.actionHref ?? ''}
                  placeholder="/dashboard/agent/new"
                  className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 outline-none focus:border-blue-500 text-xs"
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-bold uppercase tracking-[0.08em] text-slate-700 mb-1">Color Style Preset</label>
              <select
                name="bgGradient"
                defaultValue={editingBanner.bgGradient ?? 'from-blue-700 via-indigo-700 to-slate-900'}
                className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 outline-none focus:border-blue-500 text-xs font-semibold"
              >
                <option value="none">🖼️ None (Pure Full-Size Graphic Image)</option>
                <option value="from-blue-700 via-indigo-700 to-slate-900">💙 Royal Navy Blue</option>
                <option value="from-emerald-700 via-teal-800 to-slate-900">💚 Emerald Green</option>
                <option value="from-amber-600 via-orange-700 to-slate-900">🧡 Sunset Orange</option>
                <option value="from-purple-700 via-indigo-900 to-slate-950">💜 Deep Violet</option>
              </select>
            </div>

            <div className="flex items-center gap-3 pt-2">
              <button
                type="submit"
                className="rounded-xl bg-blue-600 px-5 py-2.5 text-sm font-bold text-white shadow-md transition hover:bg-blue-700"
              >
                Update Banner Slide
              </button>
              <button
                type="button"
                onClick={() => setEditingBanner(null)}
                className="rounded-xl border border-slate-300 bg-white px-4 py-2.5 text-sm font-semibold text-slate-700 hover:bg-slate-100 transition"
              >
                Cancel
              </button>
            </div>
          </form>
        </section>
      )}

      {/* Tab Contents */}
      {!editingBanner && (
        <div>
          {activeTab === 'list' && (
            <div className="space-y-4">
              {banners.length === 0 ? (
                <div className="rounded-2xl border border-slate-200 bg-white p-8 text-center text-sm text-slate-500 shadow-sm">
                  No custom database banners created yet. Active carousel displays system prebuilt banners.
                </div>
              ) : (
                banners.map((banner) => (
                  <article key={banner.id} className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm space-y-4 transition hover:shadow-md">
                    <div className="flex flex-wrap items-start justify-between gap-3 border-b border-slate-100 pb-3">
                      <div>
                        <div className="flex items-center gap-2">
                          <span className="px-2.5 py-0.5 text-[10px] font-bold uppercase rounded-full bg-blue-100 text-blue-800">
                            {banner.targetRole}
                          </span>
                          <span className="text-xs font-semibold text-slate-500">{banner.badgeText}</span>
                        </div>
                        <h4 className="mt-1 text-base font-bold text-slate-900">{banner.title}</h4>
                      </div>

                      <div className="flex items-center gap-2">
                        <button
                          onClick={() => setEditingBanner(banner)}
                          className="px-3 py-1 text-xs font-bold rounded-full bg-blue-50 text-blue-700 hover:bg-blue-100 transition border border-blue-200 flex items-center gap-1"
                        >
                          <Edit3 className="h-3 w-3" />
                          <span>EDIT</span>
                        </button>
                        {toggleFormNodes[banner.id]}
                        {deleteFormNodes[banner.id]}
                      </div>
                    </div>

                    <p className="text-xs text-slate-700 leading-relaxed">{banner.description}</p>

                    {banner.imageUrl && (
                      <div className="rounded-xl overflow-hidden max-h-56 border border-slate-200 shadow-inner relative group/img">
                        {/* eslint-disable-next-line @next/next/no-img-element */}
                        <img src={banner.imageUrl} alt={banner.title} className="w-full h-full object-cover" />
                        <span className="absolute bottom-2 right-2 bg-black/70 text-white text-[10px] font-mono px-2 py-0.5 rounded backdrop-blur-md">Full-Size Background Graphic</span>
                      </div>
                    )}

                    {banner.actionText && (
                      <div className="text-xs text-slate-500 flex items-center gap-2 font-mono bg-slate-50 p-2.5 rounded-lg border border-slate-100">
                        <span className="font-bold text-slate-700">CTA Button:</span> {banner.actionText} → {banner.actionHref ?? '#'}
                      </div>
                    )}
                  </article>
                ))
              )}
            </div>
          )}
          {activeTab === 'create' && <div className="max-w-2xl">{createFormNode}</div>}
        </div>
      )}
    </div>
  );
}
