import type { ReactNode } from 'react';
import { redirect } from 'next/navigation';

import { getCurrentUser } from '@/lib/auth';
import { ROLE_HOME_PATH } from '@/lib/rbac';

export default async function CyberAgentLayout({ children }: Readonly<{ children: ReactNode }>) {
  const user = await getCurrentUser();

  if (!user) {
    redirect('/login');
  }

  if (user.role !== 'CYBER_AGENT' && user.role !== 'PROCESSOR') {
    redirect(ROLE_HOME_PATH[user.role]);
  }

  return <div className="space-y-5">{children}</div>;
}
