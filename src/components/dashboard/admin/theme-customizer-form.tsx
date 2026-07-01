'use client';

import { useState, useEffect } from 'react';
import type { PortalThemeConfig } from '@/lib/theme';
import { updatePortalThemeAction, savePortalPresetThemeAction } from '@/app/(dashboard)/dashboard/admin/actions';

type ThemeCustomizerFormProps = {
  currentTheme: PortalThemeConfig;
};

const PRESET_GRADIENTS = [
  {
    name: 'Midnight Navy',
    bg: 'linear-gradient(135deg, #0f172a 0%, #1e3a8a 50%, #3b82f6 100%)',
    textColor: 'white',
    bodyBg: '#f8fafc',
    sidebarBtnStyle: 'glassy',
    sidebarBtnBg: 'blue',
    sidebarActiveBtnOpacity: '0.12',
    sidebarInactiveBtnBg: 'transparent',
    preview: 'from-slate-900 via-blue-900 to-blue-500'
  },
  {
    name: 'Ocean Breeze',
    bg: 'linear-gradient(135deg, #0f172a 0%, #0d9488 50%, #2dd4bf 100%)',
    textColor: 'white',
    bodyBg: '#f0fdfa',
    sidebarBtnStyle: 'glassy',
    sidebarBtnBg: 'emerald',
    sidebarActiveBtnOpacity: '0.12',
    sidebarInactiveBtnBg: 'transparent',
    preview: 'from-slate-900 via-teal-800 to-teal-400'
  },
  {
    name: 'Emerald Forest',
    bg: 'linear-gradient(135deg, #022c22 0%, #065f46 50%, #10b981 100%)',
    textColor: 'white',
    bodyBg: '#f0fdf4',
    sidebarBtnStyle: 'classic',
    sidebarBtnBg: 'emerald',
    sidebarActiveBtnOpacity: '0.15',
    sidebarInactiveBtnBg: 'transparent',
    preview: 'from-emerald-950 via-emerald-800 to-emerald-500'
  },
  {
    name: 'Sunset Glow',
    bg: 'linear-gradient(135deg, #311042 0%, #701a75 50%, #db2777 100%)',
    textColor: 'white',
    bodyBg: '#fdf2f8',
    sidebarBtnStyle: 'glassy',
    sidebarBtnBg: 'rose',
    sidebarActiveBtnOpacity: '0.15',
    sidebarInactiveBtnBg: 'transparent',
    preview: 'from-purple-950 via-fuchsia-800 to-pink-500'
  },
  {
    name: 'Setu Saffron',
    bg: 'linear-gradient(135deg, #1e1b4b 0%, #312e81 40%, #ea580c 100%)',
    textColor: 'white',
    bodyBg: '#fff7ed',
    sidebarBtnStyle: 'classic',
    sidebarBtnBg: 'saffron',
    sidebarActiveBtnOpacity: '0.15',
    sidebarInactiveBtnBg: 'transparent',
    preview: 'from-indigo-950 via-indigo-900 to-orange-600'
  },
  {
    name: 'Classic White',
    bg: '#ffffff',
    textColor: 'black',
    bodyBg: '#f8fafc',
    sidebarBtnStyle: 'classic',
    sidebarBtnBg: 'blue',
    sidebarActiveBtnOpacity: '0.12',
    sidebarInactiveBtnBg: 'transparent',
    preview: 'bg-white border border-slate-200'
  },
  {
    name: 'Minimalist Slate',
    bg: 'linear-gradient(135deg, #f8fafc 0%, #cbd5e1 100%)',
    textColor: 'black',
    bodyBg: '#f1f5f9',
    sidebarBtnStyle: 'classic',
    sidebarBtnBg: 'indigo',
    sidebarActiveBtnOpacity: '0.12',
    sidebarInactiveBtnBg: 'transparent',
    preview: 'from-slate-50 to-slate-300'
  }
];

