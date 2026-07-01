'use client';

import { useState, useEffect, useTransition, useCallback } from 'react';
import { useRouter } from 'next/navigation';
import {
  Bell,
  CheckCheck,
  ClipboardList,
  CalendarDays,
  FileClock,
  NotebookTabs,
  Check,
  ChevronLeft,
  ChevronRight,
  Sparkles,
  Inbox,
} from 'lucide-react';
import Link from 'next/link';
import { useSidebarCounts } from '@/components/dashboard/sidebar-counts-context';

export type NotificationItem = {
  id: string;
  title: string;
  message: string;
  href: string | null;
  isRead: boolean;
  createdAt: string;
  type: string;
};

export type PaginationMeta = {
  total: number;
  limit: number;
  hasMore: boolean;
  nextCursor: string | null;
};

type TabKey = 'all' | 'unread' | 'applications' | 'expiry' | 'followups' | 'system';

export function NotificationCenter() {
  const router = useRouter();
  const [isPending, startTransition] = useTransition();
  const { counts, refresh: refreshSidebarCounts } = useSidebarCounts();

  const [activeTab, setActiveTab] = useState<TabKey>('all');
  const [notifications, setNotifications] = useState<NotificationItem[]>([]);
  const [pagination, setPagination] = useState<PaginationMeta | null>(null);
  const [cursorStack, setCursorStack] = useState<(string | null)[]>([]);
  const [currentCursor, setCurrentCursor] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState(true);

  // Tab configurations
  const tabs = [
    { key: 'all' as TabKey, label: 'All Alerts', icon: Inbox },
    { key: 'unread' as TabKey, label: 'Unread', icon: Bell },
    { key: 'applications' as TabKey, label: 'Applications', icon: ClipboardList },
    { key: 'expiry' as TabKey, label: 'Expiry Alerts', icon: FileClock },
    { key: 'followups' as TabKey, label: 'Follow-ups', icon: CalendarDays },
    { key: 'system' as TabKey, label: 'System', icon: Sparkles },
  ];

  const fetchNotifications = useCallback(async (tab: TabKey, cursor: string | null) => {
    try {
      setIsLoading(true);
      const res = await fetch(`/api/notifications?tab=${tab}&limit=8${cursor ? `&cursor=${cursor}` : ''}`);
      if (res.ok) {
        const json = await res.json();
        setNotifications(json.notifications || []);
        setPagination(json.pagination || null);
      }
    } catch (err) {
      console.error('Failed to fetch notifications:', err);
    } finally {
      setIsLoading(false);
    }
  }, []);

  // Fetch notifications on tab, cursor, or counts.unreadNotifications changes (enables real-time drop-in)
  useEffect(() => {
    void fetchNotifications(activeTab, currentCursor);
  }, [activeTab, currentCursor, counts.unreadNotifications, fetchNotifications]);

  const handleTabChange = (key: TabKey) => {
    setActiveTab(key);
    setCursorStack([]);
    setCurrentCursor(null);
  };

  const handleNextPage = () => {
    if (pagination?.hasMore && pagination.nextCursor) {
      setCursorStack((stack) => [...stack, currentCursor]);
      setCurrentCursor(pagination.nextCursor);
    }
  };

  const handlePreviousPage = () => {
    if (cursorStack.length === 0) {
      return;
    }

    const previousCursor = cursorStack[cursorStack.length - 1] ?? null;
    setCursorStack((stack) => stack.slice(0, -1));
    setCurrentCursor(previousCursor);
  };

  // Mark single item read
  const handleMarkRead = async (id: string, e?: React.MouseEvent) => {
    if (e) e.stopPropagation();

    // Check if it's a virtual reminder notification
    if (id.startsWith('reminder-')) {
      // Expiry reminder: Dismiss it by updating its status
      const recordId = id.replace('reminder-', '');
      try {
        const res = await fetch(`/api/certificate-followups/${recordId}`, {
          method: 'PATCH',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ reminderStatus: 'DISMISSED' }),
        });
        if (res.ok) {
          setNotifications((current) => current.filter((item) => item.id !== id));
          void refreshSidebarCounts();
        }
      } catch (err) {
        console.error('Failed to dismiss certificate reminder:', err);
      }
      return;
    }

    if (id.startsWith('agent-reminder-')) {
      // Follow-up reminder: Mark as completed
      const reminderId = id.replace('agent-reminder-', '');
      try {
        const res = await fetch(`/api/agent/reminders/${reminderId}`, {
          method: 'PATCH',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ status: 'COMPLETED' }),
        });
        if (res.ok) {
          setNotifications((current) => current.filter((item) => item.id !== id));
          void refreshSidebarCounts();
        }
      } catch (err) {
        console.error('Failed to complete agent reminder:', err);
      }
      return;
    }

    if (id.startsWith('correction-') || id.startsWith('draft-')) {
      // These are application virtual notifications. Click and redirect resolves them
      setNotifications((current) => current.filter((item) => item.id !== id));
      return;
    }

    // Normal DB notification
    try {
      const res = await fetch(`/api/notifications/${id}/read`, {
        method: 'POST',
      });
      if (res.ok) {
        setNotifications((current) =>
          current.map((item) => (item.id === id ? { ...item, isRead: true } : item))
        );
        void refreshSidebarCounts();
      }
    } catch (err) {
      console.error('Failed to mark notification read:', err);
    }
  };

  // Mark all read
  const handleMarkAllRead = async () => {
    startTransition(async () => {
      try {
        // Resolve all virtual ones in view first
        const virtualCertReminders = notifications.filter((n) => n.id.startsWith('reminder-'));
        const virtualAgentReminders = notifications.filter((n) => n.id.startsWith('agent-reminder-'));

        // Dismiss cert reminders in parallel
        await Promise.all([
          ...virtualCertReminders.map((n) =>
            fetch(`/api/certificate-followups/${n.id.replace('reminder-', '')}`, {
              method: 'PATCH',
              headers: { 'Content-Type': 'application/json' },
              body: JSON.stringify({ reminderStatus: 'DISMISSED' }),
            }).catch(() => null)
          ),
          ...virtualAgentReminders.map((n) =>
            fetch(`/api/agent/reminders/${n.id.replace('agent-reminder-', '')}`, {
              method: 'PATCH',
              headers: { 'Content-Type': 'application/json' },
              body: JSON.stringify({ status: 'COMPLETED' }),
            }).catch(() => null)
          ),
          // Call mark all read on DB
          fetch('/api/notifications/read-all', { method: 'POST' }).catch(() => null),
        ]);

        void fetchNotifications(activeTab, currentCursor);
        void refreshSidebarCounts();
        router.refresh();
      } catch (err) {
        console.error('Failed to mark all read:', err);
      }
    });
  };

  const getNotificationIcon = (type: string) => {
    switch (type) {
      case 'application_status':
        return <ClipboardList className="h-5 w-5 text-blue-600" />;
      case 'application_correction':
        return <NotebookTabs className="h-5 w-5 text-amber-600" />;
      case 'application_draft':
        return <FileClock className="h-5 w-5 text-slate-500" />;
      case 'certificate_reminder':
        return <FileClock className="h-5 w-5 text-orange-600" />;
      case 'agent_reminder':
        return <CalendarDays className="h-5 w-5 text-emerald-600" />;
      default:
        return <Sparkles className="h-5 w-5 text-purple-600" />;
    }
  };

  const getCardBorder = (type: string, isRead: boolean) => {
    const base = 'border bg-white hover:bg-slate-50 ';
    if (isRead) return base + 'border-slate-200 opacity-75';

    switch (type) {
      case 'application_correction':
        return base + 'border-amber-200 border-l-4 border-l-amber-500';
      case 'certificate_reminder':
        return base + 'border-orange-200 border-l-4 border-l-orange-500';
      case 'agent_reminder':
        return base + 'border-emerald-200 border-l-4 border-l-emerald-500';
      case 'application_status':
        return base + 'border-blue-200 border-l-4 border-l-blue-500';
      default:
        return base + 'border-purple-200 border-l-4 border-l-purple-500';
    }
  };

  const formatTime = (isoString: string) => {
    return new Intl.DateTimeFormat('en-IN', {
      dateStyle: 'medium',
      timeStyle: 'short',
    }).format(new Date(isoString));
  };

  return (
    <div className="grid gap-6 lg:grid-cols-[240px_1fr] items-start">
      {/* Sidebar Tabs */}
      <aside className="rounded-2xl border border-slate-200 bg-white p-3 shadow-sm space-y-1">
        <span className="text-[10px] font-bold uppercase tracking-[0.12em] text-slate-400 px-3 py-2 block">
          Filters
        </span>
        {tabs.map((tab) => {
          const Icon = tab.icon;
          const isActive = activeTab === tab.key;
          return (
            <button
              key={tab.key}
              onClick={() => handleTabChange(tab.key)}
              className={`w-full flex items-center gap-3 rounded-xl px-3 py-2.5 text-xs font-semibold transition cursor-pointer ${
                isActive
                  ? 'bg-blue-50 text-blue-700 font-bold'
                  : 'text-slate-600 hover:bg-slate-50 hover:text-slate-900'
              }`}
            >
              <Icon className={`h-4 w-4 ${isActive ? 'text-blue-700' : 'text-slate-500'}`} />
              <span>{tab.label}</span>
            </button>
          );
        })}
      </aside>

      {/* Main Alert List */}
      <section className="space-y-4">
        {/* Bulk Header */}
        <div className="flex items-center justify-between gap-4 bg-white border border-slate-200 rounded-2xl px-5 py-3.5 shadow-sm">
          <div className="text-xs font-bold text-slate-500 uppercase tracking-wider">
            {pagination ? `${pagination.total} alert(s) found` : 'Loading...'}
          </div>
          <button
            type="button"
            onClick={handleMarkAllRead}
            disabled={isPending || notifications.length === 0}
            className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white hover:bg-slate-50 hover:border-slate-300 px-3.5 py-2 text-xs font-bold text-slate-700 transition cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed shadow-xs"
          >
            <CheckCheck className="h-4 w-4 text-emerald-600" />
            <span>Clear / Mark All Done</span>
          </button>
        </div>

        {/* Alerts Content */}
        {isLoading ? (
          <div className="rounded-2xl border border-slate-200 bg-white p-12 text-center text-sm font-semibold text-slate-500 shadow-sm">
            Loading alerts...
          </div>
        ) : notifications.length === 0 ? (
          <div className="rounded-2xl border border-slate-200 bg-white p-16 text-center shadow-sm flex flex-col items-center justify-center space-y-4">
            <div className="h-12 w-12 rounded-2xl bg-slate-100 flex items-center justify-center text-slate-400">
              <Inbox className="h-6 w-6" />
            </div>
            <div>
              <h4 className="text-sm font-bold text-slate-900">No alerts found</h4>
              <p className="text-xs text-slate-500 mt-1">There are no notifications matching the selected filter.</p>
            </div>
          </div>
        ) : (
          <div className="space-y-3">
            {notifications.map((n) => {
              const isVirtual = n.id.startsWith('reminder-') || n.id.startsWith('agent-reminder-') || n.id.startsWith('correction-') || n.id.startsWith('draft-');
              return (
                <div
                  key={n.id}
                  className={`flex items-start justify-between gap-4 rounded-2xl border p-4 transition shadow-xs ${getCardBorder(
                    n.type,
                    n.isRead
                  )}`}
                >
                  <div className="flex gap-3.5 min-w-0">
                    <div className="mt-0.5 h-9 w-9 shrink-0 rounded-xl bg-white border border-slate-200 flex items-center justify-center shadow-2xs">
                      {getNotificationIcon(n.type)}
                    </div>
                    <div className="min-w-0">
                      <div className="flex items-center gap-2">
                        <span className="text-xs font-bold text-slate-900 leading-tight">
                          {n.title}
                        </span>
                        {!n.isRead && (
                          <span className="h-2 w-2 rounded-full bg-rose-500 ring-2 ring-white shrink-0" />
                        )}
                      </div>
                      <p className="mt-1 text-xs text-slate-600 leading-relaxed font-medium">
                        {n.message}
                      </p>
                      <div className="mt-2.5 flex items-center gap-3">
                        <span className="text-[10px] text-slate-400 font-bold">
                          {formatTime(n.createdAt)}
                        </span>
                        {n.href && (
                          <>
                            <span className="h-1 w-1 rounded-full bg-slate-300" />
                            <Link
                              href={n.href}
                              className="text-[10px] text-blue-600 hover:text-blue-700 font-bold transition flex items-center gap-0.5"
                            >
                              <span>Take Action</span>
                              <ChevronRight className="h-3 w-3" />
                            </Link>
                          </>
                        )}
                      </div>
                    </div>
                  </div>

                  {/* Individual mark read button */}
                  {!n.isRead && (
                    <button
                      type="button"
                      onClick={(e) => void handleMarkRead(n.id, e)}
                      title={isVirtual ? 'Mark Done / Completed' : 'Mark as read'}
                      className="rounded-lg p-1.5 text-slate-400 hover:text-slate-600 hover:bg-slate-100 transition cursor-pointer"
                    >
                      <Check className="h-4 w-4" />
                    </button>
                  )}
                </div>
              );
            })}

            {/* Pagination Controls */}
            {pagination && (pagination.hasMore || cursorStack.length > 0) && (
              <div className="flex items-center justify-between border-t border-slate-200 pt-4 px-1">
                <button
                  onClick={handlePreviousPage}
                  disabled={cursorStack.length === 0}
                  className="inline-flex items-center gap-1 rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs font-bold text-slate-600 hover:bg-slate-50 transition cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed shadow-2xs"
                >
                  <ChevronLeft className="h-4 w-4" />
                  Previous
                </button>
                <span className="text-xs font-bold text-slate-500">Cursor-paginated feed</span>
                <button
                  onClick={handleNextPage}
                  disabled={!pagination.hasMore}
                  className="inline-flex items-center gap-1 rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs font-bold text-slate-600 hover:bg-slate-50 transition cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed shadow-2xs"
                >
                  Next
                  <ChevronRight className="h-4 w-4" />
                </button>
              </div>
            )}
          </div>
        )}
      </section>
    </div>
  );
}
