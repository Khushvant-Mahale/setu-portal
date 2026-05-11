import type { LucideIcon } from 'lucide-react';
import Link from 'next/link';

type UtilityToolCardProps = {
  title: string;
  description: string;
  href?: string;
  icon: LucideIcon;
  status?: 'ready' | 'coming-soon';
  ctaLabel?: string;
};

export function UtilityToolCard({ title, description, href, icon: Icon, status = 'ready', ctaLabel }: UtilityToolCardProps) {
  const content = (
    <article
      className={`rounded-2xl border p-5 transition ${
        status === 'ready'
          ? 'border-slate-200 bg-white shadow-[0_16px_34px_rgba(15,23,42,0.08)] hover:-translate-y-0.5 hover:border-sky-300/40 hover:shadow-[0_20px_40px_rgba(15,23,42,0.14)]'
          : 'border-slate-200/80 bg-slate-50/85'
      }`}
    >
      <div className="flex items-start justify-between gap-3">
        <span
          className={`rounded-xl border p-3 ${
            status === 'ready'
              ? 'border-sky-200 bg-sky-50 text-sky-700'
              : 'border-slate-200 bg-white text-slate-500'
          }`}
        >
          <Icon className="h-5 w-5" aria-hidden="true" />
        </span>
        {status === 'coming-soon' ? (
          <span className="rounded-full border border-amber-300 bg-amber-50 px-2.5 py-1 text-[11px] font-semibold uppercase tracking-[0.12em] text-amber-700">
            Coming Soon
          </span>
        ) : (
          <span className="rounded-full border border-emerald-300 bg-emerald-50 px-2.5 py-1 text-[11px] font-semibold uppercase tracking-[0.12em] text-emerald-700">
            Ready
          </span>
        )}
      </div>
      <h4 className={`mt-4 text-lg font-semibold ${status === 'ready' ? 'text-slate-900' : 'text-slate-700'}`}>{title}</h4>
      <p className={`mt-2 text-sm leading-6 ${status === 'ready' ? 'text-slate-600' : 'text-slate-500'}`}>{description}</p>
      {status === 'ready' ? (
        <div className="mt-5 inline-flex rounded-xl bg-sky-600 px-4 py-2 text-sm font-semibold text-white shadow-sm">
          {ctaLabel ?? 'Open Tool'}
        </div>
      ) : (
        <p className="mt-5 text-sm font-semibold text-slate-500">Available in next phase</p>
      )}
    </article>
  );

  if (status === 'ready' && href) {
    return <Link href={href}>{content}</Link>;
  }

  return content;
}
