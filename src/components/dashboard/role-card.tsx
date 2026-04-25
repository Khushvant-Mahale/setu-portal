import Link from 'next/link';
import type { Route } from 'next';

type RoleCardProps = {
  title: string;
  href: Route;
  summary: string;
};

export function RoleCard({ title, href, summary }: RoleCardProps) {
  return (
    <Link href={href} className="block rounded-2xl border border-white/10 bg-white/5 p-5 transition hover:bg-white/10">
      <h3 className="text-lg font-medium text-white">{title}</h3>
      <p className="mt-2 text-sm leading-6 text-slate-300">{summary}</p>
    </Link>
  );
}
