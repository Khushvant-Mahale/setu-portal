'use client';

import { useState, useRef, useEffect } from 'react';
import Link from 'next/link';
import { ChevronDown, User, Settings, Wallet, FolderLock, BookOpen, IndianRupee, Megaphone, BarChart3, HelpCircle } from 'lucide-react';
import { LogoutButton } from '@/components/auth/logout-button';
import type { AppUser } from '@/lib/auth';
import { ROLE_LABELS } from '@/lib/portal-config';

type UserProfileDropdownProps = {
  user: AppUser;
};

export function UserProfileDropdown({ user }: UserProfileDropdownProps) {
  const [isOpen, setIsOpen] = useState(false);
  const dropdownRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    function handleClickOutside(event: MouseEvent) {
      if (dropdownRef.current && !dropdownRef.current.contains(event.target as Node)) {
        setIsOpen(false);
      }
    }
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  const getRoleDashboardPrefix = () => {
    if (user.role === 'CYBER_AGENT') return '/dashboard/agent';
    if (user.role === 'ADMIN') return '/dashboard/admin';
    if (user.role === 'PROCESSOR') return '/dashboard/processor';
    return '/dashboard/user';
  };

  const prefix = getRoleDashboardPrefix();

  return (
    <div className="relative" ref={dropdownRef}>
      {/* Trigger Button */}
      <button
        onClick={() => setIsOpen(!isOpen)}
        className="group flex items-center gap-3 rounded-xl border border-slate-200 bg-slate-50/90 px-3 py-1.5 text-left text-xs leading-4 text-slate-700 transition hover:bg-slate-100 shadow-sm outline-none focus:ring-2 focus:ring-blue-500/20"
        aria-expanded={isOpen}
      >
        <div className="relative shrink-0">
          <div className="relative h-8 w-8 overflow-hidden rounded-full border border-slate-200 bg-white">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src="/api/users/avatar"
              alt={`${user.name}'s Avatar`}
              className="h-full w-full object-cover"
            />
          </div>
        </div>
        <div className="pr-1">
          <div className="flex items-center gap-1">
            <p className="font-bold text-slate-800 leading-tight group-hover:text-blue-600">{user.name}</p>
            <ChevronDown className={`h-3.5 w-3.5 text-slate-400 transition-transform duration-200 ${isOpen ? 'rotate-180' : ''}`} />
          </div>
          <p className="text-[9px] text-slate-500 font-semibold leading-tight mt-0.5 flex items-center gap-1">
            <span>{ROLE_LABELS[user.role]}</span>
            {user.district && (
              <>
                <span className="text-slate-300">•</span>
                <span>{user.district}</span>
              </>
            )}
          </p>
          <span className="text-[9px] font-bold text-emerald-600 flex items-center gap-1 mt-0.5">
            <span className="inline-block h-1.5 w-1.5 rounded-full bg-emerald-500 animate-pulse" />
            LIVE SESSION
          </span>
        </div>
      </button>

      {/* UMANG Style Dropdown Panel */}
      {isOpen && (
        <div className="absolute right-0 mt-2 w-80 max-h-[85vh] flex flex-col rounded-2xl border border-slate-200 bg-white shadow-xl z-50 overflow-hidden animate-in fade-in slide-in-from-top-2 duration-150">
          {/* User Profile Header Card */}
          <div className="relative shrink-0 bg-slate-50 p-4 border-b border-slate-100 text-center">
            <Link
              href="/dashboard/profile"
              onClick={() => setIsOpen(false)}
              className="absolute top-3 right-3 text-xs font-semibold text-blue-600 hover:underline"
            >
              Edit
            </Link>

            <div className="mx-auto h-16 w-16 overflow-hidden rounded-full border-2 border-white shadow-sm bg-blue-50 mb-2">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src="/api/users/avatar"
                alt={`${user.name}'s Avatar`}
                className="h-full w-full object-cover"
              />
            </div>

            <h4 className="font-bold text-slate-900 text-sm">{user.name}</h4>
            <p className="text-xs text-slate-500 font-medium mt-0.5">{user.email ?? user.phone ?? 'Setu User'}</p>
            <div className="mt-2 inline-flex items-center gap-1.5 rounded-full bg-blue-100/70 px-2.5 py-0.5 text-[10px] font-bold text-blue-700">
              <span>{ROLE_LABELS[user.role]}</span>
              {user.district && <span>• {user.district}</span>}
            </div>
          </div>

          {/* Navigation Links (Scrollable area) */}
          <div className="flex-1 p-2 space-y-1 text-xs font-medium text-slate-700 overflow-y-auto max-h-[260px]">
            <Link
              href="/dashboard/profile"
              onClick={() => setIsOpen(false)}
              className="flex items-center gap-3 rounded-xl px-3 py-2.5 transition hover:bg-slate-100 hover:text-slate-900"
            >
              <User className="h-4 w-4 text-slate-500" />
              <span>My Profile</span>
            </Link>

            {user.role === 'CYBER_AGENT' && (
              <>
                <Link
                  href={`${prefix}/fees`}
                  onClick={() => setIsOpen(false)}
                  className="flex items-center gap-3 rounded-xl px-3 py-2.5 transition hover:bg-slate-100 hover:text-slate-900"
                >
                  <IndianRupee className="h-4 w-4 text-slate-500" />
                  <span>Service Fees</span>
                </Link>

                <Link
                  href={`${prefix}/updates`}
                  onClick={() => setIsOpen(false)}
                  className="flex items-center gap-3 rounded-xl px-3 py-2.5 transition hover:bg-slate-100 hover:text-slate-900"
                >
                  <Megaphone className="h-4 w-4 text-slate-500" />
                  <span>Updates & Notices</span>
                </Link>

                <Link
                  href={`${prefix}/reports`}
                  onClick={() => setIsOpen(false)}
                  className="flex items-center gap-3 rounded-xl px-3 py-2.5 transition hover:bg-slate-100 hover:text-slate-900"
                >
                  <BarChart3 className="h-4 w-4 text-slate-500" />
                  <span>Reports</span>
                </Link>

                <div className="my-1 border-t border-slate-100" />

                <Link
                  href={`${prefix}/wallet`}
                  onClick={() => setIsOpen(false)}
                  className="flex items-center gap-3 rounded-xl px-3 py-2.5 transition hover:bg-slate-100 hover:text-slate-900"
                >
                  <Wallet className="h-4 w-4 text-slate-500" />
                  <span>Wallet & Transactions</span>
                </Link>

                <Link
                  href={`${prefix}/digilocker`}
                  onClick={() => setIsOpen(false)}
                  className="flex items-center gap-3 rounded-xl px-3 py-2.5 transition hover:bg-slate-100 hover:text-slate-900"
                >
                  <FolderLock className="h-4 w-4 text-slate-500" />
                  <span>DigiLocker Documents</span>
                </Link>

                <Link
                  href={`${prefix}/service-directory`}
                  onClick={() => setIsOpen(false)}
                  className="flex items-center gap-3 rounded-xl px-3 py-2.5 transition hover:bg-slate-100 hover:text-slate-900"
                >
                  <BookOpen className="h-4 w-4 text-slate-500" />
                  <span>Service Directory</span>
                </Link>
              </>
            )}

            <div className="my-1 border-t border-slate-100" />

            <Link
              href={`${prefix}/settings`}
              onClick={() => setIsOpen(false)}
              className="flex items-center gap-3 rounded-xl px-3 py-2.5 transition hover:bg-slate-100 hover:text-slate-900"
            >
              <Settings className="h-4 w-4 text-slate-500" />
              <span>Settings</span>
            </Link>

            <Link
              href="/dashboard/suggestions"
              onClick={() => setIsOpen(false)}
              className="flex items-center gap-3 rounded-xl px-3 py-2.5 transition hover:bg-slate-100 hover:text-blue-600"
            >
              <HelpCircle className="h-4 w-4 text-blue-500" />
              <span className="font-semibold text-blue-600">Help & Admin Support / Suggestions</span>
            </Link>
          </div>

          {/* Pinned Logout Footer Button */}
          <div className="shrink-0 p-2 border-t border-slate-200 bg-slate-50 shadow-inner">
            <LogoutButton className="w-full flex items-center justify-center gap-2 rounded-xl border border-rose-200 bg-rose-50 px-4 py-2 text-xs font-semibold text-rose-700 transition hover:bg-rose-100" />
          </div>
        </div>
      )}
    </div>
  );
}
