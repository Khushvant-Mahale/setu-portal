import type { Route } from 'next';
import type { ReactNode } from 'react';
import { ArrowLeft, ShieldCheck } from 'lucide-react';
import Link from 'next/link';

type AuthShellProps = {
  eyebrow: string;
  title: string;
  subtitle: string;
  highlights: string[];
  children: ReactNode;
  footerLinkHref: Route;
  footerLinkLabel: string;
};

export function AuthShell({
  eyebrow,
  title,
  subtitle,
  highlights,
  children,
  footerLinkHref,
  footerLinkLabel,
}: AuthShellProps) {
  return (
    <main className="relative min-h-screen overflow-hidden px-4 py-7 text-slate-100 sm:px-8 sm:py-9 lg:px-12 lg:py-12">
      <div className="pointer-events-none absolute inset-0 opacity-80">
        <div className="absolute -left-24 top-10 h-80 w-80 rounded-full bg-cyan-300/20 blur-3xl" />
        <div className="absolute -top-24 left-1/3 h-[22rem] w-[22rem] rounded-full bg-indigo-300/15 blur-3xl" />
        <div className="absolute bottom-0 right-0 h-[28rem] w-[28rem] rounded-full bg-blue-300/10 blur-3xl" />
      </div>

      <div className="relative mx-auto grid w-full max-w-[92rem] gap-6 xl:grid-cols-[1.12fr_0.88fr] xl:items-stretch xl:gap-8">
        <section className="flex flex-col justify-between rounded-[2.25rem] border border-white/10 bg-white/5 p-6 shadow-[0_24px_64px_rgba(2,8,23,0.22)] backdrop-blur sm:p-8 lg:p-10">
          <div>
            <Link href="/" className="inline-flex items-center gap-2 rounded-full border border-white/15 bg-white/10 px-4 py-2 text-sm font-medium text-white transition hover:bg-white/15">
              <ArrowLeft className="h-4 w-4" aria-hidden="true" />
              Back to home
            </Link>

            <p className="mt-8 text-xs font-semibold uppercase tracking-[0.28em] text-sky-100/90">{eyebrow}</p>
            <h1 className="mt-4 text-4xl font-extrabold leading-[1.05] text-white sm:text-5xl lg:text-6xl">{title}</h1>
            <p className="mt-4 max-w-2xl text-sm leading-7 text-slate-100/95 sm:text-base sm:leading-8">{subtitle}</p>
          </div>

          <div className="mt-10 grid gap-3 sm:grid-cols-2">
            {highlights.map((highlight) => (
              <div key={highlight} className="rounded-2xl border border-white/15 bg-white/10 px-4 py-4 text-sm font-medium text-slate-100 shadow-[inset_0_1px_0_rgba(255,255,255,0.14)]">
                {highlight}
              </div>
            ))}
          </div>

          <div className="mt-8 rounded-[1.75rem] border border-white/15 bg-slate-950/25 p-5 sm:p-6">
            <div className="flex items-start gap-3">
              <span className="inline-flex rounded-2xl border border-white/15 bg-sky-100/10 p-3 text-sky-100">
                <ShieldCheck className="h-5 w-5" aria-hidden="true" />
              </span>
              <div>
                <p className="text-sm font-semibold text-white">Secure portal access</p>
                <p className="mt-1 text-sm leading-6 text-slate-200/90">
                  Use your registered mobile number to continue. The same portal styling and controls are used across the landing and auth flows.
                </p>
              </div>
            </div>
          </div>
        </section>

        <section className="flex items-stretch">
          <div className="flex w-full flex-col rounded-[2.25rem] border border-white/10 bg-white p-6 text-slate-900 shadow-[0_28px_72px_rgba(8,22,64,0.34)] sm:p-8 lg:p-10">
            {children}

            <div className="mt-8 border-t border-slate-200 pt-5">
              <Link href={footerLinkHref} className="inline-flex text-sm font-semibold text-blue-700 underline-offset-4 hover:text-blue-800 hover:underline">
                {footerLinkLabel}
              </Link>
            </div>
          </div>
        </section>
      </div>
    </main>
  );
}
