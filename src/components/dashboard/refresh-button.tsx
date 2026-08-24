'use client';

import { useTransition } from 'react';
import { useRouter } from 'next/navigation';
import { triggerSidebarCountsRefresh } from '@/components/dashboard/sidebar-counts-context';

type RefreshButtonProps = {
  variant?: 'header' | 'section';
  label?: string;
  className?: string;
};

export function RefreshButton({ variant = 'header', label, className = '' }: RefreshButtonProps) {
  const router = useRouter();
  const [isPending, startTransition] = useTransition();

  const handleRefresh = () => {
    triggerSidebarCountsRefresh();
    startTransition(() => {
      router.refresh();
    });
  };

  if (variant === 'header') {
    return (
      <button
        onClick={handleRefresh}
        disabled={isPending}
        title="Refresh page data without reloading app"
        className={`group flex items-center gap-2 rounded-xl border border-white/10 bg-white/5 px-3 py-2 text-xs font-semibold text-blue-100 transition-all duration-300 hover:bg-white/10 hover:border-white/20 hover:shadow-lg hover:-translate-y-0.5 disabled:opacity-60 disabled:pointer-events-none ${className}`}
      >
        <span className={`inline-block transition-transform duration-500 ${isPending ? 'animate-spin text-sky-300' : 'group-hover:rotate-180'}`}>
          🔄
        </span>
        <span className="hidden sm:inline">{isPending ? 'Refreshing...' : label ?? 'Refresh'}</span>
      </button>
    );
  }

  return (
    <button
      onClick={handleRefresh}
      disabled={isPending}
      title="Refresh section data"
      className={`inline-flex items-center gap-2 rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-xs font-bold text-slate-700 shadow-sm transition hover:bg-slate-50 hover:border-slate-400 disabled:opacity-60 disabled:pointer-events-none ${className}`}
    >
      <span className={`inline-block transition-transform duration-500 ${isPending ? 'animate-spin text-sky-600' : 'hover:rotate-180'}`}>
        🔄
      </span>
      <span>{isPending ? 'Refreshing...' : label ?? 'Refresh Data'}</span>
    </button>
  );
}
