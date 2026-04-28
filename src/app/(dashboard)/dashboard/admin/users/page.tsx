import { Role } from '@prisma/client';
import Link from 'next/link';
import { redirect } from 'next/navigation';
import { createInternalUser, toggleInternalUserStatus } from '@/app/(dashboard)/dashboard/admin/actions';
import { SummaryCard } from '@/components/dashboard/agent/summary-card';
import { SubmitButton } from '@/components/dashboard/submit-button';
import { getCurrentUser } from '@/lib/auth';
import { getAdminUsers, getAdminUsersSummary } from '@/lib/admin';

const INTERNAL_ROLES: Array<{ label: string; value: Role }> = [
  { label: 'Processor', value: Role.PROCESSOR },
  { label: 'Admin', value: Role.ADMIN },
  { label: 'Cyber Agent', value: Role.CYBER_AGENT },
];

type AdminUsersPageProps = {
  searchParams?: Promise<{
    status?: string;
    message?: string;
    query?: string;
    role?: string;
    accountStatus?: string;
  }>;
};

function formatDateTime(date: Date) {
  return new Intl.DateTimeFormat('en-IN', {
    dateStyle: 'medium',
    timeStyle: 'short',
  }).format(date);
}

function roleBadgeClass(role: Role) {
  switch (role) {
    case Role.ADMIN:
      return 'border-violet-300 bg-violet-100 text-violet-700';
    case Role.PROCESSOR:
      return 'border-sky-300 bg-sky-100 text-sky-700';
    case Role.CYBER_AGENT:
      return 'border-amber-300 bg-amber-100 text-amber-700';
    default:
      return 'border-slate-300 bg-slate-100 text-slate-700';
  }
}

