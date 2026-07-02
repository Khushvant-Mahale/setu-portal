'use client';

import { useState } from 'react';
import { SubmitButton } from '@/components/dashboard/submit-button';
import type { PortalThemeConfig } from '@/lib/theme';

type PresetThemeItem = {
  id: string;
  name: string;
  headerSidebarBg: string;
  textColor: string;
  bodyBg: string;
  sidebarBtnStyle: string;
  sidebarBtnBg: string;
  sidebarActiveBtnOpacity: string;
  sidebarInactiveBtnBg: string;
  sidebarTextColor: string;
  headerTextColor: string;
  isDefault: boolean;
};

type ThemeSelectorClientProps = {
  presets: PresetThemeItem[];
  defaultTheme: PortalThemeConfig & { id: string };
  currentThemeId?: string | null;
  applyAction: (formData: FormData) => Promise<void>;
};

const btnColorRgbs: Record<string, string> = {
  blue: '37, 99, 235',
  emerald: '5, 150, 105',
  indigo: '79, 70, 229',
  rose: '225, 29, 72',
  saffron: '234, 88, 12',
  white: '255, 255, 255',
  black: '15, 23, 42'
};

export function ThemeSelectorClient({
  presets,
  defaultTheme,
  currentThemeId,
  applyAction
}: ThemeSelectorClientProps) {
  const [selectedThemeId, setSelectedThemeId] = useState<string>(
    currentThemeId || 'system-default'
  );

  // Find active theme configuration for mockup preview
  let activeTheme: PortalThemeConfig = defaultTheme;
  if (selectedThemeId !== 'system-default') {
    const found = presets.find((p) => p.id === selectedThemeId);
    if (found) {
      activeTheme = found;
    }
  }

  const {
    headerSidebarBg,
    textColor,
    bodyBg,
    sidebarBtnStyle,
    sidebarBtnBg,
    sidebarActiveBtnOpacity,
    sidebarInactiveBtnBg
  } = activeTheme;

  // Render mock preview styles
  const isDarkText = textColor === 'black';

  return (
    <form action={applyAction} className="mt-6">
      <input type="hidden" name="themeId" value={selectedThemeId} />

      <div className="grid gap-6 lg:grid-cols-[1.5fr_1fr] items-start">
        {/* Left Side: Preset List */}
        <div className="space-y-4">
          <div className="grid gap-2 sm:grid-cols-2">
            {/* System Default Option */}
            <label 
              onClick={() => setSelectedThemeId('system-default')}
              className={`relative flex items-center justify-between gap-3 rounded-lg border p-2 px-3 hover:border-slate-300 transition cursor-pointer ${
                selectedThemeId === 'system-default' 
                  ? 'border-blue-500 bg-blue-50/10' 
                  : 'border-slate-200 bg-white'
              }`}
            >
              <div className="flex items-center gap-2">
                <input
                  type="radio"
                  name="themeIdRadio"
                  value="system-default"
                  checked={selectedThemeId === 'system-default'}
                  onChange={() => setSelectedThemeId('system-default')}
                  className="h-4 w-4 border-slate-300 text-blue-600 focus:ring-blue-500 cursor-pointer"
                />
                <span className="font-semibold text-xs text-slate-800">System Default</span>
              </div>
              <div className="h-4.5 w-9 rounded border border-dashed border-slate-300 bg-white flex items-center justify-center text-[8px] text-slate-400 font-bold shrink-0">
                Auto
              </div>
            </label>

            {/* Presets List */}
            {presets.map((p) => {
              const isSelected = selectedThemeId === p.id;
              return (
                <label 
                  key={p.id}
                  onClick={() => setSelectedThemeId(p.id)}
                  className={`relative flex items-center justify-between gap-3 rounded-lg border p-2 px-3 hover:border-slate-300 transition cursor-pointer ${
                    isSelected ? 'border-blue-500 bg-blue-50/10' : 'border-slate-200 bg-white'
                  }`}
                >
                  <div className="flex items-center gap-2 truncate">
                    <input
                      type="radio"
                      name="themeIdRadio"
                      value={p.id}
                      checked={isSelected}
                      onChange={() => setSelectedThemeId(p.id)}
                      className="h-4 w-4 border-slate-300 text-blue-600 focus:ring-blue-500 cursor-pointer"
                    />
                    <span className="font-semibold text-xs text-slate-800 truncate" title={p.name}>
                      {p.name}
                    </span>
                  </div>
                  <div className="flex gap-1 shrink-0">
                    <div className="h-4 w-6 rounded border border-slate-200" style={{ background: p.headerSidebarBg }} />
                    <div className="h-4 w-6 rounded border border-slate-200" style={{ background: p.bodyBg }} />
                  </div>
                </label>
              );
            })}
          </div>

          <div className="flex justify-end pt-4 border-t border-slate-100">
            <SubmitButton
              idleLabel="Apply Selected Theme"
              pendingLabel="Applying Theme..."
              className="rounded-xl bg-[#0b3b82] px-5 py-2.5 text-sm font-semibold text-white transition hover:bg-[#0a326f]"
            />
          </div>
        </div>

        {/* Right Side: Live Mockup Preview */}
        <div className="rounded-xl border border-slate-200 bg-slate-50 p-4 space-y-3">
          <span className="text-[10px] font-bold uppercase tracking-wider text-slate-500 block">
            Theme Mockup Preview
          </span>

          <div 
            className="border border-slate-200 rounded-lg overflow-hidden shadow-sm h-48 flex flex-col transition"
            style={{ backgroundColor: bodyBg }}
          >
            {/* Header */}
            <div 
              className="h-10 border-b flex items-center justify-between px-3 transition"
              style={{ 
                background: headerSidebarBg, 
                borderColor: isDarkText ? 'rgba(0,0,0,0.08)' : 'rgba(255,255,255,0.1)',
                color: isDarkText ? '#0f172a' : '#ffffff' 
              }}
            >
              <div className="flex items-center gap-1">
                <div className="h-4.5 w-4.5 rounded bg-blue-600 flex items-center justify-center text-[8px] text-white font-bold">
                  से
                </div>
                <span className="text-[9px] font-extrabold tracking-wide">सेतु पोर्टल</span>
              </div>
              <div className="flex items-center gap-1.5">
                <div className="h-3.5 w-3.5 rounded-full" style={{ backgroundColor: isDarkText ? 'rgba(0,0,0,0.05)' : 'rgba(255,255,255,0.15)' }} />
                <div className="h-4 w-10 bg-slate-400/25 rounded" />
              </div>
            </div>

            {/* Sidebar and content */}
            <div className="flex flex-1 overflow-hidden">
              {/* Mock Sidebar */}
              <div 
                className="w-16 border-r flex flex-col p-1.5 space-y-1.5 transition"
                style={{ 
                  background: headerSidebarBg,
                  borderColor: isDarkText ? 'rgba(0,0,0,0.08)' : 'rgba(255,255,255,0.1)',
                }}
              >
                {[1, 2, 3].map((item, idx) => {
                  const isActive = idx === 0;
                  
                  let btnStyle: React.CSSProperties = {};
                  let dotColor = '#64748b';
                  let barColor = '#475569';

                  if (isActive) {
                    if (sidebarBtnStyle === 'glassy') {
                      btnStyle = {
                        background: isDarkText ? `rgba(15, 23, 42, ${sidebarActiveBtnOpacity})` : `rgba(255, 255, 255, ${sidebarActiveBtnOpacity})`,
                        borderRadius: '4px',
                      };
                      dotColor = isDarkText ? '#0f172a' : '#ffffff';
                      barColor = isDarkText ? '#0f172a' : '#ffffff';
                    } else {
                      const btnColorHex = btnColorRgbs[sidebarBtnBg] || '37, 99, 235';
                      btnStyle = {
                        background: `rgba(${btnColorHex}, ${sidebarActiveBtnOpacity})`,
                        borderLeft: `2px solid rgb(${btnColorHex})`
                      };
                      dotColor = `rgb(${btnColorHex})`;
                      barColor = `rgb(${btnColorHex})`;
                    }
                  } else {
                    if (sidebarInactiveBtnBg === 'filled') {
                      btnStyle = {
                        background: isDarkText ? 'rgba(15,23,42,0.04)' : 'rgba(255,255,255,0.06)',
                        borderRadius: '3px'
                      };
                    }
                    dotColor = isDarkText ? '#94a3b8' : 'rgba(255,255,255,0.4)';
                    barColor = isDarkText ? '#64748b' : 'rgba(255,255,255,0.5)';
                  }

                  return (
                    <div 
                      key={item} 
                      className="h-4 flex items-center gap-1 px-1 transition"
                      style={btnStyle}
                    >
                      <div 
                        className="h-1 w-1 rounded-full shrink-0" 
                        style={{ backgroundColor: dotColor }} 
                      />
                      <div 
                        className="h-0.5 w-8 rounded shrink-0" 
                        style={{ backgroundColor: barColor }} 
                      />
                    </div>
                  );
                })}
              </div>

              {/* Mock Body */}
              <div className="flex-1 p-2 space-y-2 overflow-hidden">
                <div className="flex items-center justify-between">
                  <div className="h-2 w-10 bg-slate-400/20 rounded" />
                  <div className="h-3.5 w-8 bg-blue-600/80 rounded" />
                </div>
                <div className="grid grid-cols-2 gap-1.5">
                  {[1, 2].map((i) => (
                    <div key={i} className="bg-white border border-slate-200 rounded p-1.5 shadow-sm space-y-1">
                      <div className="h-2 w-6 bg-slate-400/30 rounded" />
                      <div className="h-1 w-full bg-slate-400/20 rounded" />
                      <div className="h-1 w-4 bg-slate-400/20 rounded" />
                    </div>
                  ))}
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </form>
  );
}
