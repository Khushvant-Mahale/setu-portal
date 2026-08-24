'use client';

import { useState } from 'react';
import {
  Bell,
  ClipboardCheck,
  ClipboardList,
  FilePlus2,
  Files,
  FileSignature,
  FolderLock,
  IndianRupee,
  LayoutDashboard,
  ListTodo,
  NotebookTabs,
  PanelLeftClose,
  PanelLeftOpen,
  Settings,
  Store,
  User,
  UserCheck,
  Users,
  WalletCards,
  Wrench,
  ChevronDown,
  HelpCircle,
} from 'lucide-react';
import Link from 'next/link';
import { usePathname, useSearchParams } from 'next/navigation';
import { useSidebar } from '@/components/dashboard/sidebar-context';
import { useSidebarCounts } from '@/components/dashboard/sidebar-counts-context';

export function UnifiedSidebar() {
  const pathname = usePathname() ?? '';
  const searchParams = useSearchParams() ?? new URLSearchParams();
  const { collapsed, toggle } = useSidebar();
  const { counts } = useSidebarCounts();

  const [openSections, setOpenSections] = useState<Record<string, boolean>>({
    sender: true,
    receiver: true,
    tools: false,
    office: false,
  });

  const toggleSection = (section: string) => {
    setOpenSections((prev) => ({ ...prev, [section]: !prev[section] }));
  };

  return (
    <aside
      className={`fixed left-0 top-14 bottom-0 z-30 flex flex-col border-r border-slate-200 bg-slate-900 text-slate-300 transition-all duration-300 ${
        collapsed ? 'w-16' : 'w-64'
      }`}
    >
      {/* Sidebar Toggle Header */}
      <div className="flex h-12 items-center justify-between border-b border-slate-800 px-3.5 shrink-0">
        {!collapsed && (
          <div className="flex items-center gap-2">
            <span className="flex h-2 w-2 rounded-full bg-emerald-500 animate-pulse" />
            <span className="text-[11px] font-bold uppercase tracking-wider text-slate-400">Setu Work Desk</span>
          </div>
        )}
        <button
          onClick={toggle}
          className="flex h-8 w-8 items-center justify-center rounded-lg text-slate-400 hover:bg-slate-800 hover:text-white transition-colors"
          title={collapsed ? 'Expand sidebar' : 'Collapse sidebar'}
        >
          {collapsed ? <PanelLeftOpen className="h-4 w-4" /> : <PanelLeftClose className="h-4 w-4" />}
        </button>
      </div>

      {/* Scrollable Navigation List */}
      <nav className="flex-1 overflow-y-auto p-2.5 space-y-4 custom-scrollbar">
        {/* SECTION 1: MAIN NAVIGATION */}
        <div className="space-y-1">
          {!collapsed && <p className="px-2.5 text-[10px] font-extrabold uppercase tracking-widest text-slate-500">Main</p>}

          <Link
            href="/dashboard/agent"
            className={`flex items-center gap-3 rounded-xl px-3 py-2.5 text-xs font-semibold transition-all ${
              pathname === '/dashboard/agent' || pathname === '/dashboard'
                ? 'bg-blue-600 text-white font-bold shadow-md shadow-blue-600/30'
                : 'text-slate-300 hover:bg-slate-800 hover:text-white'
            }`}
            title="Dashboard Overview"
          >
            <LayoutDashboard className="h-4 w-4 shrink-0 text-blue-400" />
            {!collapsed && <span>Dashboard Overview</span>}
          </Link>

          <Link
            href="/dashboard/notifications"
            className={`flex items-center justify-between rounded-xl px-3 py-2.5 text-xs font-semibold transition-all ${
              pathname === '/dashboard/notifications' || pathname.includes('/notifications')
                ? 'bg-blue-600 text-white font-bold shadow-md shadow-blue-600/30'
                : 'text-slate-300 hover:bg-slate-800 hover:text-white'
            }`}
            title="Notifications Hub"
          >
            <div className="flex items-center gap-3">
              <Bell className="h-4 w-4 shrink-0 text-amber-400" />
              {!collapsed && <span>Notifications Hub</span>}
            </div>
            {!collapsed && counts.unreadNotifications > 0 && (
              <span className="rounded-full bg-amber-500 px-2 py-0.5 text-[10px] font-bold text-slate-950">
                {counts.unreadNotifications}
              </span>
            )}
          </Link>
        </div>

        {/* SECTION 2: WORK DIRECTORY (SENDER & RECEIVER) */}
        <div className="space-y-2 border-t border-slate-800/80 pt-3">
          {!collapsed && (
            <p className="px-2.5 text-[10px] font-extrabold uppercase tracking-widest text-blue-400 flex items-center justify-between">
              <span>Work Directory</span>
              <span className="rounded bg-blue-500/20 px-1.5 py-0.5 text-[9px] text-blue-300 font-bold">Dual-Desk</span>
            </p>
          )}

          {/* SENDER DESK GROUP */}
          <div className="rounded-xl border border-slate-800/80 bg-slate-950/40 p-1.5 space-y-1">
            <button
              onClick={() => toggleSection('sender')}
              className="w-full flex items-center justify-between px-2 py-1.5 text-xs font-bold text-slate-200 hover:text-white transition-colors"
            >
              <div className="flex items-center gap-2">
                <Store className="h-4 w-4 text-sky-400" />
                {!collapsed && <span className="font-bold text-sky-300">Sender Desk 🏪</span>}
              </div>
              {!collapsed && (
                <ChevronDown className={`h-3.5 w-3.5 text-slate-400 transition-transform ${openSections.sender ? 'rotate-180' : ''}`} />
              )}
            </button>

            {(openSections.sender || collapsed) && (
              <div className="space-y-0.5 pl-1.5 border-l border-slate-800/60 ml-2 mt-1">
                <Link
                  href="/dashboard/agent/new"
                  className={`flex items-center gap-2.5 rounded-lg px-2.5 py-2 text-xs font-medium transition-all ${
                    pathname === '/dashboard/agent/new' ? 'bg-sky-500/20 text-sky-300 font-bold' : 'text-slate-400 hover:bg-slate-800 hover:text-slate-200'
                  }`}
                  title="New Application"
                >
                  <FilePlus2 className="h-3.5 w-3.5 text-emerald-400 shrink-0" />
                  {!collapsed && <span>New Application</span>}
                </Link>

                <Link
                  href="/dashboard/agent/customers"
                  className={`flex items-center gap-2.5 rounded-lg px-2.5 py-2 text-xs font-medium transition-all ${
                    pathname.startsWith('/dashboard/agent/customers') ? 'bg-sky-500/20 text-sky-300 font-bold' : 'text-slate-400 hover:bg-slate-800 hover:text-slate-200'
                  }`}
                  title="Customers CRM"
                >
                  <Users className="h-3.5 w-3.5 text-sky-400 shrink-0" />
                  {!collapsed && <span>Customers CRM</span>}
                </Link>

                <Link
                  href="/dashboard/agent/applications"
                  className={`flex items-center justify-between rounded-lg px-2.5 py-2 text-xs font-medium transition-all ${
                    pathname === '/dashboard/agent/applications' && !searchParams.get('status')
                      ? 'bg-sky-500/20 text-sky-300 font-bold'
                      : 'text-slate-400 hover:bg-slate-800 hover:text-slate-200'
                  }`}
                  title="All Submissions"
                >
                  <div className="flex items-center gap-2.5">
                    <ClipboardList className="h-3.5 w-3.5 text-indigo-400 shrink-0" />
                    {!collapsed && <span>All Submissions</span>}
                  </div>
                </Link>

                <Link
                  href="/dashboard/agent/applications?status=DRAFT"
                  className={`flex items-center justify-between rounded-lg px-2.5 py-2 text-xs font-medium transition-all ${
                    searchParams.get('status') === 'DRAFT' ? 'bg-sky-500/20 text-sky-300 font-bold' : 'text-slate-400 hover:bg-slate-800 hover:text-slate-200'
                  }`}
                  title="Drafts"
                >
                  <div className="flex items-center gap-2.5">
                    <NotebookTabs className="h-3.5 w-3.5 text-slate-400 shrink-0" />
                    {!collapsed && <span>Drafts</span>}
                  </div>
                  {!collapsed && (counts.drafts ?? 0) > 0 && (
                    <span className="rounded-full bg-rose-500 px-2 py-0.5 text-[10px] font-extrabold text-white shadow-xs">
                      {counts.drafts}
                    </span>
                  )}
                </Link>

                <Link
                  href="/dashboard/agent/applications?status=NEED_CORRECTION"
                  className={`flex items-center justify-between rounded-lg px-2.5 py-2 text-xs font-medium transition-all ${
                    searchParams.get('status') === 'NEED_CORRECTION' ? 'bg-amber-500/20 text-amber-300 font-bold' : 'text-slate-400 hover:bg-slate-800 hover:text-slate-200'
                  }`}
                  title="Needs Correction"
                >
                  <div className="flex items-center gap-2.5">
                    <FileSignature className="h-3.5 w-3.5 text-amber-400 shrink-0" />
                    {!collapsed && <span>Needs Correction</span>}
                  </div>
                  {!collapsed && (counts.corrections ?? 0) > 0 && (
                    <span className="rounded-full bg-rose-500 px-2 py-0.5 text-[10px] font-extrabold text-white shadow-xs">
                      {counts.corrections}
                    </span>
                  )}
                </Link>
              </div>
            )}
          </div>

          {/* RECEIVER DESK GROUP */}
          <div className="rounded-xl border border-slate-800/80 bg-slate-950/40 p-1.5 space-y-1">
            <button
              onClick={() => toggleSection('receiver')}
              className="w-full flex items-center justify-between px-2 py-1.5 text-xs font-bold text-slate-200 hover:text-white transition-colors"
            >
              <div className="flex items-center gap-2">
                <UserCheck className="h-4 w-4 text-amber-400" />
                {!collapsed && <span className="font-bold text-amber-300">Receiver Desk ⚡</span>}
              </div>
              {!collapsed && (
                <ChevronDown className={`h-3.5 w-3.5 text-slate-400 transition-transform ${openSections.receiver ? 'rotate-180' : ''}`} />
              )}
            </button>

            {(openSections.receiver || collapsed) && (
              <div className="space-y-0.5 pl-1.5 border-l border-slate-800/60 ml-2 mt-1">
                <Link
                  href="/dashboard/processor/unassigned"
                  className={`flex items-center justify-between rounded-lg px-2.5 py-2 text-xs font-medium transition-all ${
                    pathname === '/dashboard/processor/unassigned' ? 'bg-amber-500/20 text-amber-300 font-bold' : 'text-slate-400 hover:bg-slate-800 hover:text-slate-200'
                  }`}
                  title="Unassigned Pool"
                >
                  <div className="flex items-center gap-2.5">
                    <ListTodo className="h-3.5 w-3.5 text-amber-400 shrink-0" />
                    {!collapsed && <span>Unassigned Pool</span>}
                  </div>
                  {!collapsed && (counts.unassigned ?? 0) > 0 && (
                    <span className="rounded-full bg-rose-500 px-2 py-0.5 text-[10px] font-extrabold text-white shadow-xs">
                      {counts.unassigned}
                    </span>
                  )}
                </Link>

                <Link
                  href="/dashboard/processor/assigned"
                  className={`flex items-center justify-between rounded-lg px-2.5 py-2 text-xs font-medium transition-all ${
                    pathname === '/dashboard/processor/assigned' && !searchParams.get('status')
                      ? 'bg-amber-500/20 text-amber-300 font-bold'
                      : 'text-slate-400 hover:bg-slate-800 hover:text-slate-200'
                  }`}
                  title="Assigned Queue"
                >
                  <div className="flex items-center gap-2.5">
                    <ClipboardCheck className="h-3.5 w-3.5 text-blue-400 shrink-0" />
                    {!collapsed && <span>Assigned Queue</span>}
                  </div>
                  {!collapsed && (counts.assigned ?? 0) > 0 && (
                    <span className="rounded-full bg-rose-500 px-2 py-0.5 text-[10px] font-extrabold text-white shadow-xs">
                      {counts.assigned}
                    </span>
                  )}
                </Link>

                <Link
                  href="/dashboard/processor/earnings"
                  className={`flex items-center gap-2.5 rounded-lg px-2.5 py-2 text-xs font-medium transition-all ${
                    pathname === '/dashboard/processor/earnings' ? 'bg-amber-500/20 text-amber-300 font-bold' : 'text-slate-400 hover:bg-slate-800 hover:text-slate-200'
                  }`}
                  title="Processor Earnings"
                >
                  <IndianRupee className="h-3.5 w-3.5 text-emerald-400 shrink-0" />
                  {!collapsed && <span>My Processor Earnings</span>}
                </Link>
              </div>
            )}
          </div>
        </div>

        {/* SECTION 3: UTILITY TOOLS */}
        <div className="space-y-1 border-t border-slate-800/80 pt-3">
          <button
            onClick={() => toggleSection('tools')}
            className="w-full flex items-center justify-between px-2.5 text-[10px] font-extrabold uppercase tracking-widest text-slate-400 hover:text-white transition-colors"
          >
            <span>Utility Tools</span>
            {!collapsed && <ChevronDown className={`h-3 w-3 text-slate-400 transition-transform ${openSections.tools ? 'rotate-180' : ''}`} />}
          </button>

          {(openSections.tools || collapsed) && (
            <div className="space-y-0.5 mt-1">
              <Link
                href="/dashboard/agent/tools"
                className={`flex items-center gap-3 rounded-xl px-3 py-2 text-xs font-medium transition-all ${
                  pathname === '/dashboard/agent/tools' ? 'bg-slate-800 text-white font-bold' : 'text-slate-400 hover:bg-slate-800 hover:text-slate-200'
                }`}
                title="All Tools Hub"
              >
                <Wrench className="h-3.5 w-3.5 text-teal-400 shrink-0" />
                {!collapsed && <span>Tools Hub</span>}
              </Link>

              <Link
                href="/dashboard/agent/tools/aadhaar-print"
                className={`flex items-center gap-3 rounded-xl px-3 py-2 text-xs font-medium transition-all ${
                  pathname.includes('aadhaar-print') ? 'bg-slate-800 text-white font-bold' : 'text-slate-400 hover:bg-slate-800 hover:text-slate-200'
                }`}
                title="Aadhaar Print Tool"
              >
                <Files className="h-3.5 w-3.5 text-blue-400 shrink-0" />
                {!collapsed && <span>Aadhaar Print Tool</span>}
              </Link>

              <Link
                href="/dashboard/agent/tools/passport-photo"
                className={`flex items-center gap-3 rounded-xl px-3 py-2 text-xs font-medium transition-all ${
                  pathname.includes('passport-photo') ? 'bg-slate-800 text-white font-bold' : 'text-slate-400 hover:bg-slate-800 hover:text-slate-200'
                }`}
                title="Passport Photo Maker"
              >
                <User className="h-3.5 w-3.5 text-indigo-400 shrink-0" />
                {!collapsed && <span>Passport Photo Maker</span>}
              </Link>
            </div>
          )}
        </div>

        {/* SECTION 4: OFFICE & ACCOUNTS */}
        <div className="space-y-1 border-t border-slate-800/80 pt-3">
          <button
            onClick={() => toggleSection('office')}
            className="w-full flex items-center justify-between px-2.5 text-[10px] font-extrabold uppercase tracking-widest text-slate-400 hover:text-white transition-colors"
          >
            <span>Office & Accounts</span>
            {!collapsed && <ChevronDown className={`h-3 w-3 text-slate-400 transition-transform ${openSections.office ? 'rotate-180' : ''}`} />}
          </button>

          {(openSections.office || collapsed) && (
            <div className="space-y-0.5 mt-1">
              <Link
                href="/dashboard/agent/wallet"
                className={`flex items-center gap-3 rounded-xl px-3 py-2 text-xs font-medium transition-all ${
                  pathname.includes('/wallet') ? 'bg-slate-800 text-white font-bold' : 'text-slate-400 hover:bg-slate-800 hover:text-slate-200'
                }`}
                title="Setu Wallet"
              >
                <WalletCards className="h-3.5 w-3.5 text-emerald-400 shrink-0" />
                {!collapsed && <span>Setu Wallet</span>}
              </Link>

              <Link
                href="/dashboard/agent/payment-ledger"
                className={`flex items-center gap-3 rounded-xl px-3 py-2 text-xs font-medium transition-all ${
                  pathname.includes('/payment-ledger') ? 'bg-slate-800 text-white font-bold' : 'text-slate-400 hover:bg-slate-800 hover:text-slate-200'
                }`}
                title="KhataBook Ledger"
              >
                <NotebookTabs className="h-3.5 w-3.5 text-purple-400 shrink-0" />
                {!collapsed && <span>KhataBook Ledger</span>}
              </Link>

              <Link
                href="/dashboard/agent/formats"
                className={`flex items-center gap-3 rounded-xl px-3 py-2 text-xs font-medium transition-all ${
                  pathname.includes('/formats') ? 'bg-slate-800 text-white font-bold' : 'text-slate-400 hover:bg-slate-800 hover:text-slate-200'
                }`}
                title="Ready Formats"
              >
                <Files className="h-3.5 w-3.5 text-cyan-400 shrink-0" />
                {!collapsed && <span>Ready Formats</span>}
              </Link>

              <Link
                href="/dashboard/agent/digilocker"
                className={`flex items-center gap-3 rounded-xl px-3 py-2 text-xs font-medium transition-all ${
                  pathname.includes('/digilocker') ? 'bg-slate-800 text-white font-bold' : 'text-slate-400 hover:bg-slate-800 hover:text-slate-200'
                }`}
                title="DigiLocker Documents"
              >
                <FolderLock className="h-3.5 w-3.5 text-amber-400 shrink-0" />
                {!collapsed && <span>DigiLocker Docs</span>}
              </Link>
            </div>
          )}
        </div>

        {/* SECTION 5: ACCOUNT & SUPPORT */}
        <div className="space-y-1 border-t border-slate-800/80 pt-3 mb-6">
          {!collapsed && <p className="px-2.5 text-[10px] font-extrabold uppercase tracking-widest text-slate-500">Account</p>}

          <Link
            href="/dashboard/profile"
            className={`flex items-center gap-3 rounded-xl px-3 py-2 text-xs font-medium transition-all ${
              pathname === '/dashboard/profile' ? 'bg-slate-800 text-white font-bold' : 'text-slate-400 hover:bg-slate-800 hover:text-slate-200'
            }`}
            title="My Profile"
          >
            <User className="h-3.5 w-3.5 text-slate-400 shrink-0" />
            {!collapsed && <span>My Profile</span>}
          </Link>

          <Link
            href="/dashboard/agent/settings"
            className={`flex items-center gap-3 rounded-xl px-3 py-2 text-xs font-medium transition-all ${
              pathname.includes('/settings') ? 'bg-slate-800 text-white font-bold' : 'text-slate-400 hover:bg-slate-800 hover:text-slate-200'
            }`}
            title="Settings"
          >
            <Settings className="h-3.5 w-3.5 text-slate-400 shrink-0" />
            {!collapsed && <span>Settings</span>}
          </Link>

          <Link
            href="/dashboard/suggestions"
            className={`flex items-center gap-3 rounded-xl px-3 py-2 text-xs font-medium transition-all ${
              pathname === '/dashboard/suggestions' ? 'bg-slate-800 text-white font-bold' : 'text-slate-400 hover:bg-slate-800 hover:text-slate-200'
            }`}
            title="Help & Support"
          >
            <HelpCircle className="h-3.5 w-3.5 text-blue-400 shrink-0" />
            {!collapsed && <span>Help & Support</span>}
          </Link>
        </div>
      </nav>
    </aside>
  );
}
