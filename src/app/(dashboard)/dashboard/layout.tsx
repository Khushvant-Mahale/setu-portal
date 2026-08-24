import type { ReactNode } from 'react';
import { redirect } from 'next/navigation';
import { DashboardShell } from '@/components/dashboard/dashboard-shell';
import { getCurrentUser } from '@/lib/auth';

const ROLE_DASHBOARD_CHROME = {
  USER: {
    title: 'Citizen Dashboard',
    description: 'Citizen Service Application Tracking / नागरिक सेवा अर्ज नोंद व स्थिती',
  },
  CYBER_AGENT: {
    title: 'Cyber Agent Dashboard',
    description: 'Assisted Service Application Management / सेवा केंद्र अर्ज व्यवस्थापन',
  },
  PROCESSOR: {
    title: 'Processor Work Queue',
    description: 'Application Scrutiny, Queue Handling and Disposal / प्रकरण छाननी व निवारण',
  },
  ADMIN: {
    title: 'Admin Service Management',
    description: 'Portal Service Configuration and Internal User Control / सेवा प्रशासन नियंत्रण',
  },
} as const;

export default async function DashboardLayout({ children }: Readonly<{ children: ReactNode }>) {
  const user = await getCurrentUser();

  if (!user) {
    redirect('/login');
  }

  const chrome = ROLE_DASHBOARD_CHROME[user.role];

  return <DashboardShell title={chrome.title} description={chrome.description} user={user}>{children}</DashboardShell>;
}
