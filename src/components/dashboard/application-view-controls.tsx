'use client';

import { LayoutGrid, List, SlidersHorizontal } from 'lucide-react';

export type ViewMode = 'list' | 'columns';
export type ViewDensity = 'compact' | 'normal' | 'comfortable';

type ApplicationViewControlsProps = {
  viewMode: ViewMode;
  onViewModeChange: (mode: ViewMode) => void;
  density: ViewDensity;
  onDensityChange: (density: ViewDensity) => void;
};

export function ApplicationViewControls({
  viewMode,
  onViewModeChange,
  density,
  onDensityChange,
}: ApplicationViewControlsProps) {
  return (
    <div className="flex flex-wrap items-center justify-between gap-3.5 rounded-2xl border border-white/10 bg-slate-900/80 p-3.5 shadow-sm">
      <div className="flex flex-wrap items-center gap-3">
        <div className="flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-slate-400">
          <SlidersHorizontal className="h-3.5 w-3.5 text-sky-400" />
          <span>Layout Mode:</span>
        </div>
        <div className="inline-flex rounded-xl border border-white/15 bg-slate-950/70 p-1 shadow-inner">
          <button
            type="button"
            onClick={() => onViewModeChange('list')}
            className={`flex items-center gap-2 rounded-lg px-3.5 py-1.5 text-xs font-semibold transition-all ${
              viewMode === 'list'
                ? 'bg-sky-500 text-slate-950 shadow-md font-bold'
                : 'text-slate-300 hover:text-white hover:bg-white/5'
            }`}
          >
            <List className="h-3.5 w-3.5" />
            <span>List (Default)</span>
          </button>
          <button
            type="button"
            onClick={() => onViewModeChange('columns')}
            className={`flex items-center gap-2 rounded-lg px-3.5 py-1.5 text-xs font-semibold transition-all ${
              viewMode === 'columns'
                ? 'bg-sky-500 text-slate-950 shadow-md font-bold'
                : 'text-slate-300 hover:text-white hover:bg-white/5'
            }`}
          >
            <LayoutGrid className="h-3.5 w-3.5" />
            <span>Columns / Grid</span>
          </button>
        </div>
      </div>

      <div className="flex flex-wrap items-center gap-3">
        <span className="text-xs font-semibold uppercase tracking-wider text-slate-400">Size / Density:</span>
        <div className="inline-flex rounded-xl border border-white/15 bg-slate-950/70 p-1 shadow-inner">
          {(['compact', 'normal', 'comfortable'] as const).map((size) => (
            <button
              key={size}
              type="button"
              onClick={() => onDensityChange(size)}
              className={`capitalize rounded-lg px-3 py-1 text-xs font-semibold transition-all ${
                density === size
                  ? 'bg-white/20 text-white shadow-sm font-bold'
                  : 'text-slate-400 hover:text-slate-200 hover:bg-white/5'
              }`}
            >
              {size}
            </button>
          ))}
        </div>
      </div>
    </div>
  );
}
