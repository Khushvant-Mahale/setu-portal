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
    <div className="flex flex-wrap items-center justify-between gap-3.5 rounded-2xl border border-slate-200 bg-white p-3.5 shadow-sm">
      <div className="flex flex-wrap items-center gap-3">
        <div className="flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-slate-600">
          <SlidersHorizontal className="h-3.5 w-3.5 text-blue-600" />
          <span>Layout Mode:</span>
        </div>
        <div className="inline-flex rounded-xl border border-slate-200 bg-slate-50 p-1">
          <button
            type="button"
            onClick={() => onViewModeChange('list')}
            className={`flex items-center gap-2 rounded-lg px-3.5 py-1.5 text-xs font-semibold transition-all ${
              viewMode === 'list'
                ? 'bg-blue-600 text-white shadow-sm font-bold'
                : 'text-slate-600 hover:text-slate-900 hover:bg-slate-200/60'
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
                ? 'bg-blue-600 text-white shadow-sm font-bold'
                : 'text-slate-600 hover:text-slate-900 hover:bg-slate-200/60'
            }`}
          >
            <LayoutGrid className="h-3.5 w-3.5" />
            <span>Columns / Grid</span>
          </button>
        </div>
      </div>

      <div className="flex flex-wrap items-center gap-3">
        <span className="text-xs font-bold uppercase tracking-wider text-slate-600">Size / Density:</span>
        <div className="inline-flex rounded-xl border border-slate-200 bg-slate-50 p-1">
          {(['compact', 'normal', 'comfortable'] as const).map((size) => (
            <button
              key={size}
              type="button"
              onClick={() => onDensityChange(size)}
              className={`capitalize rounded-lg px-3 py-1 text-xs font-semibold transition-all ${
                density === size
                  ? 'bg-white text-slate-900 shadow-sm font-bold border border-slate-200'
                  : 'text-slate-500 hover:text-slate-800 hover:bg-slate-200/50'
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
