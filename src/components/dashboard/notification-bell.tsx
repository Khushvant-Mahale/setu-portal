'use client';

import { Bell, CheckCheck } from 'lucide-react';
import { useEffect, useRef, useState, useTransition } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useSidebarCounts } from '@/components/dashboard/sidebar-counts-context';

type NotificationItem = {
  id: string;
  title: string;
  message: string;
  href: string | null;
  isRead: boolean;
  createdAt: string;
};

type NotificationBellProps = {
  initialNotifications: NotificationItem[];
  initialUnreadCount: number;
};

function formatNotificationTime(value: string) {
  return new Intl.DateTimeFormat('en-IN', {
    dateStyle: 'medium',
    timeStyle: 'short',
  }).format(new Date(value));
}

export function NotificationBell({ initialNotifications, initialUnreadCount }: NotificationBellProps) {
  const router = useRouter();
  const panelRef = useRef<HTMLDivElement | null>(null);
  const [isOpen, setIsOpen] = useState(false);
  const [isPending, startTransition] = useTransition();
  const [notifications, setNotifications] = useState(initialNotifications);
  const [unreadCount, setUnreadCount] = useState(initialUnreadCount);
  const { counts } = useSidebarCounts();

  const displayCount = counts.unreadNotifications !== undefined ? counts.unreadNotifications : unreadCount;

  useEffect(() => {
    if (!isOpen) {
      return;
    }

    const handleClickOutside = (event: MouseEvent) => {
      if (panelRef.current && !panelRef.current.contains(event.target as Node)) {
        setIsOpen(false);
      }
    };

    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, [isOpen]);

  const refreshNotifications = async () => {
    const response = await fetch('/api/notifications', {
      method: 'GET',
      cache: 'no-store',
    });

    if (!response.ok) {
      return;
    }

    const data = (await response.json()) as {
      notifications: NotificationItem[];
      unreadCount: number;
    };

    setNotifications(data.notifications);
    setUnreadCount(data.unreadCount);
  };

  const handleToggle = () => {
    const nextOpen = !isOpen;
    setIsOpen(nextOpen);

    if (nextOpen) {
      startTransition(() => {
        void refreshNotifications();
      });
    }
  };

  const handleOpenNotification = async (notification: NotificationItem) => {
    if (!notification.isRead) {
      await fetch(`/api/notifications/${notification.id}/read`, {
        method: 'POST',
      });

      setNotifications((current) =>
        current.map((entry) => (entry.id === notification.id ? { ...entry, isRead: true } : entry)),
      );
      setUnreadCount((current) => Math.max(0, current - 1));
    }

    setIsOpen(false);

    if (notification.href) {
      router.push(notification.href);
      router.refresh();
    }
  };

  const handleMarkAllAsRead = async () => {
    const hasUnread = notifications.some((notification) => !notification.isRead);
    if (!hasUnread) {
      return;
    }

    await fetch('/api/notifications/read-all', {
      method: 'POST',
    });

    setNotifications((current) => current.map((notification) => ({ ...notification, isRead: true })));
    setUnreadCount(0);
  };

  return (
    <div ref={panelRef} className="relative">
      <button
        type="button"
        onClick={handleToggle}
        className="relative inline-flex h-10 w-10 items-center justify-center rounded-full border border-white/20 bg-white/10 text-white transition hover:bg-white/15"
        aria-label="Open notifications"
      >
        <Bell className="h-4 w-4" aria-hidden="true" />
        {displayCount > 0 ? (
          <span className="absolute -right-1 -top-1 inline-flex min-w-5 items-center justify-center rounded-full bg-rose-500 px-1.5 py-0.5 text-[10px] font-bold text-white shadow-sm transition-all duration-200">
            {displayCount > 99 ? '99+' : displayCount}
          </span>
        ) : null}
      </button>

      {isOpen ? (
        <div className="absolute right-0 z-[100] mt-3 w-80 sm:w-[22rem] rounded-2xl border border-slate-200 bg-white p-3.5 text-left shadow-2xl ring-1 ring-black/5">
          <div className="flex items-center justify-between gap-3 border-b border-slate-200 pb-2">
            <div>
              <p className="text-sm font-semibold text-slate-900">Notifications</p>
              <p className="text-xs text-slate-500">Recent status and queue updates</p>
            </div>
            <button
              type="button"
              onClick={handleMarkAllAsRead}
              className="inline-flex items-center gap-1 rounded-md border border-slate-300 px-2 py-1 text-xs font-semibold text-slate-700 transition hover:bg-slate-50 disabled:opacity-50"
              disabled={isPending || unreadCount === 0}
            >
              <CheckCheck className="h-3.5 w-3.5" aria-hidden="true" />
              Mark all as read
            </button>
          </div>

          <div className="mt-3 max-h-96 space-y-2 overflow-y-auto pr-1">
            {notifications.length === 0 ? (
              <p className="rounded-lg border border-slate-200 bg-slate-50 px-3 py-3 text-sm text-slate-600">No notifications yet.</p>
            ) : (
              notifications.map((notification) => (
                <button
                  key={notification.id}
                  type="button"
                  onClick={() => void handleOpenNotification(notification)}
                  className={`block w-full rounded-lg border px-3 py-3 text-left transition ${
                    notification.isRead
                      ? 'border-slate-200 bg-white hover:bg-slate-50'
                      : 'border-blue-200 bg-blue-50 hover:bg-blue-100/70'
                  }`}
                >
                  <div className="flex items-start justify-between gap-3">
                    <div className="min-w-0">
                      <p className="text-sm font-semibold text-slate-900">{notification.title}</p>
                      <p className="mt-1 text-sm leading-5 text-slate-700">{notification.message}</p>
                    </div>
                    {!notification.isRead ? <span className="mt-1 h-2.5 w-2.5 shrink-0 rounded-full bg-blue-700" /> : null}
                  </div>
                  <p className="mt-2 text-xs text-slate-500">{formatNotificationTime(notification.createdAt)}</p>
                </button>
              ))
            )}
          </div>

          <div className="mt-3 pt-2 border-t border-slate-100">
            <Link
              href="/dashboard/notifications"
              onClick={() => setIsOpen(false)}
              className="block w-full text-center rounded-xl bg-blue-50 py-2 text-xs font-bold text-blue-700 hover:bg-blue-100 transition"
            >
              Open Notification Center →
            </Link>
          </div>
        </div>
      ) : null}
    </div>
  );
}
