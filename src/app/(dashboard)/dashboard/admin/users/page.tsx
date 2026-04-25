import { Role } from '@prisma/client';
import Link from 'next/link';
import { redirect } from 'next/navigation';
import { createInternalUser } from '@/app/(dashboard)/dashboard/admin/actions';
import { getCurrentUser } from '@/lib/auth';
import { prisma } from '@/lib/prisma';

const INTERNAL_ROLES: Array<{ label: string; value: Role }> = [
  { label: 'Processor', value: Role.PROCESSOR },
  { label: 'Admin', value: Role.ADMIN },
  { label: 'Cyber Agent', value: Role.CYBER_AGENT },
];

type AdminUsersPageProps = {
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

export default async function AdminUsersPage({ searchParams }: AdminUsersPageProps) {
  const user = await getCurrentUser();

  if (!user || user.role !== 'ADMIN') {
    redirect('/login');
  }

  const resolvedSearchParams = await searchParams;
  const users = await prisma.user.findMany({
    where: {
      role: {
        in: [Role.PROCESSOR, Role.ADMIN, Role.CYBER_AGENT],
      },
    },
    select: {
      id: true,
      name: true,
      phone: true,
      email: true,
      role: true,
      isActive: true,
      createdAt: true,
      updatedAt: true,
    },
    orderBy: {
      createdAt: 'desc',
    },
  });

  const isSuccess = resolvedSearchParams?.status === 'success';
  const hasMessage = Boolean(resolvedSearchParams?.message);

  return (
    <section className="space-y-5">
      <header className="rounded-2xl border border-white/10 bg-white/5 p-5">
        <p className="text-xs uppercase tracking-[0.16em] text-sky-300">Admin Service Management</p>
        <h3 className="mt-2 text-2xl font-semibold text-white">Internal User Administration</h3>
        <p className="mt-2 text-sm text-slate-300">Create and monitor Processor, Admin, and Cyber Agent accounts without exposing internal access through public registration.</p>
        <div className="mt-4 flex flex-wrap gap-2">
          <Link href="/dashboard/admin" className="rounded-xl border border-white/15 px-4 py-2.5 text-sm font-semibold text-slate-100 transition hover:bg-white/10">
            Back to Admin Dashboard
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

      <form action={createInternalUser} className="space-y-4 rounded-2xl border border-white/10 bg-slate-900/70 p-5">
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
              placeholder="Set a temporary password"
              className="w-full rounded-lg border border-white/15 bg-slate-950/70 px-3 py-2 text-sm text-white outline-none focus:border-sky-300"
            />
          </label>
        </div>

        <button type="submit" className="rounded-xl bg-sky-500 px-4 py-2.5 text-sm font-semibold text-slate-950 transition hover:bg-sky-400">
          Create Internal User
        </button>
      </form>

      <section className="overflow-hidden rounded-2xl border border-white/10 bg-slate-900/70">
        <div className="overflow-x-auto">
          <table className="min-w-full divide-y divide-white/10 text-sm">
            <thead>
              <tr className="text-left text-xs uppercase tracking-[0.08em] text-slate-400">
                <th className="px-4 py-3">Name</th>
                <th className="px-4 py-3">Phone</th>
                <th className="px-4 py-3">Role</th>
                <th className="px-4 py-3">Status</th>
                <th className="px-4 py-3">Created</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-white/5 text-slate-200">
              {users.length === 0 ? (
                <tr>
                  <td className="px-4 py-6 text-slate-400" colSpan={5}>
                    No internal users found.
                  </td>
                </tr>
              ) : (
                users.map((internalUser) => (
                  <tr key={internalUser.id}>
                    <td className="px-4 py-3 font-medium text-slate-100">{internalUser.name}</td>
                    <td className="px-4 py-3">{internalUser.phone ?? 'N/A'}</td>
                    <td className="px-4 py-3">{internalUser.role.replace(/_/g, ' ')}</td>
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
