import { Role } from '@prisma/client';
import Link from 'next/link';
import { notFound, redirect } from 'next/navigation';
import { resetInternalUserPassword, toggleInternalUserStatus, updateCyberAgentServiceAccess, updateInternalUser } from '@/app/(dashboard)/dashboard/admin/actions';
import { SubmitButton } from '@/components/dashboard/submit-button';
import { getCurrentUser } from '@/lib/auth';
import { getAdminServiceAccessOptions, getAdminUserById } from '@/lib/admin';

const INTERNAL_ROLES: Array<{ label: string; value: Role }> = [
  { label: 'Processor', value: Role.PROCESSOR },
  { label: 'Admin', value: Role.ADMIN },
  { label: 'Cyber Agent', value: Role.CYBER_AGENT },
];

type EditInternalUserPageProps = {
  params: Promise<{
    userId: string;
  }>;
  searchParams?: Promise<{
    status?: string;
    message?: string;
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

export default async function EditInternalUserPage({ params, searchParams }: EditInternalUserPageProps) {
  const currentUser = await getCurrentUser();

  if (!currentUser || currentUser.role !== 'ADMIN') {
    redirect('/login');
  }

  const resolvedParams = await params;
  const resolvedSearchParams = await searchParams;
  const [internalUser, serviceOptions] = await Promise.all([getAdminUserById(resolvedParams.userId), getAdminServiceAccessOptions()]);

  if (!internalUser) {
    notFound();
  }

  const isSelf = currentUser.id === internalUser.id;
  const redirectTo = `/dashboard/admin/users/${internalUser.id}/edit`;
  const isSuccess = resolvedSearchParams?.status === 'success';
  const hasMessage = Boolean(resolvedSearchParams?.message);
  const assignedServiceIds = new Set(internalUser.serviceAccesses.map((access) => access.serviceId));

  return (
    <section className="space-y-5">
      <header className="rounded-2xl border border-white/10 bg-white/5 p-5">
        <p className="text-xs uppercase tracking-[0.16em] text-sky-300">Edit Internal User</p>
        <h3 className="mt-2 text-2xl font-semibold text-white">Manage Internal Account</h3>
        <p className="mt-2 text-sm text-slate-300">Update role-based account details, control access status, and reset credentials safely from this page.</p>
        <div className="mt-4 flex flex-wrap gap-2">
          <Link href="/dashboard/admin/users" className="rounded-xl border border-white/15 px-4 py-2.5 text-sm font-semibold text-slate-100 transition hover:bg-white/10">
            Back to Internal User Management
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

      <section className="grid gap-5 xl:grid-cols-[1.2fr_0.8fr]">
        <form action={updateInternalUser} className="space-y-4 rounded-2xl border border-white/10 bg-slate-900/70 p-5">
          <input type="hidden" name="userId" value={internalUser.id} />
          <input type="hidden" name="redirectTo" value={redirectTo} />

          <div>
            <p className="text-xs uppercase tracking-[0.16em] text-sky-300">Account Profile</p>
            <h4 className="mt-2 text-xl font-semibold text-white">Edit User Details</h4>
            <p className="mt-2 text-sm text-slate-300">Mobile number remains the login identifier and must stay unique across all portal accounts.</p>
          </div>

          <div className="grid gap-3 md:grid-cols-2">
            <label className="text-xs text-slate-300">
              <span className="mb-1 block uppercase tracking-[0.08em]">Name</span>
              <input
                name="name"
                required
                defaultValue={internalUser.name}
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
                defaultValue={internalUser.phone ?? ''}
                className="w-full rounded-lg border border-white/15 bg-slate-950/70 px-3 py-2 text-sm text-white outline-none focus:border-sky-300"
              />
            </label>

            <label className="text-xs text-slate-300">
              <span className="mb-1 block uppercase tracking-[0.08em]">Role</span>
              <select name="role" defaultValue={internalUser.role} className="w-full rounded-lg border border-white/15 bg-slate-950/70 px-3 py-2 text-sm text-white outline-none focus:border-sky-300">
                {INTERNAL_ROLES.map((role) => (
                  <option key={role.value} value={role.value}>
                    {role.label}
                  </option>
                ))}
              </select>
            </label>

            <label className="text-xs text-slate-300">
              <span className="mb-1 block uppercase tracking-[0.08em]">Active status</span>
              <select name="isActive" defaultValue={internalUser.isActive ? 'true' : 'false'} className="w-full rounded-lg border border-white/15 bg-slate-950/70 px-3 py-2 text-sm text-white outline-none focus:border-sky-300">
                <option value="true">Active</option>
                <option value="false" disabled={isSelf}>
                  {isSelf ? 'Inactive (current admin protected)' : 'Inactive'}
                </option>
              </select>
            </label>
          </div>

          {isSelf ? (
            <p className="rounded-xl border border-amber-300/30 bg-amber-500/10 px-4 py-3 text-sm text-amber-200">
              You are editing your own admin account. Self-deactivation is blocked for safety.
            </p>
          ) : null}

          <SubmitButton
            idleLabel="Save User Details"
            pendingLabel="Saving Changes..."
            className="rounded-xl bg-sky-500 px-4 py-2.5 text-sm font-semibold text-slate-950 transition hover:bg-sky-400"
          />
        </form>

        <aside className="space-y-5">
          <section className="rounded-2xl border border-white/10 bg-slate-900/70 p-5">
            <p className="text-xs uppercase tracking-[0.16em] text-sky-300">Access Control</p>
            <h4 className="mt-2 text-xl font-semibold text-white">Activate or Deactivate Account</h4>
            <p className="mt-2 text-sm text-slate-300">Deactivate users to block portal login without deleting their account record.</p>
            <div className="mt-4">
              {isSelf && internalUser.isActive ? (
                <button type="button" disabled className="rounded-xl border border-slate-300 bg-slate-100 px-4 py-2.5 text-sm font-semibold text-slate-500">
                  Current Admin Protected
                </button>
              ) : (
                <form action={toggleInternalUserStatus}>
                  <input type="hidden" name="userId" value={internalUser.id} />
                  <input type="hidden" name="nextIsActive" value={internalUser.isActive ? 'false' : 'true'} />
                  <input type="hidden" name="redirectTo" value={redirectTo} />
                  <SubmitButton
                    idleLabel={internalUser.isActive ? 'Deactivate User' : 'Activate User'}
                    pendingLabel={internalUser.isActive ? 'Deactivating...' : 'Activating...'}
                    className={`rounded-xl px-4 py-2.5 text-sm font-semibold transition ${
                      internalUser.isActive
                        ? 'border border-rose-300 bg-rose-100 text-rose-700 hover:bg-rose-50'
                        : 'border border-emerald-300 bg-emerald-100 text-emerald-700 hover:bg-emerald-50'
                    }`}
                  />
                </form>
              )}
            </div>
          </section>

          <section className="rounded-2xl border border-white/10 bg-slate-900/70 p-5">
            <p className="text-xs uppercase tracking-[0.16em] text-sky-300">Account Snapshot</p>
            <div className="mt-4 space-y-3 text-sm text-slate-300">
              <div>
                <span className="block text-xs uppercase tracking-[0.08em] text-slate-400">Role</span>
                <span className={`mt-1 inline-flex rounded-full border px-2.5 py-1 text-xs font-semibold ${roleBadgeClass(internalUser.role)}`}>
                  {internalUser.role.replace(/_/g, ' ')}
                </span>
              </div>
              <div>
                <span className="block text-xs uppercase tracking-[0.08em] text-slate-400">Status</span>
                <span
                  className={`mt-1 inline-flex rounded-full border px-2.5 py-1 text-xs font-semibold ${
                    internalUser.isActive ? 'border-emerald-300 bg-emerald-100 text-emerald-700' : 'border-rose-300 bg-rose-100 text-rose-700'
                  }`}
                >
                  {internalUser.isActive ? 'Active' : 'Inactive'}
                </span>
              </div>
              <div>
                <span className="block text-xs uppercase tracking-[0.08em] text-slate-400">System email</span>
                <span className="mt-1 block break-all text-xs text-slate-200">{internalUser.email}</span>
              </div>
              <div>
                <span className="block text-xs uppercase tracking-[0.08em] text-slate-400">Created On</span>
                <span className="mt-1 block text-slate-200">{formatDateTime(internalUser.createdAt)}</span>
              </div>
              <div>
                <span className="block text-xs uppercase tracking-[0.08em] text-slate-400">Last Updated</span>
                <span className="mt-1 block text-slate-200">{formatDateTime(internalUser.updatedAt)}</span>
              </div>
            </div>
          </section>

          <form id="reset-password" action={resetInternalUserPassword} className="space-y-4 rounded-2xl border border-white/10 bg-slate-900/70 p-5">
            <input type="hidden" name="userId" value={internalUser.id} />
            <input type="hidden" name="redirectTo" value={redirectTo} />

            <div>
              <p className="text-xs uppercase tracking-[0.16em] text-sky-300">Reset Password</p>
              <h4 className="mt-2 text-xl font-semibold text-white">Set New Internal Password</h4>
              <p className="mt-2 text-sm text-slate-300">Use the same strong password policy required by the portal registration and login system.</p>
            </div>

            <label className="block text-xs text-slate-300">
              <span className="mb-1 block uppercase tracking-[0.08em]">New password</span>
              <input
                name="password"
                type="password"
                required
                minLength={8}
                placeholder="Enter a strong new password"
                className="w-full rounded-lg border border-white/15 bg-slate-950/70 px-3 py-2 text-sm text-white outline-none focus:border-sky-300"
              />
            </label>

            <label className="block text-xs text-slate-300">
              <span className="mb-1 block uppercase tracking-[0.08em]">Confirm password</span>
              <input
                name="confirmPassword"
                type="password"
                required
                minLength={8}
                placeholder="Re-enter the new password"
                className="w-full rounded-lg border border-white/15 bg-slate-950/70 px-3 py-2 text-sm text-white outline-none focus:border-sky-300"
              />
            </label>

            <p className="text-[11px] text-slate-400">Use at least 8 characters with uppercase, lowercase, number, and special character.</p>

            <SubmitButton
              idleLabel="Reset Password"
              pendingLabel="Resetting Password..."
              className="rounded-xl bg-sky-500 px-4 py-2.5 text-sm font-semibold text-slate-950 transition hover:bg-sky-400"
            />
          </form>
        </aside>
      </section>

      {internalUser.role === Role.CYBER_AGENT ? (
        <section className="rounded-2xl border border-white/10 bg-slate-900/70 p-5">
          <p className="text-xs uppercase tracking-[0.16em] text-sky-300">Service Access</p>
          <h4 className="mt-2 text-xl font-semibold text-white">Assign services this cyber agent can use</h4>
          <p className="mt-2 text-sm text-slate-300">Only services checked here will appear in the agent application form.</p>

          <form action={updateCyberAgentServiceAccess} className="mt-4 space-y-4">
            <input type="hidden" name="userId" value={internalUser.id} />
            <input type="hidden" name="redirectTo" value={redirectTo} />

            {serviceOptions.length === 0 ? (
              <p className="rounded-xl border border-white/10 bg-white/5 px-4 py-3 text-sm text-slate-300">No services are configured yet.</p>
            ) : (
              <div className="grid gap-3 md:grid-cols-2 xl:grid-cols-3">
                {serviceOptions.map((service) => (
                  <label
                    key={service.id}
                    className={`rounded-xl border px-4 py-3 text-sm transition ${
                      assignedServiceIds.has(service.id) ? 'border-sky-300/50 bg-sky-500/10 text-sky-100' : 'border-white/10 bg-slate-950/50 text-slate-200'
                    }`}
                  >
                    <span className="flex items-start gap-3">
                      <input
                        type="checkbox"
                        name="serviceIds"
                        value={service.id}
                        defaultChecked={assignedServiceIds.has(service.id)}
                        className="mt-1 h-4 w-4 rounded border-white/20 bg-slate-900 text-sky-500 focus:ring-sky-400"
                      />
                      <span>
                        <span className="block font-semibold text-white">{service.name}</span>
                        <span className="mt-1 block text-xs text-slate-400">
                          {service.code}
                          {service.isActive ? '' : ' | inactive service'}
                        </span>
                        {service.description ? <span className="mt-1 block text-xs text-slate-400">{service.description}</span> : null}
                      </span>
                    </span>
                  </label>
                ))}
              </div>
            )}

            <SubmitButton
              idleLabel="Save Service Access"
              pendingLabel="Saving Access..."
              className="rounded-xl bg-sky-500 px-4 py-2.5 text-sm font-semibold text-slate-950 transition hover:bg-sky-400"
            />
          </form>
        </section>
      ) : null}
    </section>
  );
}
