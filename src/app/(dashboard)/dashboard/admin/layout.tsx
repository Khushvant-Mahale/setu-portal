import type { ReactNode } from 'react';
import { AdminSidebar } from '@/components/dashboard/admin/admin-sidebar';

export default function AdminSectionLayout({ children }: Readonly<{ children: ReactNode }>) {
  return (
    <div className="grid gap-5 xl:grid-cols-[18rem_minmax(0,1fr)]">
      <AdminSidebar />
      <div className="min-w-0">{children}</div>
    </div>
  );
}
