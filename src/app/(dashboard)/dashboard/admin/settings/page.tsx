import Link from 'next/link';
import { redirect } from 'next/navigation';
import { updateGlobalSettlementSplit } from '@/app/(dashboard)/dashboard/admin/actions';
import { getAdminSystemReadiness } from '@/lib/admin';
import { getGlobalFeeSplitPercentages } from '@/lib/agent-wallet';
import { getCurrentUser } from '@/lib/auth';
import { getSystemTheme, getPresetThemes } from '@/lib/theme';
import { ThemeCustomizerForm } from '@/components/dashboard/admin/theme-customizer-form';
import { setPortalDefaultThemeAction, deletePortalPresetThemeAction } from '@/app/(dashboard)/dashboard/admin/actions';

function readinessClass(isReady: boolean) {
  return isReady
    ? 'border-emerald-300 bg-emerald-100 text-emerald-800'
    : 'border-amber-300 bg-amber-100 text-amber-800';
}

function ReadinessRow({ label, value, ready }: { label: string; value: string; ready: boolean }) {
  return (
    <div className="flex flex-col gap-2 rounded-xl border border-slate-200 bg-white px-4 py-3 shadow-sm sm:flex-row sm:items-center sm:justify-between">
      <div>
        <p className="text-sm font-semibold text-slate-950">{label}</p>
        <p className="mt-1 text-xs text-slate-600">{value}</p>
      </div>
      <span className={`inline-flex w-fit rounded-full border px-2.5 py-1 text-xs font-semibold ${readinessClass(ready)}`}>
        {ready ? 'Ready' : 'Attention'}
      </span>
    </div>
  );
}

