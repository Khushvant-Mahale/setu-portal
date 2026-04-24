import type { ReactNode } from 'react';
import { redirect } from 'next/navigation';
import { CyberAgentSidebar } from '@/components/dashboard/agent/cyber-agent-sidebar';
import { getCurrentUser } from '@/lib/auth';
import { ROLE_HOME_PATH } from '@/lib/rbac';

export default async function CyberAgentLayout({ children }: Readonly<{ children: ReactNode }>) {
  const user = await getCurrentUser();

  if (!user) {
    redirect('/login');
  }

  if (user.role !== 'CYBER_AGENT') {
    redirect(ROLE_HOME_PATH[user.role]);
  }

  return (
    <section className="grid gap-4 xl:grid-cols-[18rem_1fr]">
      <CyberAgentSidebar />
      <div className="space-y-5">{children}</div>
    </section>
  );
}
