'use client';

import React from 'react';

type OfficialApplicationIdBadgeProps = {
  officialApplicationId?: string | null;
  className?: string;
  size?: 'sm' | 'md' | 'lg';
};

export function OfficialApplicationIdBadge({
  officialApplicationId,
  className = '',
  size = 'md',
}: OfficialApplicationIdBadgeProps) {
  if (!officialApplicationId) return null;

  const sizeStyles =
    size === 'sm'
      ? 'px-2 py-0.5 text-[11px]'
      : size === 'lg'
        ? 'px-3.5 py-1.5 text-sm font-bold'
        : 'px-2.5 py-1 text-xs font-semibold';

  return (
    <span
      className={`inline-flex items-center gap-1.5 rounded-full border border-amber-400/40 bg-gradient-to-r from-amber-500/20 via-orange-500/20 to-yellow-500/20 text-amber-300 shadow-[0_0_12px_rgba(245,158,11,0.25)] backdrop-blur-md transition-all hover:border-amber-300 ${sizeStyles} ${className}`}
      title="Official Government Application Reference ID"
    >
      <span className="relative flex h-2 w-2">
        <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-amber-400 opacity-75"></span>
        <span className="relative inline-flex h-2 w-2 rounded-full bg-amber-400"></span>
      </span>
      <span className="text-[10px] uppercase tracking-wider text-amber-400/90 font-bold">Govt Ref ID:</span>
      <span className="font-mono tracking-tight text-white">{officialApplicationId}</span>
    </span>
  );
}