export default async function AdminUsersPage({ searchParams }: AdminUsersPageProps) {
  const user = await getCurrentUser();

  if (!user || user.role !== 'ADMIN') {
    redirect('/login');
  }

  const resolvedSearchParams = await searchParams;
  const query = resolvedSearchParams?.query?.trim() ?? '';
  const selectedRole = resolvedSearchParams?.role?.trim() ?? '';
  const accountStatus = resolvedSearchParams?.accountStatus?.trim() ?? '';
  const [summary, users] = await Promise.all([
    getAdminUsersSummary(),
    getAdminUsers({
      query,
      role: selectedRole,
      accountStatus,
    }),
  ]);

  const filterParams = new URLSearchParams();
  if (query) {
    filterParams.set('query', query);
  }
  if (selectedRole) {
    filterParams.set('role', selectedRole);
  }
  if (accountStatus) {
    filterParams.set('accountStatus', accountStatus);
  }
  const filteredRedirectTarget = filterParams.toString() ? `/dashboard/admin/users?${filterParams.toString()}` : '/dashboard/admin/users';

  const isSuccess = resolvedSearchParams?.status === 'success';
  const hasMessage = Boolean(resolvedSearchParams?.message);

  return (
    <section className="space-y-5">
      <header className="rounded-2xl border border-white/10 bg-white/5 p-5">
        <p className="text-xs uppercase tracking-[0.16em] text-sky-300">Internal User Management</p>
        <h3 className="mt-2 text-2xl font-semibold text-white">Portal Internal User Administration</h3>
        <p className="mt-2 text-sm text-slate-300">
          Public registration is limited to Citizen and Cyber Agent. Processor/Admin accounts are created here.
        </p>
        <div className="mt-4 flex flex-wrap gap-2">
          <Link href="/dashboard/admin" className="rounded-xl border border-white/15 px-4 py-2.5 text-sm font-semibold text-slate-100 transition hover:bg-white/10">
            Back to Admin Control Center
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

      <section className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
        <SummaryCard label="Total Users" value={summary.totalUsers} hint="All internal operational accounts." />
        <SummaryCard label="Admins" value={summary.adminCount} hint="Portal control center administrators." />
        <SummaryCard label="Cyber Agents" value={summary.cyberAgentCount} hint="Assisted-service operators." />
        <SummaryCard label="Processors" value={summary.processorCount} hint="Review officers processing applications." />
        <SummaryCard label="Active Users" value={summary.activeUsers} hint="Accounts currently allowed to sign in." />
        <SummaryCard label="Inactive Users" value={summary.inactiveUsers} hint="Accounts retained but blocked from access." />
      </section>

      <section className="space-y-5">
        <form action={createInternalUser} className="space-y-4 rounded-2xl border border-white/10 bg-slate-900/70 p-5">
          <div>
            <p className="text-xs uppercase tracking-[0.16em] text-sky-300">Create Internal User</p>
            <h4 className="mt-2 text-xl font-semibold text-white">Register Admin, Processor, or Cyber Agent</h4>
            <p className="mt-2 text-sm text-slate-300">Create operational accounts here instead of exposing internal roles through public sign-up.</p>
          </div>

          <div className="grid gap-3 md:grid-cols-2">
            <label className="text-xs text-slate-300">
              <span className="mb-1 block uppercase tracking-[0.08em]">Name</span>
              <input
                name="name"
                required
                placeholder="Enter full name"
                className="w-full rounded-lg border border-white/15 bg-slate-950/70 px-3 py-2 text-sm text-white outline-none focus:border-sky-300"
              />
            </label>

            <label className="text-xs text-slate-300">
              <span className="mb-1 block uppercase tracking-[0.08em]">Mobile number</span>
              <input
                name="phone"
                required
                inputMode="numeric"
                maxLength={10}
                placeholder="9876543210"
                className="w-full rounded-lg border border-white/15 bg-slate-950/70 px-3 py-2 text-sm text-white outline-none focus:border-sky-300"
              />
            </label>

            <label className="text-xs text-slate-300">
              <span className="mb-1 block uppercase tracking-[0.08em]">Role</span>
              <select name="role" required className="w-full rounded-lg border border-white/15 bg-slate-950/70 px-3 py-2 text-sm text-white outline-none focus:border-sky-300">
                {INTERNAL_ROLES.map((role) => (
                  <option key={role.value} value={role.value}>
                    {role.label}
                  </option>
                ))}
              </select>
            </label>

            <label className="text-xs text-slate-300">
              <span className="mb-1 block uppercase tracking-[0.08em]">Active status</span>
              <select name="isActive" defaultValue="true" className="w-full rounded-lg border border-white/15 bg-slate-950/70 px-3 py-2 text-sm text-white outline-none focus:border-sky-300">
                <option value="true">Active</option>
                <option value="false">Inactive</option>
              </select>
            </label>

            <label className="text-xs text-slate-300 md:col-span-2">
              <span className="mb-1 block uppercase tracking-[0.08em]">Password</span>
              <input
                name="password"
                type="password"
                required
                minLength={8}
                placeholder="Set a strong temporary password"
                className="w-full rounded-lg border border-white/15 bg-slate-950/70 px-3 py-2 text-sm text-white outline-none focus:border-sky-300"
              />
              <span className="mt-1 block text-[11px] text-slate-400">
                Use at least 8 characters with uppercase, lowercase, number, and special character.
              </span>
            </label>
          </div>

          <SubmitButton
            idleLabel="Create Internal User"
            pendingLabel="Creating User..."
            className="rounded-xl bg-sky-500 px-4 py-2.5 text-sm font-semibold text-slate-950 transition hover:bg-sky-400"
          />
        </form>

        <section className="overflow-hidden rounded-2xl border border-white/10 bg-slate-900/70">
          <div className="border-b border-white/10 px-5 py-4">
            <p className="text-xs uppercase tracking-[0.16em] text-sky-300">User Registry</p>
            <h4 className="mt-2 text-xl font-semibold text-white">Internal Account Directory</h4>
            <p className="mt-2 text-sm text-slate-300">Operational users created here can access workflow dashboards according to role permissions.</p>
          </div>

          <div className="border-b border-white/10 px-5 py-4">
            <form className="grid gap-3 md:grid-cols-2 xl:grid-cols-[1.4fr_0.9fr_0.9fr_auto_auto]">
              <label className="text-xs text-slate-300">
                <span className="mb-1 block uppercase tracking-[0.08em]">Search</span>
                <input
                  name="query"
                  defaultValue={query}
                  placeholder="Search name, mobile, or email"
                  className="w-full rounded-lg border border-white/15 bg-slate-950/70 px-3 py-2 text-sm text-white outline-none focus:border-sky-300"
                />
              </label>

              <label className="text-xs text-slate-300">
                <span className="mb-1 block uppercase tracking-[0.08em]">Role</span>
                <select name="role" defaultValue={selectedRole} className="w-full rounded-lg border border-white/15 bg-slate-950/70 px-3 py-2 text-sm text-white outline-none focus:border-sky-300">
                  <option value="">All roles</option>
                  {INTERNAL_ROLES.map((role) => (
                    <option key={role.value} value={role.value}>
                      {role.label}
                    </option>
                  ))}
                </select>
              </label>

              <label className="text-xs text-slate-300">
                <span className="mb-1 block uppercase tracking-[0.08em]">Status</span>
                <select name="accountStatus" defaultValue={accountStatus} className="w-full rounded-lg border border-white/15 bg-slate-950/70 px-3 py-2 text-sm text-white outline-none focus:border-sky-300">
                  <option value="">All</option>
                  <option value="ACTIVE">Active</option>
                  <option value="INACTIVE">Inactive</option>
                </select>
              </label>

              <button
                type="submit"
                className="self-end rounded-xl bg-sky-500 px-4 py-2.5 text-sm font-semibold text-slate-950 transition hover:bg-sky-400"
              >
                Apply Filters
              </button>

              <Link
                href="/dashboard/admin/users"
                className="self-end rounded-xl border border-white/15 px-4 py-2.5 text-center text-sm font-semibold text-slate-100 transition hover:bg-white/10"
              >
                Clear
              </Link>
            </form>
          </div>

          <div className="overflow-x-auto">
            <table className="min-w-full divide-y divide-white/10 text-sm">
              <thead>
                <tr className="text-left text-xs uppercase tracking-[0.08em] text-slate-400">
                  <th className="px-4 py-3">Name</th>
                  <th className="px-4 py-3">Mobile</th>
                  <th className="px-4 py-3">Email</th>
                  <th className="px-4 py-3">Role</th>
                  <th className="px-4 py-3">Status</th>
                  <th className="px-4 py-3">Created On</th>
                  <th className="px-4 py-3">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-white/5 text-slate-200">
                {users.length === 0 ? (
                  <tr>
                    <td className="px-4 py-6 text-slate-400" colSpan={7}>
                      No internal users found for the current filters.
                    </td>
                  </tr>
                ) : (
                  users.map((internalUser) => (
                    <tr key={internalUser.id}>
                      <td className="px-4 py-3">
                        <div className="font-medium text-slate-100">{internalUser.name}</div>
                      </td>
                      <td className="px-4 py-3">{internalUser.phone ?? 'N/A'}</td>
                      <td className="px-4 py-3 text-xs text-slate-400">{internalUser.email}</td>
                      <td className="px-4 py-3">
                        <span className={`inline-flex rounded-full border px-2.5 py-1 text-xs font-semibold ${roleBadgeClass(internalUser.role)}`}>
                          {internalUser.role.replace(/_/g, ' ')}
                        </span>
                      </td>
                      <td className="px-4 py-3">
                        <span
                          className={`inline-flex rounded-full border px-2.5 py-1 text-xs font-semibold ${
                            internalUser.isActive ? 'border-emerald-300 bg-emerald-100 text-emerald-700' : 'border-rose-300 bg-rose-100 text-rose-700'
                          }`}
                        >
                          {internalUser.isActive ? 'Active' : 'Inactive'}
                        </span>
                      </td>
                      <td className="px-4 py-3 text-xs text-slate-400">{formatDateTime(internalUser.createdAt)}</td>
                      <td className="px-4 py-3">
                        <div className="flex flex-wrap gap-2">
                          <Link
                            href={`/dashboard/admin/users/${internalUser.id}/edit`}
                            className="rounded-lg border border-sky-300 bg-sky-100 px-3 py-1.5 text-xs font-semibold text-sky-700 transition hover:bg-sky-50"
                          >
                            Edit
                          </Link>

                          {internalUser.id === user.id && internalUser.isActive ? (
                            <button
                              type="button"
                              disabled
                              className="rounded-lg border border-slate-300 bg-slate-100 px-3 py-1.5 text-xs font-semibold text-slate-500"
                            >
                              Current Admin
                            </button>
                          ) : (
                            <form action={toggleInternalUserStatus}>
                              <input type="hidden" name="userId" value={internalUser.id} />
                              <input type="hidden" name="nextIsActive" value={internalUser.isActive ? 'false' : 'true'} />
                              <input type="hidden" name="redirectTo" value={filteredRedirectTarget} />
                              <SubmitButton
                                idleLabel={internalUser.isActive ? 'Deactivate' : 'Activate'}
                                pendingLabel={internalUser.isActive ? 'Deactivating...' : 'Activating...'}
                                className={`rounded-lg px-3 py-1.5 text-xs font-semibold transition ${
                                  internalUser.isActive
                                    ? 'border border-rose-300 bg-rose-100 text-rose-700 hover:bg-rose-50'
                                    : 'border border-emerald-300 bg-emerald-100 text-emerald-700 hover:bg-emerald-50'
                                }`}
                              />
                            </form>
                          )}

                          <Link
                            href={`/dashboard/admin/users/${internalUser.id}/edit#reset-password`}
                            className="rounded-lg border border-white/15 px-3 py-1.5 text-xs font-semibold text-slate-100 transition hover:bg-white/10"
                          >
                            Reset Password
                          </Link>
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
    </section>
  );
}
