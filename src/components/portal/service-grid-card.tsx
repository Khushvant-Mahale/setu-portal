import Link from 'next/link';
import type { LucideIcon } from 'lucide-react';

type ServiceGridCardProps = {
  label: string;
  href: string;
  icon: LucideIcon;
};

export function ServiceGridCard({ label, href, icon: Icon }: ServiceGridCardProps) {
  return (
    <Link
      href={href}
      className="group flex min-h-28 flex-col items-center justify-center gap-2.5 rounded-2xl border border-white/30 bg-gradient-to-b from-white/12 to-white/8 px-2.5 py-3.5 text-center text-white/90 shadow-[inset_0_1px_0_rgba(255,255,255,0.2)] transition duration-200 hover:-translate-y-0.5 hover:border-white/60 hover:from-white/20 hover:to-white/14 hover:shadow-[0_14px_28px_rgba(0,0,0,0.25)]"
    >
      <span className="rounded-xl border border-white/25 bg-sky-50/15 p-2.5 text-sky-100 transition group-hover:border-white/40 group-hover:bg-sky-50/25">
        <Icon className="h-5 w-5 sm:h-[1.35rem] sm:w-[1.35rem]" aria-hidden="true" />
      </span>
      <span className="text-xs font-semibold leading-tight text-slate-50 sm:text-[13px]">{label}</span>
    </Link>
  );
}
