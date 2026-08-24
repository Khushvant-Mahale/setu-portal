import { Role } from '@prisma/client';
import Link from 'next/link';
import { notFound, redirect } from 'next/navigation';
import { resetInternalUserPassword, toggleInternalUserStatus, updateCyberAgentServiceAccess, updateInternalUser } from '@/app/(dashboard)/dashboard/admin/actions';
import { SubmitButton } from '@/components/dashboard/submit-button';
import { getCurrentUser } from '@/lib/auth';
import { getAdminServiceAccessOptions, getAdminUserById } from '@/lib/admin';
import { ServiceAccessSelector } from '@/components/dashboard/admin/service-access-selector';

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
  const assignedServiceIds = internalUser.serviceAccesses.map((access) => access.serviceId);

  return (
    <section className="space-y-5">
      {/* HEADER SECTION */}
      <header className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
        <p className="text-xs font-bold uppercase tracking-[0.16em] text-blue-600">Edit Internal User</p>
        <h3 className="mt-2 text-2xl font-bold text-slate-900">Manage Internal Account</h3>
        <p className="mt-2 text-sm text-slate-600">Update role-based account details, control access status, and reset credentials safely from this page.</p>
        <div className="mt-4 flex flex-wrap gap-2">
          <Link href="/dashboard/admin/users" className="rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-sm font-bold text-slate-700 shadow-sm transition hover:bg-slate-50">
            Back to Internal User Management
          </Link>
        </div>
      </header>

      {hasMessage ? (
        <p
          className={`rounded-xl border px-4 py-3 text-sm font-medium ${
            isSuccess ? 'border-emerald-300 bg-emerald-50 text-emerald-800' : 'border-red-300 bg-red-50 text-red-800'
          }`}
        >
          {resolvedSearchParams?.message}
        </p>
      ) : null}

      <section className="grid gap-5 xl:grid-cols-[1.2fr_0.8fr]">
        {/* EDIT USER DETAILS FORM */}
        <form action={updateInternalUser} className="space-y-4 rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
          <input type="hidden" name="userId" value={internalUser.id} />
          <input type="hidden" name="redirectTo" value={redirectTo} />

          <div>
            <p className="text-xs font-bold uppercase tracking-[0.16em] text-blue-600">Account Profile</p>
            <h4 className="mt-2 text-xl font-bold text-slate-900">Edit User Details</h4>
            <p className="mt-2 text-sm text-slate-600">Mobile number remains the login identifier and must stay unique across all portal accounts.</p>
          </div>

          <div className="grid gap-3 md:grid-cols-2">
            <label className="text-xs font-bold uppercase tracking-[0.08em] text-slate-600">
              <span className="mb-1 block">Name</span>
              <input
                name="name"
                required
                defaultValue={internalUser.name}
                className="w-full rounded-lg border border-slate-200 bg-slate-50/50 px-3 py-2 text-sm text-slate-900 outline-none focus:border-blue-500 focus:bg-white transition"
              />
            </label>

            <label className="text-xs font-bold uppercase tracking-[0.08em] text-slate-600">
              <span className="mb-1 block">Mobile number</span>
              <input
                name="phone"
                required
                inputMode="numeric"
                maxLength={10}
                defaultValue={internalUser.phone ?? ''}
                className="w-full rounded-lg border border-slate-200 bg-slate-50/50 px-3 py-2 text-sm text-slate-900 outline-none focus:border-blue-500 focus:bg-white transition"
              />
            </label>

            <label className="text-xs font-bold uppercase tracking-[0.08em] text-slate-600">
              <span className="mb-1 block">Role</span>
              <select name="role" defaultValue={internalUser.role} className="w-full rounded-lg border border-slate-200 bg-slate-50/50 px-3 py-2 text-sm text-slate-900 outline-none focus:border-blue-500 focus:bg-white transition">
                {INTERNAL_ROLES.map((role) => (
                  <option key={role.value} value={role.value}>
                    {role.label}
                  </option>
                ))}
              </select>
            </label>

            <label className="text-xs font-bold uppercase tracking-[0.08em] text-slate-600">
              <span className="mb-1 block">Active status</span>
              <select name="isActive" defaultValue={internalUser.isActive ? 'true' : 'false'} className="w-full rounded-lg border border-slate-200 bg-slate-50/50 px-3 py-2 text-sm text-slate-900 outline-none focus:border-blue-500 focus:bg-white transition">
                <option value="true">Active</option>
                <option value="false" disabled={isSelf}>
                  {isSelf ? 'Inactive (current admin protected)' : 'Inactive'}
                </option>
              </select>
            </label>
          </div>

          {isSelf ? (
            <p className="rounded-xl border border-amber-200 bg-amber-50 px-4 py-3 text-sm text-amber-800">
              You are editing your own admin account. Self-deactivation is blocked for safety.
            </p>
          ) : null}

          <SubmitButton
            idleLabel="Save User Details"
            pendingLabel="Saving Changes..."
            className="rounded-xl bg-blue-600 px-5 py-2.5 text-sm font-semibold text-white shadow-sm transition hover:bg-blue-700"
          />
        </form>

        <aside className="space-y-5">
          {/* ACCESS CONTROL */}
          <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
            <p className="text-xs font-bold uppercase tracking-[0.16em] text-blue-600">Access Control</p>
            <h4 className="mt-2 text-xl font-bold text-slate-900">Activate or Deactivate Account</h4>
            <p className="mt-2 text-sm text-slate-600">Deactivate users to block portal login without deleting their account record.</p>
            <div className="mt-4">
              {isSelf && internalUser.isActive ? (
                <button type="button" disabled className="rounded-xl border border-slate-200 bg-slate-100 px-4 py-2.5 text-sm font-semibold text-slate-400">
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
                    className={`rounded-xl px-4 py-2.5 text-sm font-semibold shadow-sm transition ${
                      internalUser.isActive
                        ? 'border border-rose-200 bg-rose-50 text-rose-700 hover:bg-rose-100'
                        : 'border border-emerald-200 bg-emerald-50 text-emerald-700 hover:bg-emerald-100'
                    }`}
                  />
                </form>
              )}
            </div>
          </section>

          {/* SNAPSHOT */}
          <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
            <p className="text-xs font-bold uppercase tracking-[0.16em] text-blue-600">Account Snapshot</p>
            <div className="mt-4 space-y-3 text-sm text-slate-700">
              <div>
                <span className="block text-xs font-bold uppercase tracking-[0.08em] text-slate-400">Role</span>
                <span className={`mt-1 inline-flex rounded-full border px-2.5 py-1 text-xs font-semibold ${roleBadgeClass(internalUser.role)}`}>
                  {internalUser.role.replace(/_/g, ' ')}
                </span>
              </div>
              <div>
                <span className="block text-xs font-bold uppercase tracking-[0.08em] text-slate-400">Status</span>
                <span
                  className={`mt-1 inline-flex rounded-full border px-2.5 py-1 text-xs font-semibold ${
                    internalUser.isActive ? 'border-emerald-200 bg-emerald-50 text-emerald-700' : 'border-rose-200 bg-rose-50 text-rose-700'
                  }`}
                >
                  {internalUser.isActive ? 'Active' : 'Inactive'}
                </span>
              </div>
              <div>
                <span className="block text-xs font-bold uppercase tracking-[0.08em] text-slate-400">System email</span>
                <span className="mt-1 block break-all text-xs font-semibold text-slate-800">{internalUser.email}</span>
              </div>
              <div>
                <span className="block text-xs font-bold uppercase tracking-[0.08em] text-slate-400">Created On</span>
                <span className="mt-1 block font-semibold text-slate-800">{formatDateTime(internalUser.createdAt)}</span>
              </div>
              <div>
                <span className="block text-xs font-bold uppercase tracking-[0.08em] text-slate-400">Last Updated</span>
                <span className="mt-1 block font-semibold text-slate-800">{formatDateTime(internalUser.updatedAt)}</span>
              </div>
            </div>
          </section>

          {/* RESET PASSWORD */}
          <form id="reset-password" action={resetInternalUserPassword} className="space-y-4 rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
            <input type="hidden" name="userId" value={internalUser.id} />
            <input type="hidden" name="redirectTo" value={redirectTo} />

            <div>
              <p className="text-xs font-bold uppercase tracking-[0.16em] text-blue-600">Reset Password</p>
              <h4 className="mt-2 text-xl font-bold text-slate-900">Set New Internal Password</h4>
              <p className="mt-2 text-sm text-slate-600">Use the same strong password policy required by the portal registration and login system.</p>
            </div>

            <label className="block text-xs font-bold uppercase tracking-[0.08em] text-slate-600">
              <span className="mb-1 block">New password</span>
              <input
                name="password"
                type="password"
                required
                minLength={8}
                placeholder="Enter a strong new password"
                className="w-full rounded-lg border border-slate-200 bg-slate-50/50 px-3 py-2 text-sm text-slate-900 outline-none focus:border-blue-500 focus:bg-white transition"
              />
            </label>

            <label className="block text-xs font-bold uppercase tracking-[0.08em] text-slate-600">
              <span className="mb-1 block">Confirm password</span>
              <input
                name="confirmPassword"
                type="password"
                required
                minLength={8}
                placeholder="Re-enter the new password"
                className="w-full rounded-lg border border-slate-200 bg-slate-50/50 px-3 py-2 text-sm text-slate-900 outline-none focus:border-blue-500 focus:bg-white transition"
              />
            </label>

            <p className="text-[11px] font-medium text-slate-400 capitalize">Use at least 8 characters with uppercase, lowercase, number, and special character.</p>

            <SubmitButton
              idleLabel="Reset Password"
              pendingLabel="Resetting Password..."
              className="rounded-xl bg-blue-600 px-5 py-2.5 text-sm font-semibold text-white shadow-sm transition hover:bg-blue-700"
            />
          </form>
        </aside>
      </section>

      {/* SERVICE ACCESS FOR CYBER AGENTS */}
      {internalUser.role === Role.CYBER_AGENT ? (
        <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
          <div className="mb-4">
            <p className="text-xs font-bold uppercase tracking-[0.16em] text-blue-600">Service Access</p>
            <h4 className="mt-2 text-xl font-bold text-slate-900">Assign services this cyber agent can use</h4>
            <p className="mt-2 text-sm text-slate-600">Only services checked here will appear in the agent application form.</p>
          </div>

          <form action={updateCyberAgentServiceAccess} className="space-y-4">
            <input type="hidden" name="userId" value={internalUser.id} />
            <input type="hidden" name="redirectTo" value={redirectTo} />

            {serviceOptions.length === 0 ? (
              <p className="rounded-xl border border-slate-200 bg-slate-50 px-4 py-3 text-sm text-slate-500">No services are configured yet.</p>
            ) : (
              <ServiceAccessSelector
                serviceOptions={serviceOptions}
                assignedServiceIds={assignedServiceIds}
              />
            )}

            <SubmitButton
              idleLabel="Save Service Access"
              pendingLabel="Saving Access..."
              className="rounded-xl bg-blue-600 px-5 py-2.5 text-sm font-semibold text-white shadow-sm transition hover:bg-blue-700"
            />
          </form>
        </section>
      ) : null}
    </section>
  );
}