export default async function AdminSettingsPage() {
  const user = await getCurrentUser();

  if (!user || user.role !== 'ADMIN') {
    redirect('/login');
  }

  const [readiness, globalSplit, currentTheme, presets] = await Promise.all([
    getAdminSystemReadiness(),
    getGlobalFeeSplitPercentages(),
    getSystemTheme(),
    getPresetThemes(),
  ]);

  return (
    <section className="space-y-5">
      <header className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
        <div className="flex flex-col gap-4 lg:flex-row lg:items-start lg:justify-between">
          <div>
            <p className="text-xs font-semibold uppercase tracking-[0.16em] text-[#0b3b82]">System Readiness</p>
            <h3 className="mt-2 text-2xl font-semibold text-slate-950">Launch Readiness Checklist</h3>
            <p className="mt-2 max-w-3xl text-sm leading-6 text-slate-700">
              Review the operational checks required for service lifecycle testing and staging launch readiness.
            </p>
          </div>
          <Link href="/dashboard/admin" className="inline-flex rounded-xl border border-slate-300 bg-white px-4 py-2.5 text-sm font-semibold text-slate-800 transition hover:bg-slate-50">
            Back to Admin Control Center
          </Link>
        </div>
      </header>

      <section className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
        <article className="rounded-xl border border-slate-200 bg-white p-4 shadow-sm">
          <p className="text-xs font-semibold uppercase tracking-[0.14em] text-slate-600">Services Configured</p>
          <p className="mt-3 text-3xl font-semibold text-slate-950">{readiness.servicesConfigured}</p>
          <p className="mt-2 text-xs text-slate-600">{readiness.activeServices} active services available for applications.</p>
        </article>
        <article className="rounded-xl border border-slate-200 bg-white p-4 shadow-sm">
          <p className="text-xs font-semibold uppercase tracking-[0.14em] text-slate-600">Admin Users</p>
          <p className="mt-3 text-3xl font-semibold text-slate-950">{readiness.adminUsers}</p>
          <p className="mt-2 text-xs text-slate-600">Active administrators available for portal management.</p>
        </article>
        <article className="rounded-xl border border-slate-200 bg-white p-4 shadow-sm">
          <p className="text-xs font-semibold uppercase tracking-[0.14em] text-slate-600">Processors</p>
          <p className="mt-3 text-3xl font-semibold text-slate-950">{readiness.processors}</p>
          <p className="mt-2 text-xs text-slate-600">Active processor accounts available for review queues.</p>
        </article>
      </section>

      <section className="rounded-2xl border border-slate-200 bg-slate-50 p-5 shadow-sm">
        <p className="text-xs font-semibold uppercase tracking-[0.16em] text-[#0b3b82]">Operational Checks</p>
        <h4 className="mt-2 text-xl font-semibold text-slate-950">Portal Capabilities</h4>
        <div className="mt-4 grid gap-3 lg:grid-cols-2">
          <ReadinessRow
            label="Services configured"
            value={`${readiness.servicesConfigured} total services, ${readiness.activeServices} active`}
            ready={readiness.servicesConfigured > 0 && readiness.activeServices > 0}
          />
          <ReadinessRow
            label="Admin users exist"
            value={`${readiness.adminUsers} active admin account(s)`}
            ready={readiness.adminUsers > 0}
          />
          <ReadinessRow
            label="Processors exist"
            value={`${readiness.processors} active processor account(s)`}
            ready={readiness.processors > 0}
          />
          <ReadinessRow
            label="Cyber agents exist"
            value={`${readiness.cyberAgents} active cyber agent account(s)`}
            ready={readiness.cyberAgents > 0}
          />
          <ReadinessRow label="Document security" value="Authenticated document download route is enabled." ready={readiness.documentSecurityEnabled} />
          <ReadinessRow label="Notifications" value="Dashboard notification delivery is enabled." ready={readiness.notificationsEnabled} />
          <ReadinessRow label="Storage path configured" value={readiness.storagePathLabel} ready={readiness.storagePathConfigured} />
          <ReadinessRow label="Environment" value={readiness.environment} ready={Boolean(readiness.environment)} />
        </div>
      </section>

      <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
        <p className="text-xs font-semibold uppercase tracking-[0.16em] text-[#0b3b82]">Wallet Settlement</p>
        <h4 className="mt-2 text-xl font-semibold text-slate-950">Global Fee Split</h4>
        <p className="mt-2 max-w-3xl text-sm text-slate-700">
          Services can use this default split, or override it on their own pricing page. Percentages are converted to rupee values when an application is submitted.
        </p>
        <form action={updateGlobalSettlementSplit} className="mt-4 space-y-4 rounded-xl border border-slate-200 bg-slate-50 p-4">
          <input type="hidden" name="redirectTo" value="/dashboard/admin/settings" />
          <div className="grid gap-4 md:grid-cols-3">
            <label className="text-xs text-slate-700">
              <span className="mb-1 block uppercase tracking-[0.08em]">Admin cut %</span>
              <input
                name="adminPercent"
                type="number"
                min="0"
                max="100"
                step="0.01"
                defaultValue={globalSplit.adminPercent}
                className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 outline-none focus:border-blue-500 focus:ring-1 focus:ring-blue-500"
              />
            </label>
            <label className="text-xs text-slate-700">
              <span className="mb-1 block uppercase tracking-[0.08em]">Processor earning %</span>
              <input
                name="processorPercent"
                type="number"
                min="0"
                max="100"
                step="0.01"
                defaultValue={globalSplit.processorPercent}
                className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 outline-none focus:border-blue-500 focus:ring-1 focus:ring-blue-500"
              />
            </label>
            <label className="text-xs text-slate-700">
              <span className="mb-1 block uppercase tracking-[0.08em]">Agent margin %</span>
              <input
                name="agentPercent"
                type="number"
                min="0"
                max="100"
                step="0.01"
                defaultValue={globalSplit.agentPercent}
                className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 outline-none focus:border-blue-500 focus:ring-1 focus:ring-blue-500"
              />
            </label>
          </div>
          <div className="flex flex-wrap items-center justify-between gap-3">
            <p className="text-xs text-slate-600">Validation: Admin + Processor + Agent must equal 100%.</p>
            <button type="submit" className="rounded-xl bg-[#0b3b82] px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-[#0a326f]">
              Save Global Split
            </button>
          </div>
        </form>
      </section>

      <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
        <p className="text-xs font-semibold uppercase tracking-[0.16em] text-[#0b3b82]">Appearance Customizer</p>
        <h4 className="mt-2 text-xl font-semibold text-slate-950">Sidebar, Upperbar & Body Theme Colors</h4>
        <p className="mt-2 max-w-3xl text-sm text-slate-700">
          Simplify portal branding by editing the unified header/sidebar color, normal text tone, and dashboard body background.
        </p>

        <div className="mt-4">
          <ThemeCustomizerForm currentTheme={currentTheme} />
        </div>

        {/* Uploaded Preset Themes Manager */}
        <div className="mt-8 border-t border-slate-200 pt-6">
          <p className="text-xs font-semibold uppercase tracking-[0.16em] text-[#0b3b82]">Preset Theme Manager</p>
          <h4 className="mt-2 text-lg font-semibold text-slate-950">Uploaded Preset Themes</h4>
          <p className="mt-2 text-xs text-slate-600">These presets are available for all users to select and apply from their account settings.</p>

          <div className="mt-4 overflow-hidden rounded-xl border border-slate-200 shadow-sm bg-white">
            {presets.length === 0 ? (
              <p className="text-sm text-slate-500 p-4">No preset themes configured yet.</p>
            ) : (
              <div className="divide-y divide-slate-100">
                {presets.map((p) => (
                  <div key={p.id} className="flex flex-wrap items-center justify-between gap-3 p-3 px-4 hover:bg-slate-50 transition">
                    {/* Left: Info */}
                    <div className="flex items-center gap-3">
                      <span className="font-semibold text-sm text-slate-900">{p.name}</span>
                      {p.isDefault ? (
                        <span className="rounded-full bg-emerald-100 border border-emerald-300 px-2 py-0.5 text-[9px] font-bold text-emerald-800 shrink-0">
                          Default
                        </span>
                      ) : null}
                    </div>

                    {/* Middle: Colors */}
                    <div className="flex items-center gap-3">
                      <div className="flex gap-1 shrink-0">
                        <div className="h-4.5 w-9 rounded border border-slate-200" style={{ background: p.headerSidebarBg }} title="Header/Sidebar" />
                        <div className="h-4.5 w-9 rounded border border-slate-200" style={{ background: p.bodyBg }} title="Body" />
                      </div>
                      <span className="text-[10px] text-slate-500 font-mono shrink-0">
                        Text: {p.textColor}
                      </span>
                    </div>

                    {/* Right: Actions */}
                    <div className="flex items-center gap-2">
                      {!p.isDefault ? (
                        <form action={setPortalDefaultThemeAction}>
                          <input type="hidden" name="themeId" value={p.id} />
                          <button type="submit" className="rounded-lg bg-blue-50 border border-blue-200 px-2.5 py-1 text-xs font-bold text-blue-700 transition hover:bg-blue-100 cursor-pointer">
                            Make Default
                          </button>
                        </form>
                      ) : (
                        <span className="text-xs text-slate-400 font-medium">Active Default</span>
                      )}

                      {p.id !== 'default' ? (
                        <form action={deletePortalPresetThemeAction} onSubmit={(e) => { if (!confirm('Are you sure you want to delete this preset theme?')) e.preventDefault(); }}>
                          <input type="hidden" name="themeId" value={p.id} />
                          <button type="submit" className="rounded-lg bg-rose-50 border border-rose-200 px-2.5 py-1 text-xs font-bold text-rose-700 transition hover:bg-rose-100 cursor-pointer">
                            Delete
                          </button>
                        </form>
                      ) : null}
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      </section>

      <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
        <p className="text-xs font-semibold uppercase tracking-[0.16em] text-[#0b3b82]">Build Information</p>
        <div className="mt-4 grid gap-3 md:grid-cols-2">
          <div className="rounded-xl border border-slate-200 bg-slate-50 px-4 py-3">
            <p className="text-xs font-semibold uppercase tracking-[0.12em] text-slate-600">Build Version</p>
            <p className="mt-2 text-sm font-semibold text-slate-950">{readiness.buildVersion}</p>
          </div>
          <div className="rounded-xl border border-slate-200 bg-slate-50 px-4 py-3">
            <p className="text-xs font-semibold uppercase tracking-[0.12em] text-slate-600">Build Date</p>
            <p className="mt-2 text-sm font-semibold text-slate-950">{readiness.buildDate}</p>
          </div>
        </div>
      </section>
    </section>
  );
}
