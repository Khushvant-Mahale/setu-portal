import type { Route } from 'next';
import Link from 'next/link';

type AuthFooterLinksProps = {
  primaryHref: Route;
  primaryLabel: string;
  secondaryHref: Route;
  secondaryLabel: string;
};

export function AuthFooterLinks({ primaryHref, primaryLabel, secondaryHref, secondaryLabel }: AuthFooterLinksProps) {
  return (
    <div className="mt-5 flex flex-wrap gap-4 text-sm">
      <Link href={primaryHref} className="font-semibold text-blue-700 underline-offset-4 hover:text-blue-800 hover:underline">
        {primaryLabel}
      </Link>
      <Link href={secondaryHref} className="font-semibold text-slate-600 underline-offset-4 hover:text-slate-800 hover:underline">
        {secondaryLabel}
      </Link>
    </div>
  );
}
