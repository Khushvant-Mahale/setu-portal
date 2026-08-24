# DESIGN_SYSTEM.md - Setu Portal Design System & Visual Guidelines

## 1. Visual Philosophy & Aesthetics

Setu Portal uses a modern, clean, government-grade civic interface. It prioritizes clarity, high readability, responsive data grids, fast form completion, and subtle visual hierarchy.

- **Theme**: Light-mode primary with crisp dark-mode dashboard options (`SystemTheme`).
- **Style**: Modern glassmorphism accents, clean borders (`border-slate-200`), rounded cards (`rounded-xl`), and vibrant state badges.
- **Typography**: Clean sans-serif hierarchy (Inter / System UI) with font weights ranging from Medium (labels) to SemiBold/Bold (section headings and metrics).

---

## 2. Color Palette & Utility Tokens

### Primary Brand Palette
- **Primary Indigo / Blue**: `bg-indigo-600`, `hover:bg-indigo-700`, `text-indigo-600` (Main CTA buttons, active navigation links, brand headers).
- **Secondary Slate**: `bg-slate-900`, `text-slate-700`, `border-slate-200` (Dashboard shells, body text, structural borders).
- **Surface Backgrounds**: `bg-slate-50`, `bg-white` (Page backgrounds, card container surfaces).

### Workflow Status Badges

| Application Status | Background Token | Text Token | Icon Tone |
|---|---|---|---|
| `DRAFT` | `bg-gray-100` | `text-gray-700` | Neutral Gray |
| `SUBMITTED` | `bg-blue-50` | `text-blue-700` | Info Blue |
| `UNDER_REVIEW` | `bg-amber-50` | `text-amber-700` | Warning Amber |
| `ACTION_REQUIRED` | `bg-orange-50` | `text-orange-700` | Alert Orange |
| `APPROVED` | `bg-emerald-50` | `text-emerald-700` | Success Emerald |
| `REJECTED` | `bg-rose-50` | `text-rose-700` | Danger Rose |

---

## 3. UI Component Patterns

### Buttons & CTAs
- **Primary Action**: `bg-indigo-600 hover:bg-indigo-700 text-white font-medium px-4 py-2 rounded-lg shadow-sm transition-all duration-150 active:scale-[0.98]`
- **Secondary Action**: `bg-white hover:bg-slate-50 text-slate-700 border border-slate-300 font-medium px-4 py-2 rounded-lg transition-all`
- **Danger Action**: `bg-rose-600 hover:bg-rose-700 text-white font-medium px-4 py-2 rounded-lg`

### Cards & Container Panels
- `bg-white rounded-xl border border-slate-200/80 shadow-sm p-6`
- Hover elevation for interactive cards: `hover:shadow-md hover:border-slate-300 transition-all duration-200`

### Form Controls
- **Inputs & Selects**: `w-full px-3.5 py-2.5 bg-white border border-slate-300 rounded-lg text-slate-900 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-600 transition-colors`
- **Labels**: `block text-sm font-medium text-slate-700 mb-1.5`

---

## 4. Google Translate Integration
- Powered by `src/components/google-translate.tsx`.
- Supports Marathi (`mr`), Hindi (`hi`), and English (`en`) for public citizen accessibility.
