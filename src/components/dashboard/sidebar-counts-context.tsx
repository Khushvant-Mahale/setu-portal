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
  directTransfers?: number;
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

/**
 * Trigger a global refetch of sidebar counts across the portal
 * Call this function whenever a user completes an action (e.g. submitting a form, claiming an app, deleting a record).
 */
export function triggerSidebarCountsRefresh() {
  if (typeof window !== 'undefined') {
    window.dispatchEvent(new CustomEvent('refresh-sidebar-counts'));
  }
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

  // 1. Refetch on Initial Load & Route Changes
  useEffect(() => {
    void refresh();
  }, [pathname, refresh]);

  // 2. Refetch on Window Focus & Tab Visibility Change
  useEffect(() => {
    if (!isSupportedRole) return;

    function handleVisibilityChange() {
      if (document.visibilityState === 'visible') {
        void refresh();
      }
    }

    function handleFocus() {
      void refresh();
    }

    document.addEventListener('visibilitychange', handleVisibilityChange);
    window.addEventListener('focus', handleFocus);

    return () => {
      document.removeEventListener('visibilitychange', handleVisibilityChange);
      window.removeEventListener('focus', handleFocus);
    };
  }, [isSupportedRole, refresh]);

  // 3. Refetch on User Actions via Custom Event
  useEffect(() => {
    if (!isSupportedRole) return;

    function handleCustomRefresh() {
      void refresh();
    }

    window.addEventListener('refresh-sidebar-counts', handleCustomRefresh);
    return () => window.removeEventListener('refresh-sidebar-counts', handleCustomRefresh);
  }, [isSupportedRole, refresh]);

  return (
    <SidebarCountsContext.Provider value={{ counts, loading, refresh }}>
      {children}
    </SidebarCountsContext.Provider>
  );
}
