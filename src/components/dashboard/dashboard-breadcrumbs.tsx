'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';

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
    <nav aria-label="Breadcrumb" className="mb-4 flex flex-wrap items-center gap-2 text-xs font-medium text-blue-100">
      <span className="rounded-sm border border-white/20 bg-white/10 px-2 py-1 text-white">सेतु पोर्टल</span>
      {crumbs.map((crumb, index) => (
        <span key={crumb.href} className="inline-flex items-center gap-2">
          <span className="text-blue-100/80">/</span>
          {index === crumbs.length - 1 ? (
            <span className="text-white">{crumb.label}</span>
          ) : (
            <Link href={crumb.href} className="text-blue-100 transition hover:text-white">
              {crumb.label}
            </Link>
          )}
        </span>
      ))}
    </nav>
  );
}
