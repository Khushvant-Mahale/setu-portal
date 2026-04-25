import type { ReactNode } from 'react';
import Link from 'next/link';
import type { AppUser } from '@/lib/auth';
import { ROLE_LABELS } from '@/lib/portal-config';
import { LogoutButton } from '@/components/auth/logout-button';

type DashboardShellProps = {
  title: string;
  description: string;
  user: AppUser;
  children: ReactNode;
};

export function DashboardShell({ title, description, user, children }: DashboardShellProps) {
  return (
    <div className="relative min-h-screen overflow-hidden px-4 py-7 text-slate-50 sm:px-8 sm:py-9 lg:px-12 lg:py-12">
      <div className="pointer-events-none absolute inset-0 opacity-80">
        <div className="absolute -left-24 top-10 h-80 w-80 rounded-full bg-cyan-300/20 blur-3xl" />
        <div className="absolute -top-24 left-1/3 h-[22rem] w-[22rem] rounded-full bg-indigo-300/15 blur-3xl" />
        <div className="absolute bottom-0 right-0 h-[28rem] w-[28rem] rounded-full bg-blue-300/10 blur-3xl" />
      </div>

      <div className="relative mx-auto w-full max-w-[92rem]">
        <main className="rounded-[2.25rem] border border-white/10 bg-slate-900/80 p-6 shadow-2xl shadow-black/20 backdrop-blur sm:p-8 lg:p-10">
          <header className="mb-8 border-b border-white/10 pb-6">
            <div className="flex flex-wrap items-start justify-between gap-4">
              <div>
                <p className="text-sm uppercase tracking-[0.24em] text-sky-300">{title}</p>
                <h2 className="mt-2 text-3xl font-semibold text-white">{description}</h2>
                {user.role === 'ADMIN' ? (
                  <nav className="mt-4 flex flex-wrap gap-2 text-xs font-semibold uppercase tracking-[0.08em]">
                    <Link
                      href="/dashboard/admin"
                      className="rounded-full border border-white/20 bg-white/10 px-3 py-1.5 text-slate-100 transition hover:bg-white/15"
                    >
                      Admin Service Management
                    </Link>
                  </nav>
                ) : null}
              </div>
              <div className="flex items-center gap-4">
                <div className="text-right text-xs leading-5 text-slate-300">
                  <p className="text-slate-100">{user.name}</p>
                  <p className="opacity-80">{ROLE_LABELS[user.role]}</p>
                </div>
                <LogoutButton />
              </div>
            </div>
          </header>
          {children}
        </main>
      </div>
    </div>
  );
}