export function ThemeCustomizerForm({ currentTheme }: ThemeCustomizerFormProps) {
  // Mode selection: 'solid' | 'gradient'
  const isInitialGradient = currentTheme.headerSidebarBg.includes('gradient');
  const [mode, setMode] = useState<'solid' | 'gradient'>(isInitialGradient ? 'gradient' : 'solid');

  // Colors states
  const [headerSidebarBg, setHeaderSidebarBg] = useState(currentTheme.headerSidebarBg);
  const [textColor, setTextColor] = useState(currentTheme.textColor);
  const [bodyBg, setBodyBg] = useState(currentTheme.bodyBg);
  
  // Sidebar button customization states
  const [sidebarBtnStyle, setSidebarBtnStyle] = useState(currentTheme.sidebarBtnStyle || 'classic');
  const [sidebarBtnBg, setSidebarBtnBg] = useState(currentTheme.sidebarBtnBg || 'blue');
  const [sidebarActiveBtnOpacity, setSidebarActiveBtnOpacity] = useState(currentTheme.sidebarActiveBtnOpacity || '0.15');
  const [sidebarInactiveBtnBg, setSidebarInactiveBtnBg] = useState(currentTheme.sidebarInactiveBtnBg || 'transparent');

  // Text color customization states
  const [sidebarTextColor, setSidebarTextColor] = useState(currentTheme.sidebarTextColor || 'auto');
  const [headerTextColor, setHeaderTextColor] = useState(currentTheme.headerTextColor || 'auto');

  // Gradient Builder States
  const [gradientAngle, setGradientAngle] = useState('135deg');
  const [colorStop1, setColorStop1] = useState('#0f172a');
  const [colorStop2, setColorStop2] = useState('#3b82f6');
  const [colorStop3, setColorStop3] = useState('#2dd4bf');
  const [enableStop3, setEnableStop3] = useState(false);

  // Extract color stops from initial gradient string if it matches our format
  useEffect(() => {
    if (isInitialGradient) {
      const bg = currentTheme.headerSidebarBg;
      const angleMatch = bg.match(/(\d+deg)/);
      if (angleMatch) setGradientAngle(angleMatch[1]);

      const hexMatches = bg.match(/#[0-9a-fA-F]{6}/g);
      if (hexMatches && hexMatches.length >= 2) {
        setColorStop1(hexMatches[0]);
        setColorStop2(hexMatches[1]);
        if (hexMatches.length >= 3) {
          setColorStop3(hexMatches[2]);
          setEnableStop3(true);
        } else {
          setEnableStop3(false);
        }
      }
    }
  }, [currentTheme.headerSidebarBg, isInitialGradient]);

  // Construct gradient string whenever builder parameters change
  useEffect(() => {
    if (mode === 'gradient') {
      const gradient = enableStop3
        ? `linear-gradient(${gradientAngle}, ${colorStop1} 0%, ${colorStop2} 50%, ${colorStop3} 100%)`
        : `linear-gradient(${gradientAngle}, ${colorStop1} 0%, ${colorStop2} 100%)`;
      setHeaderSidebarBg(gradient);
    }
  }, [mode, gradientAngle, colorStop1, colorStop2, colorStop3, enableStop3]);

  // Apply a preset
  const applyPreset = (preset: typeof PRESET_GRADIENTS[0]) => {
    setHeaderSidebarBg(preset.bg);
    setTextColor(preset.textColor);
    setBodyBg(preset.bodyBg);
    setSidebarBtnStyle(preset.sidebarBtnStyle || 'classic');
    setSidebarBtnBg(preset.sidebarBtnBg || 'blue');
    setSidebarActiveBtnOpacity(preset.sidebarActiveBtnOpacity || '0.15');
    setSidebarInactiveBtnBg(preset.sidebarInactiveBtnBg || 'transparent');
    setSidebarTextColor('auto');
    setHeaderTextColor('auto');
    if (preset.bg.includes('gradient')) {
      setMode('gradient');
    } else {
      setMode('solid');
    }
  };



  const btnColorRgbs: Record<string, string> = {
    blue: '26, 115, 232',
    emerald: '16, 185, 129',
    indigo: '99, 102, 241',
    rose: '244, 63, 94',
    saffron: '234, 88, 12',
    white: '255, 255, 255'
  };

  return (
    <div className="grid gap-6 lg:grid-cols-[1.4fr_1fr] items-start lg:h-[calc(100vh-13rem)] lg:overflow-hidden">
      
      {/* Settings Panel */}
      <form action={updatePortalThemeAction} className="space-y-5 rounded-2xl border border-slate-200 bg-slate-50 p-5 shadow-sm lg:h-full lg:overflow-y-auto">
        <input type="hidden" name="redirectTo" value="/dashboard/admin/settings" />
        <input type="hidden" name="headerSidebarBg" value={headerSidebarBg} />
        <input type="hidden" name="sidebarBtnStyle" value={sidebarBtnStyle} />
        <input type="hidden" name="sidebarBtnBg" value={sidebarBtnBg} />
        <input type="hidden" name="sidebarActiveBtnOpacity" value={sidebarActiveBtnOpacity} />
        <input type="hidden" name="sidebarInactiveBtnBg" value={sidebarInactiveBtnBg} />
        <input type="hidden" name="sidebarTextColor" value={sidebarTextColor} />
        <input type="hidden" name="headerTextColor" value={headerTextColor} />
        
        {/* Preset selections */}
        <div>
          <span className="text-xs font-bold uppercase tracking-[0.1em] text-slate-500 block mb-3">
            Select a Preset Brand Theme
          </span>
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
            {PRESET_GRADIENTS.map((p) => {
              const isActive = headerSidebarBg === p.bg && sidebarBtnStyle === p.sidebarBtnStyle && sidebarBtnBg === p.sidebarBtnBg;
              return (
                <button
                  type="button"
                  key={p.name}
                  onClick={() => applyPreset(p)}
                  className={`flex items-center gap-2 p-1.5 px-2.5 rounded-lg border bg-white text-left transition cursor-pointer ${
                    isActive 
                      ? 'border-blue-600 ring-2 ring-blue-100 shadow-sm' 
                      : 'border-slate-200 hover:border-slate-300'
                  }`}
                >
                  <div className={`h-4 w-7 rounded border border-slate-200 shrink-0 bg-gradient-to-r ${p.preview}`} />
                  <span className="text-[10px] font-bold text-slate-800 truncate">
                    {p.name}
                  </span>
                </button>
              );
            })}
          </div>
        </div>

        <hr className="border-slate-200" />

        {/* Background customizer */}
        <div className="space-y-4">
          <div className="flex justify-between items-center">
            <span className="text-xs font-bold uppercase tracking-[0.1em] text-slate-500">
              Customize Sidebar + Upperbar Background
            </span>
            <div className="flex rounded-lg border border-slate-200 bg-white p-0.5 text-[11px] font-bold">
              <button
                type="button"
                onClick={() => {
                  setMode('solid');
                  setHeaderSidebarBg('#ffffff');
                }}
                className={`rounded-md px-3 py-1 transition cursor-pointer ${
                  mode === 'solid' ? 'bg-slate-900 text-white' : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                Solid Color
              </button>
              <button
                type="button"
                onClick={() => setMode('gradient')}
                className={`rounded-md px-3 py-1 transition cursor-pointer ${
                  mode === 'gradient' ? 'bg-slate-900 text-white' : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                Gradient Maker
              </button>
            </div>
          </div>

          {/* Solid Color Mode Controls */}
          {mode === 'solid' && (
            <div className="grid gap-3 sm:grid-cols-2">
              <label className="text-xs font-semibold text-slate-700">
                <span className="mb-1 block uppercase tracking-wider">Select Background Color</span>
                <div className="flex items-center gap-2 mt-1">
                  <input
                    type="color"
                    value={headerSidebarBg.startsWith('#') ? headerSidebarBg : '#ffffff'}
                    onChange={(e) => setHeaderSidebarBg(e.target.value)}
                    className="h-10 w-14 cursor-pointer rounded-lg border border-slate-300 p-1 bg-white"
                  />
                  <input
                    type="text"
                    value={headerSidebarBg}
                    onChange={(e) => setHeaderSidebarBg(e.target.value)}
                    placeholder="#ffffff"
                    maxLength={7}
                    className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 font-mono"
                  />
                </div>
              </label>
            </div>
          )}

          {/* Gradient Builder Mode Controls */}
          {mode === 'gradient' && (
            <div className="space-y-4 rounded-xl border border-slate-200/80 bg-white p-4">
              <div className="grid gap-4 sm:grid-cols-3">
                <label className="text-xs font-semibold text-slate-700">
                  <span className="mb-1.5 block uppercase tracking-wider">Gradient Angle</span>
                  <select
                    value={gradientAngle}
                    onChange={(e) => setGradientAngle(e.target.value)}
                    className="w-full rounded-lg border border-slate-300 bg-white px-2 py-2 text-xs text-slate-900 outline-none"
                  >
                    <option value="90deg">To Right (90°)</option>
                    <option value="135deg">Diagonal (135°)</option>
                    <option value="180deg">To Bottom (180°)</option>
                    <option value="45deg">Diagonal Up (45°)</option>
                  </select>
                </label>

                <label className="text-xs font-semibold text-slate-700">
                  <span className="mb-1.5 block uppercase tracking-wider">Color Stop 1</span>
                  <div className="flex items-center gap-1.5">
                    <input
                      type="color"
                      value={colorStop1}
                      onChange={(e) => setColorStop1(e.target.value)}
                      className="h-8 w-10 cursor-pointer rounded border border-slate-300 p-0.5 bg-white"
                    />
                    <input
                      type="text"
                      value={colorStop1}
                      onChange={(e) => setColorStop1(e.target.value)}
                      maxLength={7}
                      className="w-full rounded border border-slate-300 bg-white px-2 py-1.5 text-xs text-slate-900 font-mono"
                    />
                  </div>
                </label>

                <label className="text-xs font-semibold text-slate-700">
                  <span className="mb-1.5 block uppercase tracking-wider">Color Stop 2</span>
                  <div className="flex items-center gap-1.5">
                    <input
                      type="color"
                      value={colorStop2}
                      onChange={(e) => setColorStop2(e.target.value)}
                      className="h-8 w-10 cursor-pointer rounded border border-slate-300 p-0.5 bg-white"
                    />
                    <input
                      type="text"
                      value={colorStop2}
                      onChange={(e) => setColorStop2(e.target.value)}
                      maxLength={7}
                      className="w-full rounded border border-slate-300 bg-white px-2 py-1.5 text-xs text-slate-900 font-mono"
                    />
                  </div>
                </label>
              </div>

              <div className="border-t border-slate-100 pt-3">
                <label className="flex items-center gap-2 cursor-pointer select-none text-xs font-bold text-slate-700">
                  <input
                    type="checkbox"
                    checked={enableStop3}
                    onChange={(e) => setEnableStop3(e.target.checked)}
                    className="rounded border-slate-300 text-blue-600 focus:ring-blue-500"
                  />
                  Add Third Color Stop (Multi-Color Gradient)
                </label>

                {enableStop3 && (
                  <div className="grid gap-3 sm:grid-cols-2 mt-3 pl-5 border-l-2 border-slate-100">
                    <label className="text-xs font-semibold text-slate-700">
                      <span className="mb-1 block uppercase tracking-wider">Color Stop 3</span>
                      <div className="flex items-center gap-2">
                        <input
                          type="color"
                          value={colorStop3}
                          onChange={(e) => setColorStop3(e.target.value)}
                          className="h-8 w-12 cursor-pointer rounded border border-slate-300 p-0.5 bg-white"
                        />
                        <input
                          type="text"
                          value={colorStop3}
                          onChange={(e) => setColorStop3(e.target.value)}
                          maxLength={7}
                          className="w-full rounded border border-slate-300 bg-white px-3 py-1.5 text-xs text-slate-900 font-mono"
                        />
                      </div>
                    </label>
                  </div>
                )}
              </div>
            </div>
          )}
        </div>

        <hr className="border-slate-200" />

        {/* Sidebar Button Customizer */}
        <div className="space-y-4">
          <span className="text-xs font-bold uppercase tracking-[0.1em] text-slate-500 block">
            Sidebar Buttons Style & Transparency Customizer
          </span>
          <div className="grid gap-5 sm:grid-cols-2">
            
            {/* Button Style selector */}
            <div className="space-y-2">
              <span className="text-xs font-bold text-slate-700 block uppercase tracking-wider">Active Surface Effect</span>
              <div className="grid grid-cols-2 gap-2">
                <button
                  type="button"
                  onClick={() => setSidebarBtnStyle('classic')}
                  className={`flex flex-col items-center justify-center p-3 rounded-xl border bg-white transition cursor-pointer text-center ${
                    sidebarBtnStyle === 'classic'
                      ? 'border-blue-600 ring-2 ring-blue-100 font-bold'
                      : 'border-slate-200 hover:border-slate-300 text-slate-600'
                  }`}
                >
                  <span className="text-xs">Classic Flat</span>
                  <span className="text-[10px] text-slate-400 mt-1">Left accent border</span>
                </button>
                
                <button
                  type="button"
                  onClick={() => setSidebarBtnStyle('glassy')}
                  className={`flex flex-col items-center justify-center p-3 rounded-xl border bg-white transition cursor-pointer text-center ${
                    sidebarBtnStyle === 'glassy'
                      ? 'border-blue-600 ring-2 ring-blue-100 font-bold'
                      : 'border-slate-200 hover:border-slate-300 text-slate-600'
                  }`}
                >
                  <span className="text-xs">Glossy Glassmorphic</span>
                  <span className="text-[10px] text-slate-400 mt-1">Frosted blur + shadow</span>
                </button>
              </div>
            </div>

            {/* Button active color selector */}
            <div className="space-y-2">
              <span className="text-xs font-bold text-slate-700 block uppercase tracking-wider">Active Color Tone</span>
              <div className="grid grid-cols-3 gap-2">
                {[
                  { value: 'blue', label: 'Blue', color: '#1a73e8' },
                  { value: 'emerald', label: 'Green', color: '#10b981' },
                  { value: 'indigo', label: 'Indigo', color: '#6366f1' },
                  { value: 'rose', label: 'Rose', color: '#f43f5e' },
                  { value: 'saffron', label: 'Saffron', color: '#ea580c' },
                  { value: 'white', label: 'White', color: '#ffffff' }
                ].map((c) => {
                  const isActive = sidebarBtnBg === c.value;
                  return (
                    <button
                      type="button"
                      key={c.value}
                      onClick={() => setSidebarBtnBg(c.value)}
                      disabled={sidebarBtnStyle === 'glassy'}
                      className={`flex flex-col items-center justify-center p-1.5 rounded-lg border bg-white transition cursor-pointer text-center disabled:opacity-40 disabled:cursor-not-allowed ${
                        isActive && sidebarBtnStyle !== 'glassy'
                          ? 'border-blue-600 ring-2 ring-blue-100 font-semibold'
                          : 'border-slate-200 hover:border-slate-300 text-slate-600'
                      }`}
                    >
                      <span className="h-3.5 w-3.5 rounded-full border border-slate-300" style={{ backgroundColor: c.color }} />
                      <span className="text-[10px] mt-1 font-medium">{c.label}</span>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* NEW: Active Button Opacity Slider/Select */}
            <div className="space-y-2">
              <span className="text-xs font-bold text-slate-700 block uppercase tracking-wider">Active Highlight Transparency</span>
              <select
                value={sidebarActiveBtnOpacity}
                onChange={(e) => setSidebarActiveBtnOpacity(e.target.value)}
                className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs text-slate-900 outline-none font-semibold"
              >
                <option value="0.08">8% - Extremely Subtle Frosting</option>
                <option value="0.12">12% - Light Translucent (Clean)</option>
                <option value="0.18">18% - Standard Overlay</option>
                <option value="0.28">28% - Rich Highlight Tone</option>
                <option value="0.40">40% - Deep Frosted Highlight</option>
                <option value="0.85">85% - Solid Contrast Fill</option>
              </select>
            </div>

            {/* NEW: Inactive Button Background Mode */}
            <div className="space-y-2">
              <span className="text-xs font-bold text-slate-700 block uppercase tracking-wider">All Non-Active Buttons Surface</span>
              <div className="grid grid-cols-2 gap-2">
                <button
                  type="button"
                  onClick={() => setSidebarInactiveBtnBg('transparent')}
                  className={`flex flex-col items-center justify-center py-2.5 px-3 rounded-lg border bg-white transition cursor-pointer text-center ${
                    sidebarInactiveBtnBg === 'transparent'
                      ? 'border-blue-600 ring-2 ring-blue-100 font-bold'
                      : 'border-slate-200 hover:border-slate-300 text-slate-600'
                  }`}
                >
                  <span className="text-xs">Transparent</span>
                  <span className="text-[9px] text-slate-400 mt-0.5">Let background show</span>
                </button>
                <button
                  type="button"
                  onClick={() => setSidebarInactiveBtnBg('filled')}
                  className={`flex flex-col items-center justify-center py-2.5 px-3 rounded-lg border bg-white transition cursor-pointer text-center ${
                    sidebarInactiveBtnBg === 'filled'
                      ? 'border-blue-600 ring-2 ring-blue-100 font-bold'
                      : 'border-slate-200 hover:border-slate-300 text-slate-600'
                  }`}
                >
                  <span className="text-xs">Soft Frosted</span>
                  <span className="text-[9px] text-slate-400 mt-0.5">Subtle frosted shell</span>
                </button>
              </div>
            </div>

          </div>
        </div>

        <hr className="border-slate-200" />

        {/* Text and Body Colors */}
        <div className="grid gap-4 sm:grid-cols-2">
          <label className="text-xs font-bold uppercase tracking-[0.08em] text-slate-700">
            <span className="mb-1 block">Upperbar & Sidebar Text Contrast</span>
            <select
              name="textColor"
              value={textColor}
              onChange={(e) => setTextColor(e.target.value)}
              className="mt-1 w-full rounded-lg border border-slate-300 bg-white px-3 py-2.5 text-sm text-slate-900 outline-none focus:border-blue-500 font-semibold"
            >
              <option value="black">🖤 Dark / Black Text (for light backgrounds)</option>
              <option value="white">🤍 Light / White Text (for dark backgrounds)</option>
            </select>
          </label>

          <label className="text-xs font-bold uppercase tracking-[0.08em] text-slate-700">
            <span className="mb-1 block">Portal Body Background</span>
            <div className="mt-1 flex items-center gap-2">
              <input
                type="color"
                name="bodyBg"
                value={bodyBg}
                onChange={(e) => setBodyBg(e.target.value)}
                className="h-10 w-14 cursor-pointer rounded-lg border border-slate-300 p-1 bg-white"
              />
              <input
                type="text"
                value={bodyBg}
                onChange={(e) => setBodyBg(e.target.value)}
                placeholder="#f8fafc"
                maxLength={7}
                className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 font-mono"
              />
            </div>
          </label>
        </div>

        <hr className="border-slate-200" />

        {/* Header & Sidebar Text Color Customizer */}
        <div className="space-y-4">
          <span className="text-xs font-bold uppercase tracking-[0.1em] text-slate-500 block">
            Header & Sidebar Text Color Customizer
          </span>
          <div className="grid gap-4 sm:grid-cols-2">
            {/* Header Text Color */}
            <div className="space-y-2">
              <span className="text-xs font-bold text-slate-700 block uppercase tracking-wider">Header Text Color</span>
              <p className="text-[10px] text-slate-400 leading-snug">Controls breadcrumb text, role title, and subtitle on the top bar.</p>
              <div className="grid grid-cols-2 gap-2">
                <button
                  type="button"
                  onClick={() => setHeaderTextColor('auto')}
                  className={`flex flex-col items-center justify-center py-2 px-2 rounded-lg border bg-white transition cursor-pointer text-center ${
                    headerTextColor === 'auto'
                      ? 'border-blue-600 ring-2 ring-blue-100 font-bold'
                      : 'border-slate-200 hover:border-slate-300 text-slate-600'
                  }`}
                >
                  <span className="text-xs">Auto</span>
                  <span className="text-[9px] text-slate-400 mt-0.5">Match contrast</span>
                </button>
                <button
                  type="button"
                  onClick={() => setHeaderTextColor(headerTextColor === 'auto' ? '#ffffff' : headerTextColor)}
                  className={`flex flex-col items-center justify-center py-2 px-2 rounded-lg border bg-white transition cursor-pointer text-center ${
                    headerTextColor !== 'auto'
                      ? 'border-blue-600 ring-2 ring-blue-100 font-bold'
                      : 'border-slate-200 hover:border-slate-300 text-slate-600'
                  }`}
                >
                  <span className="text-xs">Custom</span>
                  <span className="text-[9px] text-slate-400 mt-0.5">Pick a color</span>
                </button>
              </div>
              {headerTextColor !== 'auto' && (
                <div className="flex items-center gap-2 mt-1">
                  <input
                    type="color"
                    value={headerTextColor}
                    onChange={(e) => setHeaderTextColor(e.target.value)}
                    className="h-8 w-10 cursor-pointer rounded border border-slate-300 p-0.5 bg-white"
                  />
                  <input
                    type="text"
                    value={headerTextColor}
                    onChange={(e) => setHeaderTextColor(e.target.value)}
                    maxLength={7}
                    placeholder="#ffffff"
                    className="w-full rounded border border-slate-300 bg-white px-2 py-1.5 text-xs text-slate-900 font-mono"
                  />
                </div>
              )}
            </div>

            {/* Sidebar Text Color */}
            <div className="space-y-2">
              <span className="text-xs font-bold text-slate-700 block uppercase tracking-wider">Sidebar Text Color</span>
              <p className="text-[10px] text-slate-400 leading-snug">Controls nav labels, section titles, and icon tints on the sidebar.</p>
              <div className="grid grid-cols-2 gap-2">
                <button
                  type="button"
                  onClick={() => setSidebarTextColor('auto')}
                  className={`flex flex-col items-center justify-center py-2 px-2 rounded-lg border bg-white transition cursor-pointer text-center ${
                    sidebarTextColor === 'auto'
                      ? 'border-blue-600 ring-2 ring-blue-100 font-bold'
                      : 'border-slate-200 hover:border-slate-300 text-slate-600'
                  }`}
                >
                  <span className="text-xs">Auto</span>
                  <span className="text-[9px] text-slate-400 mt-0.5">Match contrast</span>
                </button>
                <button
                  type="button"
                  onClick={() => setSidebarTextColor(sidebarTextColor === 'auto' ? '#ffffff' : sidebarTextColor)}
                  className={`flex flex-col items-center justify-center py-2 px-2 rounded-lg border bg-white transition cursor-pointer text-center ${
                    sidebarTextColor !== 'auto'
                      ? 'border-blue-600 ring-2 ring-blue-100 font-bold'
                      : 'border-slate-200 hover:border-slate-300 text-slate-600'
                  }`}
                >
                  <span className="text-xs">Custom</span>
                  <span className="text-[9px] text-slate-400 mt-0.5">Pick a color</span>
                </button>
              </div>
              {sidebarTextColor !== 'auto' && (
                <div className="flex items-center gap-2 mt-1">
                  <input
                    type="color"
                    value={sidebarTextColor}
                    onChange={(e) => setSidebarTextColor(e.target.value)}
                    className="h-8 w-10 cursor-pointer rounded border border-slate-300 p-0.5 bg-white"
                  />
                  <input
                    type="text"
                    value={sidebarTextColor}
                    onChange={(e) => setSidebarTextColor(e.target.value)}
                    maxLength={7}
                    placeholder="#ffffff"
                    className="w-full rounded border border-slate-300 bg-white px-2 py-1.5 text-xs text-slate-900 font-mono"
                  />
                </div>
              )}
            </div>
          </div>
        </div>

        {/* CSS string output preview */}
        <div className="text-[10px] text-slate-500 font-mono bg-slate-100/50 p-2.5 rounded-lg border border-slate-200 break-all select-all">
          <strong>Computed Background String:</strong> {headerSidebarBg}
        </div>

        <div className="flex flex-col gap-4 border-t border-slate-200 pt-4">
          <div className="flex flex-col sm:flex-row gap-2 items-end justify-between">
            <label className="text-xs font-bold uppercase tracking-[0.08em] text-slate-700 w-full sm:max-w-xs">
              <span className="mb-1 block">Theme Preset Name</span>
              <input
                name="name"
                type="text"
                placeholder="e.g. Ocean Blue, Sunset..."
                className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 outline-none focus:border-blue-500"
              />
            </label>
            <button
              type="submit"
              formAction={savePortalPresetThemeAction}
              className="rounded-xl bg-emerald-600 hover:bg-emerald-700 px-5 py-2.5 text-xs font-bold text-white transition shadow-sm cursor-pointer whitespace-nowrap"
            >
              Save & Upload as Preset Theme
            </button>
          </div>

          <div className="flex justify-end pt-2 border-t border-slate-100">
            <button
              type="submit"
              className="rounded-xl bg-[#0b3b82] hover:bg-opacity-90 px-6 py-2.5 text-sm font-semibold text-white transition shadow-sm cursor-pointer"
            >
              Apply Theme to My Account
            </button>
          </div>
        </div>
      </form>

      {/* Live Preview Display (WOW design) */}
      <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm space-y-4 lg:h-full lg:overflow-y-auto">
        <h4 className="font-semibold text-slate-900 text-sm">
          Live Portal Branding Preview
        </h4>
        <p className="text-xs text-slate-500 leading-normal">
          This mock-up showcases your live theme changes in real time before saving.
        </p>

        {/* Portal Mock-up container */}
        <div 
          className="border border-slate-200 rounded-xl overflow-hidden shadow-sm h-64 flex flex-col transition"
          style={{ backgroundColor: bodyBg }}
        >
          {/* Header */}
          <div 
            className="h-12 border-b flex items-center justify-between px-4 transition"
            style={{ 
              background: headerSidebarBg, 
              borderColor: textColor === 'white' ? 'rgba(255,255,255,0.1)' : 'rgba(0,0,0,0.08)',
              color: textColor === 'white' ? '#ffffff' : '#0f172a' 
            }}
          >
            <div className="flex items-center gap-1.5">
              <div className="h-5 w-5 rounded bg-blue-600 flex items-center justify-center text-[10px] text-white font-bold">
                से
              </div>
              <span className="text-[11px] font-extrabold tracking-wide">सेतु पोर्टल</span>
            </div>
            <div className="flex items-center gap-2">
              <div className="h-4 w-4 rounded-full" style={{ backgroundColor: textColor === 'white' ? 'rgba(255,255,255,0.15)' : 'rgba(0,0,0,0.05)' }} />
              <div className="h-5 w-12 rounded" style={{ backgroundColor: textColor === 'white' ? 'rgba(255,255,255,0.15)' : 'rgba(0,0,0,0.05)' }} />
            </div>
          </div>

          {/* Sidebar and content */}
          <div className="flex flex-1 overflow-hidden">
            {/* Mock Sidebar */}
            <div 
              className="w-24 border-r flex flex-col p-2 space-y-2 transition"
              style={{ 
                background: headerSidebarBg,
                borderColor: textColor === 'white' ? 'rgba(255,255,255,0.1)' : 'rgba(0,0,0,0.08)',
              }}
            >
              {[1, 2, 3, 4].map((item, idx) => {
                const isActive = idx === 0;
                
                // Construct button style for preview mock-up
                let btnStyle: React.CSSProperties = {};
                let dotColor = '#64748b';
                let barColor = '#475569';

                if (isActive) {
                  if (sidebarBtnStyle === 'glassy') {
                    btnStyle = {
                      background: textColor === 'white' ? `rgba(255, 255, 255, ${sidebarActiveBtnOpacity})` : `rgba(15, 23, 42, ${sidebarActiveBtnOpacity})`,
                      borderRadius: '6px',
                      boxShadow: textColor === 'white'
                        ? 'inset 0 1px 1px rgba(255,255,255,0.2), 0 2px 4px rgba(0,0,0,0.1)'
                        : 'inset 0 1px 1px rgba(255,255,255,0.6), 0 2px 4px rgba(0,0,0,0.05)',
                      backdropFilter: 'blur(4px)'
                    };
                    dotColor = textColor === 'white' ? '#ffffff' : '#0f172a';
                    barColor = textColor === 'white' ? '#ffffff' : '#475569';
                  } else {
                    // Classic style
                    const btnColorHex = btnColorRgbs[sidebarBtnBg] || '26, 115, 232';
                    btnStyle = {
                      background: `rgba(${btnColorHex}, ${sidebarActiveBtnOpacity})`,
                      borderLeft: `3px solid rgb(${btnColorHex})`
                    };
                    dotColor = `rgb(${btnColorHex})`;
                    barColor = `rgb(${btnColorHex})`;
                  }
                } else {
                  // Inactive buttons preview style
                  if (sidebarInactiveBtnBg === 'filled') {
                    btnStyle = {
                      background: textColor === 'white' ? 'rgba(255,255,255,0.06)' : 'rgba(15,23,42,0.04)',
                      borderRadius: '4px'
                    };
                  }
                  dotColor = textColor === 'white' ? 'rgba(255,255,255,0.4)' : '#64748b';
                  barColor = textColor === 'white' ? 'rgba(255,255,255,0.5)' : '#475569';
                }

                return (
                  <div 
                    key={item} 
                    className="h-5 flex items-center gap-1.5 px-1.5 transition"
                    style={btnStyle}
                  >
                    <div 
                      className="h-1.5 w-1.5 rounded-full shrink-0" 
                      style={{ backgroundColor: dotColor }} 
                    />
                    <div 
                      className="h-1 w-10 rounded shrink-0" 
                      style={{ backgroundColor: barColor }} 
                    />
                  </div>
                );
              })}
            </div>

            {/* Mock Body */}
            <div className="flex-1 p-4 space-y-3 overflow-y-auto">
              <div className="flex items-center justify-between">
                <div className="h-3 w-16 bg-slate-300 rounded" />
                <div className="h-4.5 w-12 bg-blue-600 rounded" />
              </div>
              <div className="grid grid-cols-2 gap-2">
                {[1, 2].map((i) => (
                  <div key={i} className="bg-white border border-slate-200 rounded-lg p-2.5 shadow-sm space-y-1.5">
                    <div className="h-2.5 w-10 bg-slate-300 rounded" />
                    <div className="h-1.5 w-full bg-slate-200 rounded" />
                    <div className="h-1.5 w-8 bg-slate-200 rounded" />
                  </div>
                ))}
              </div>
            </div>
          </div>

        </div>
      </div>

    </div>
  );
}
