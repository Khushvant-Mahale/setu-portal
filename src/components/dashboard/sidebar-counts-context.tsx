'use client';

import { createContext, useContext, useState, useEffect, useCallback, type ReactNode } from 'react';
import { usePathname } from 'next/navigation';

export type SidebarCounts = {
  // Agent keys
  drafts?: number;
  corrections?: number;
  expiry?: number;
  followups?: number;
  calendar?: number;
  // Processor keys
  unassigned?: number;
  assigned?: number;
  underReview?: number;
  needCorrection?: number;
  corrected?: number;
  completed?: number;
  rejected?: number;
  // Shared
  unreadNotifications: number;
};

type SidebarCountsContextType = {
  counts: SidebarCounts;
  loading: boolean;
  refresh: () => Promise<void>;
};

const defaultCounts: SidebarCounts = {
  unreadNotifications: 0,
};

const SidebarCountsContext = createContext<SidebarCountsContextType>({
  counts: defaultCounts,
  loading: false,
  refresh: async () => {},
});

export function useSidebarCounts() {
  return useContext(SidebarCountsContext);
}

export function SidebarCountsProvider({ children, role }: { children: ReactNode; role: string }) {
  const [counts, setCounts] = useState<SidebarCounts>(defaultCounts);
  const [loading, setLoading] = useState(false);
  const pathname = usePathname();

  const isSupportedRole = role === 'CYBER_AGENT' || role === 'PROCESSOR';

  const refresh = useCallback(async () => {
    if (!isSupportedRole) return;

    try {
      setLoading(true);
      const res = await fetch('/api/agent/sidebar-counts');
      if (res.ok) {
        const json = await res.json();
        if (json.success && json.data) {
          setCounts(json.data);
        }
      }
    } catch (err) {
      console.error('Failed to fetch sidebar counts:', err);
    } finally {
      setLoading(false);
    }
  }, [isSupportedRole]);

  // Initial load & route change trigger
  useEffect(() => {
    void refresh();
  }, [pathname, refresh]);

  // Periodic polling every 5 seconds for real-time drop-in feel
  useEffect(() => {
    if (!isSupportedRole) return;
    const interval = setInterval(() => {
      void refresh();
    }, 5000);

    return () => clearInterval(interval);
  }, [isSupportedRole, refresh]);

  return (
    <SidebarCountsContext.Provider value={{ counts, loading, refresh }}>
      {children}
    </SidebarCountsContext.Provider>
  );
}
