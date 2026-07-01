import type { ReactNode } from 'react';

export default function AdminSectionLayout({ children }: Readonly<{ children: ReactNode }>) {
  return <div className="min-w-0">{children}</div>;
}
