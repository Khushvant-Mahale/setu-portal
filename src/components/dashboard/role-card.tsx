import Link from 'next/link';
import type { Route } from 'next';

type RoleCardProps = {
  title: string;
  href: Route;
  summary: string;
};

export function RoleCard({ title, href, summary }: RoleCardProps) {
  return (
    <Link href={href} className="block rounded-2xl border border-slate-200 bg-white p-5 transition hover:border-blue-300 hover:bg-blue-50/40">
      <p className="text-[11px] font-semibold uppercase tracking-[0.16em] text-blue-800">Service Role</p>
      <h3 className="mt-2 text-lg font-semibold text-slate-900">{title}</h3>
      <p className="mt-2 text-sm leading-6 text-slate-600">{summary}</p>
    </Link>
  );
}
