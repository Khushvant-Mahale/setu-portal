'use client';

import { useState, useEffect, useCallback } from 'react';
import {
  Bell,
  CheckCheck,
  Store,
  UserCheck,
  RefreshCw,
  Inbox,
  Clock,
  ArrowRight,
} from 'lucide-react';
import Link from 'next/link';
import { triggerSidebarCountsRefresh } from '@/components/dashboard/sidebar-counts-context';

export type NotificationItem = {
  id: string;
  title: string;
  message: string;
  href: string | null;
  isRead: boolean;
  createdAt: string;
  type?: string;
};

export function ColumnizedNotifications() {
  const [senderNotifications, setSenderNotifications] = useState<NotificationItem[]>([]);
  const [receiverNotifications, setReceiverNotifications] = useState<NotificationItem[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [filter, setFilter] = useState<'all' | 'unread'>('all');

  const fetchNotifications = useCallback(async () => {
    setIsLoading(true);
    try {
      const res = await fetch(`/api/notifications?limit=30`);
      if (res.ok) {
        const data = await res.json();
        const rawItems: NotificationItem[] = data.notifications || data || [];
        
        // Deduplicate notifications by application number / unique event key
        const seenAppKeys = new Set<string>();
        const uniqueItems: NotificationItem[] = [];

        rawItems.forEach((item) => {
          const appNoMatch = item.title.match(/SETU-[A-Z0-9-]+/i) || item.message.match(/SETU-[A-Z0-9-]+/i);
          const appNo = appNoMatch ? appNoMatch[0] : null;
          const isCorrection = item.type?.includes('correction') || item.title.toLowerCase().includes('correction');

          if (appNo && isCorrection) {
            const key = `correction-${appNo}`;
            if (seenAppKeys.has(key)) return;
            seenAppKeys.add(key);
          }

          uniqueItems.push(item);
        });

        // Categorize into Sender alerts (applications, corrections, customer updates) vs Receiver alerts (pool, assigned cases)
        const senderList: NotificationItem[] = [];
        const receiverList: NotificationItem[] = [];

        uniqueItems.forEach((item) => {
          const typeUpper = (item.type || '').toUpperCase();
          const titleUpper = (item.title || '').toUpperCase();

          if (
            typeUpper.includes('INVITE_CLAIMED') ||
            titleUpper.includes('INVITE CLAIMED') ||
            titleUpper.includes('CLAIMED YOUR APPLICATION') ||
            item.message?.includes('claimed your application')
          ) {
            senderList.push(item);
          } else if (
            item.message?.includes('added to your assigned queue') ||
            typeUpper.includes('UNASSIGNED_POOL') ||
            titleUpper.includes('UNASSIGNED POOL')
          ) {
            receiverList.push(item);
          } else {
            senderList.push(item);
          }
        });

        setSenderNotifications(senderList);
        setReceiverNotifications(receiverList);
      }
    } catch (err) {
      console.error('Failed to fetch notifications:', err);
    } finally {
      setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    async function autoReadAndFetch() {
      await fetchNotifications();
      try {
        await fetch('/api/notifications/read-all', { method: 'POST' });
        triggerSidebarCountsRefresh();
      } catch (err) {
        console.error('Failed to auto-mark notifications as read:', err);
      }
    }

    autoReadAndFetch();
  }, [fetchNotifications]);

  const markAllAsRead = async () => {
    try {
      await fetch('/api/notifications/read-all', { method: 'POST' });
      triggerSidebarCountsRefresh();
      await fetchNotifications();
    } catch (err) {
      console.error('Failed to mark all as read:', err);
    }
  };

  const filterItems = (list: NotificationItem[]) => {
    if (filter === 'unread') return list.filter((i) => !i.isRead);
    return list;
  };

  const filteredSender = filterItems(senderNotifications);
  const filteredReceiver = filterItems(receiverNotifications);

  return (
    <div className="space-y-6">
      {/* Header & Controls */}
      <div className="flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-slate-200 bg-white p-4 shadow-sm">
        <div className="flex items-center gap-3">
          <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-blue-50 text-blue-600">
            <Bell className="h-5 w-5" />
          </div>
          <div>
            <h3 className="font-bold text-slate-900 text-base">Dual-Desk Notification Center</h3>
            <p className="text-xs text-slate-500 font-medium">Real-time application & queue updates for Sender & Receiver workflows</p>
          </div>
        </div>

        <div className="flex items-center gap-3">
          <div className="inline-flex items-center rounded-xl border border-slate-200 bg-slate-50 p-1 text-xs font-semibold text-slate-600">
            <button
              onClick={() => setFilter('all')}
              className={`rounded-lg px-3 py-1.5 transition ${filter === 'all' ? 'bg-white text-slate-900 shadow-sm font-bold' : 'hover:text-slate-900'}`}
            >
              All Alerts
            </button>
            <button
              onClick={() => setFilter('unread')}
              className={`rounded-lg px-3 py-1.5 transition ${filter === 'unread' ? 'bg-white text-slate-900 shadow-sm font-bold' : 'hover:text-slate-900'}`}
            >
              Unread Only
            </button>
          </div>

          <button
            onClick={fetchNotifications}
            className="flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50 shadow-sm transition"
            title="Refresh Feed"
          >
            <RefreshCw className={`h-3.5 w-3.5 ${isLoading ? 'animate-spin' : ''}`} />
            <span>Refresh</span>
          </button>

          <button
            onClick={markAllAsRead}
            className="flex items-center gap-1.5 rounded-xl border border-blue-200 bg-blue-50 px-3 py-2 text-xs font-bold text-blue-700 hover:bg-blue-100 shadow-sm transition"
          >
            <CheckCheck className="h-3.5 w-3.5" />
            <span>Mark All Read</span>
          </button>
        </div>
      </div>

      {/* 2-Column Notifications Feed Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* COLUMN 1: SENDER ALERTS */}
        <div className="flex flex-col rounded-2xl border border-slate-200 bg-white shadow-sm overflow-hidden">
          <div className="flex items-center justify-between border-b border-slate-100 bg-gradient-to-r from-blue-50/80 to-indigo-50/40 p-4">
            <div className="flex items-center gap-2.5">
              <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-blue-600 text-white shadow-sm">
                <Store className="h-4 w-4" />
              </div>
              <div>
                <h4 className="font-bold text-slate-900 text-sm">Sender Alerts 🏪</h4>
                <p className="text-[11px] text-slate-500 font-medium">Customer Submissions, Corrections & Closed Cases</p>
              </div>
            </div>
            <span className="rounded-full bg-blue-100 px-2.5 py-0.5 text-xs font-bold text-blue-700">
              {filteredSender.length}
            </span>
          </div>

          <div className="flex-1 p-4 space-y-3 min-h-[360px] max-h-[600px] overflow-y-auto custom-scrollbar">
            {isLoading ? (
              <div className="py-12 text-center text-slate-400 text-xs animate-pulse">Loading Sender alerts...</div>
            ) : filteredSender.length === 0 ? (
              <div className="py-16 text-center text-slate-400 text-xs">
                <Inbox className="mx-auto h-8 w-8 text-slate-300 mb-2" />
                No Sender alerts found.
              </div>
            ) : (
              filteredSender.map((item) => (
                <div
                  key={item.id}
                  className={`group relative rounded-xl border p-3.5 transition ${
                    item.isRead ? 'border-slate-100 bg-slate-50/50 text-slate-600' : 'border-blue-200 bg-blue-50/40 shadow-sm text-slate-900'
                  }`}
                >
                  <div className="flex items-start justify-between gap-3">
                    <div className="space-y-1">
                      <p className="font-bold text-xs flex items-center gap-2">
                        <span>{item.title}</span>
                        {!item.isRead && <span className="h-2 w-2 rounded-full bg-blue-600" />}
                      </p>
                      <p className="text-xs text-slate-600 leading-relaxed">{item.message}</p>
                      <span className="text-[10px] font-semibold text-slate-400 flex items-center gap-1 mt-2">
                        <Clock className="h-3 w-3" />
                        {new Date(item.createdAt).toLocaleString()}
                      </span>
                    </div>

                    {item.href && (
                      <Link
                        href={item.href}
                        className="shrink-0 flex items-center gap-1 text-xs font-bold text-blue-600 hover:underline mt-0.5"
                      >
                        <span>View</span>
                        <ArrowRight className="h-3 w-3" />
                      </Link>
                    )}
                  </div>
                </div>
              ))
            )}
          </div>
        </div>

        {/* COLUMN 2: RECEIVER ALERTS */}
        <div className="flex flex-col rounded-2xl border border-slate-200 bg-white shadow-sm overflow-hidden">
          <div className="flex items-center justify-between border-b border-slate-100 bg-gradient-to-r from-amber-50/80 to-orange-50/40 p-4">
            <div className="flex items-center gap-2.5">
              <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-amber-500 text-white shadow-sm">
                <UserCheck className="h-4 w-4" />
              </div>
              <div>
                <h4 className="font-bold text-slate-900 text-sm">Receiver Alerts ⚡</h4>
                <p className="text-[11px] text-slate-500 font-medium">Unassigned Pool Arrivals & Claimed Work Queue</p>
              </div>
            </div>
            <span className="rounded-full bg-amber-100 px-2.5 py-0.5 text-xs font-bold text-amber-700">
              {filteredReceiver.length}
            </span>
          </div>

          <div className="flex-1 p-4 space-y-3 min-h-[360px] max-h-[600px] overflow-y-auto custom-scrollbar">
            {isLoading ? (
              <div className="py-12 text-center text-slate-400 text-xs animate-pulse">Loading Receiver alerts...</div>
            ) : filteredReceiver.length === 0 ? (
              <div className="py-16 text-center text-slate-400 text-xs">
                <Inbox className="mx-auto h-8 w-8 text-slate-300 mb-2" />
                No Receiver alerts found.
              </div>
            ) : (
              filteredReceiver.map((item) => (
                <div
                  key={item.id}
                  className={`group relative rounded-xl border p-3.5 transition ${
                    item.isRead ? 'border-slate-100 bg-slate-50/50 text-slate-600' : 'border-amber-200 bg-amber-50/40 shadow-sm text-slate-900'
                  }`}
                >
                  <div className="flex items-start justify-between gap-3">
                    <div className="space-y-1">
                      <p className="font-bold text-xs flex items-center gap-2">
                        <span>{item.title}</span>
                        {!item.isRead && <span className="h-2 w-2 rounded-full bg-amber-500" />}
                      </p>
                      <p className="text-xs text-slate-600 leading-relaxed">{item.message}</p>
                      <span className="text-[10px] font-semibold text-slate-400 flex items-center gap-1 mt-2">
                        <Clock className="h-3 w-3" />
                        {new Date(item.createdAt).toLocaleString()}
                      </span>
                    </div>

                    {item.href && (
                      <Link
                        href={item.href}
                        className="shrink-0 flex items-center gap-1 text-xs font-bold text-amber-600 hover:underline mt-0.5"
                      >
                        <span>View</span>
                        <ArrowRight className="h-3 w-3" />
                      </Link>
                    )}
                  </div>
                </div>
              ))
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
