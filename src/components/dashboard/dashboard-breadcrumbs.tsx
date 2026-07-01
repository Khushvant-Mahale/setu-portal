'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { ShieldCheck } from 'lucide-react';

const SEGMENT_LABELS: Record<string, string> = {
  dashboard: 'Dashboard',
  agent: 'Cyber Agent Dashboard',
  user: 'Citizen Dashboard',
  processor: 'Processor Work Queue',
  admin: 'Admin Service Management',
  applications: 'Applications',
  new: 'New Application',
  reports: 'Reports',
  assigned: 'Assigned Queue',
  unassigned: 'Unassigned Pool',
  users: 'Internal Users',
  customers: 'Customers',
  wallet: 'Wallet',
  settings: 'Settings',
  banners: 'Banners',
  suggestions: 'Suggestions & Reports',
};

function getSegmentLabel(segment: string, index: number, segments: string[]) {
  if (SEGMENT_LABELS[segment]) {
    return SEGMENT_LABELS[segment];
  }

  const previousSegment = segments[index - 1];
  if (previousSegment === 'applications' || previousSegment === 'assigned') {
    return 'Application Details';
  }

  return segment.replace(/-/g, ' ').replace(/\b\w/g, (char) => char.toUpperCase());
}

export function DashboardBreadcrumbs() {
  const pathname = usePathname() ?? '/dashboard';
  const segments = pathname.split('/').filter(Boolean);

  const crumbs = segments.map((segment, index) => {
    const href = `/${segments.slice(0, index + 1).join('/')}`;
    return {
      href,
      label: getSegmentLabel(segment, index, segments),
    };
  });

  return (
    <nav aria-label="Breadcrumb" className="flex flex-wrap items-center gap-2 text-xs font-medium" style={{ color: 'var(--portal-text-color-muted, #475569)' }}>
      <span className="inline-flex items-center gap-1.5 rounded-lg bg-gradient-to-r from-blue-600 via-indigo-600 to-amber-500 px-2.5 py-1 text-xs font-bold text-white shadow-sm">
        <ShieldCheck className="h-4 w-4 text-amber-300 animate-pulse" />
        <span>सेतु पोर्टल</span>
      </span>
      {crumbs.map((crumb, index) => (
        <span key={crumb.href} className="inline-flex items-center gap-2">
          <span style={{ color: 'var(--portal-text-color-faint, #94a3b8)' }}>/</span>
          {index === crumbs.length - 1 ? (
            <span className="font-bold" style={{ color: 'var(--portal-text-color, #0f172a)' }}>{crumb.label}</span>
          ) : (
            <Link href={crumb.href} className="font-semibold transition hover:opacity-80" style={{ color: 'var(--portal-text-color-muted, #475569)' }}>
              {crumb.label}
            </Link>
          )}
        </span>
      ))}
    </nav>
  );
}
