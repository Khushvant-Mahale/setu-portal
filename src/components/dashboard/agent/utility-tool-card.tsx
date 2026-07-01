'use client';

import Link from 'next/link';
import type { CSSProperties } from 'react';
import {
  FileImage, FileText, Layers, CreditCard, Sparkles,
  QrCode, ScrollText, Wrench, Send, FileSearch, HelpCircle
} from 'lucide-react';
import type { LucideIcon } from 'lucide-react';

// ──────────────────────────────────────────────
// Icon registry – string key passed from Server,
// component resolved inside Client Component.
// This avoids passing a function across the boundary.
// ──────────────────────────────────────────────
const ICON_MAP: Record<string, LucideIcon> = {
  FileImage,
  FileText,
  Layers,
  CreditCard,
  Sparkles,
  QrCode,
  ScrollText,
  Wrench,
  Send,
  FileSearch,
};

type UtilityToolCardProps = {
  title: string;
  description: string;
  href?: string;
  /** Pass the Lucide icon name as a string, e.g. "FileImage" */
  iconName: string;
  status?: 'ready' | 'coming-soon';
  ctaLabel?: string;
};

type CardTheme = {
  cardGradient: string;
  iconColor: string;
  btnText: string;
  shadow: string;
};

function getCardTheme(title: string, status: 'ready' | 'coming-soon'): CardTheme {
  if (status !== 'ready') {
    return { cardGradient: '#f8fafc', iconColor: '#94a3b8', btnText: '#94a3b8', shadow: 'none' };
  }
  const n = title.toLowerCase();
  if (n.includes('convert') || n.includes('↔'))
    return { cardGradient: 'linear-gradient(135deg,#059669,#0d9488,#047857)', iconColor: '#059669', btnText: '#065f46', shadow: '0 4px 24px rgba(5,150,105,.22)' };
  if (n.includes('merger') || n.includes('merge'))
    return { cardGradient: 'linear-gradient(135deg,#2563eb,#4f46e5,#1d4ed8)', iconColor: '#2563eb', btnText: '#1e3a8a', shadow: '0 4px 24px rgba(37,99,235,.22)' };
  if (n.includes('compress') || n.includes('optimizer'))
    return { cardGradient: 'linear-gradient(135deg,#7c3aed,#a855f7,#6d28d9)', iconColor: '#7c3aed', btnText: '#4c1d95', shadow: '0 4px 24px rgba(124,58,237,.22)' };
  if (n.includes('resize') || n.includes('image'))
    return { cardGradient: 'linear-gradient(135deg,#f59e0b,#f97316,#d97706)', iconColor: '#f59e0b', btnText: '#78350f', shadow: '0 4px 24px rgba(245,158,11,.22)' };
  if (n.includes('passport') || n.includes('photo'))
    return { cardGradient: 'linear-gradient(135deg,#e11d48,#db2777,#be123c)', iconColor: '#e11d48', btnText: '#881337', shadow: '0 4px 24px rgba(225,29,72,.22)' };
  if (n.includes('aadhaar') || n.includes('pvc') || n.includes('print'))
    return { cardGradient: 'linear-gradient(135deg,#0891b2,#0284c7,#0e7490)', iconColor: '#0891b2', btnText: '#0c4a6e', shadow: '0 4px 24px rgba(8,145,178,.22)' };
  if (n.includes('resume') || n.includes('maker') || n.includes('builder'))
    return { cardGradient: 'linear-gradient(135deg,#6366f1,#4f46e5,#3730a3)', iconColor: '#6366f1', btnText: '#312e81', shadow: '0 4px 24px rgba(99,102,241,.22)' };
  return { cardGradient: 'linear-gradient(135deg,#334155,#1e293b)', iconColor: '#334155', btnText: '#0f172a', shadow: '0 4px 24px rgba(15,23,42,.22)' };
}

export function UtilityToolCard({ title, description, href, iconName, status = 'ready', ctaLabel }: UtilityToolCardProps) {
  const { cardGradient, iconColor, btnText, shadow } = getCardTheme(title, status);
  const isReady = status === 'ready';
  const Icon = ICON_MAP[iconName] ?? HelpCircle;

  const cardStyle: CSSProperties = {
    borderRadius: 20,
    padding: '20px',
    transition: 'all 0.25s ease',
    background: cardGradient,
    boxShadow: isReady ? shadow : 'none',
    border: isReady ? 'none' : '1px solid #e2e8f0',
    display: 'flex',
    flexDirection: 'column',
    height: '100%',
  };

  const badgeStyle: CSSProperties = isReady
    ? { background: 'rgba(255,255,255,0.18)', border: '1px solid rgba(255,255,255,0.4)', color: '#fff', borderRadius: 999, padding: '2px 10px', fontSize: 10, fontWeight: 700, letterSpacing: '.1em', textTransform: 'uppercase' }
    : { background: '#fef3c7', border: '1px solid #fcd34d', color: '#92400e', borderRadius: 999, padding: '2px 10px', fontSize: 10, fontWeight: 700, letterSpacing: '.1em', textTransform: 'uppercase' };

  const content = (
    <article
      style={cardStyle}
      className={isReady ? 'hover:scale-[1.02] hover:-translate-y-0.5 hover:shadow-2xl' : ''}
    >
      {/* Top row: icon + badge */}
      <div style={{ display: 'flex', alignItems: 'flex-start', justifyContent: 'space-between', gap: 12 }}>
        <div style={{ width: 48, height: 48, borderRadius: 14, display: 'flex', alignItems: 'center', justifyContent: 'center', background: 'rgba(255,255,255,0.92)', boxShadow: '0 2px 6px rgba(0,0,0,.12)', flexShrink: 0 }}>
          <Icon style={{ width: 22, height: 22, color: isReady ? iconColor : '#94a3b8' }} aria-hidden="true" />
        </div>
        <span style={badgeStyle as CSSProperties}>
          {isReady ? 'Active' : 'Soon'}
        </span>
      </div>

      {/* Title */}
      <h4 style={{ marginTop: 16, fontSize: 15, fontWeight: 700, lineHeight: 1.3, color: isReady ? '#ffffff' : '#1e293b' }}>
        {title}
      </h4>

      {/* Description */}
      <p style={{ marginTop: 6, fontSize: 12, fontWeight: 500, lineHeight: 1.6, color: isReady ? 'rgba(255,255,255,0.82)' : '#64748b', flex: 1 }}>
        {description}
      </p>

      {/* CTA */}
      {isReady ? (
        <div style={{ marginTop: 20, display: 'inline-flex', borderRadius: 12, padding: '8px 18px', fontSize: 12, fontWeight: 700, background: 'rgba(255,255,255,0.92)', color: btnText, boxShadow: '0 2px 6px rgba(0,0,0,.1)', width: 'fit-content' }}>
          {ctaLabel ?? 'Open Tool'}
        </div>
      ) : (
        <p style={{ marginTop: 20, fontSize: 12, fontWeight: 600, color: '#94a3b8' }}>Upcoming tool release</p>
      )}
    </article>
  );

  if (isReady && href) {
    return <Link href={href} style={{ display: 'block', height: '100%' }}>{content}</Link>;
  }
  return content;
}
