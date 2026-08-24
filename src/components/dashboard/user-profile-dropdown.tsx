'use client';

import { useState, useRef, useEffect } from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { ChevronDown, User, Settings, HelpCircle, Globe } from 'lucide-react';
import { LogoutButton } from '@/components/auth/logout-button';
import { LanguageSelector } from '@/components/dashboard/language-selector';
import { useLanguage } from '@/context/language-context';
import type { AppUser } from '@/lib/auth';
import { ROLE_LABELS } from '@/lib/portal-config';

type UserProfileDropdownProps = {
  user: AppUser;
};

export function UserProfileDropdown({ user }: UserProfileDropdownProps) {
  const { t } = useLanguage();
  const [isOpen, setIsOpen] = useState(false);
  const dropdownRef = useRef<HTMLDivElement>(null);
  const pathname = usePathname() ?? '';

  const isProcessorRoute = pathname.startsWith('/dashboard/processor');
  const isAgentRoute = pathname.startsWith('/dashboard/agent');
  const activeDeskRole = isProcessorRoute ? 'PROCESSOR' : isAgentRoute ? 'CYBER_AGENT' : user.role;

  useEffect(() => {
    function handleClickOutside(event: MouseEvent) {
      if (dropdownRef.current && !dropdownRef.current.contains(event.target as Node)) {
        setIsOpen(false);
      }
    }
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  const prefix = isProcessorRoute ? '/dashboard/processor' : isAgentRoute ? '/dashboard/agent' : user.role === 'ADMIN' ? '/dashboard/admin' : '/dashboard/user';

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
            <span>{ROLE_LABELS[activeDeskRole]}</span>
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

      {/* User & Account Management Dropdown Panel */}
      {isOpen && (
        <div className="absolute right-0 mt-2 w-72 flex flex-col rounded-2xl border border-slate-200 bg-white shadow-xl z-50 overflow-hidden animate-in fade-in slide-in-from-top-2 duration-150">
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
              <span>{ROLE_LABELS[activeDeskRole]}</span>
              {user.district && <span>• {user.district}</span>}
            </div>
          </div>

          {/* Account Management Links */}
          <div className="p-2 space-y-1 text-xs font-medium text-slate-700">
            <Link
              href="/dashboard/profile"
              onClick={() => setIsOpen(false)}
              className="flex items-center gap-3 rounded-xl px-3 py-2.5 transition hover:bg-slate-100 hover:text-slate-900"
            >
              <User className="h-4 w-4 text-slate-500" />
              <span>{t('my_profile', 'My Profile')}</span>
            </Link>

            <Link
              href={`${prefix}/settings`}
              onClick={() => setIsOpen(false)}
              className="flex items-center gap-3 rounded-xl px-3 py-2.5 transition hover:bg-slate-100 hover:text-slate-900"
            >
              <Settings className="h-4 w-4 text-slate-500" />
              <span>{t('settings', 'Settings')}</span>
            </Link>

            <div className="flex items-center justify-between rounded-xl px-3 py-2 transition hover:bg-slate-50">
              <div className="flex items-center gap-3">
                <Globe className="h-4 w-4 text-indigo-500" />
                <span className="font-semibold text-slate-700">{t('select_language', 'Language / भाषा')}</span>
              </div>
              <LanguageSelector />
            </div>

            <Link
              href="/dashboard/suggestions"
              onClick={() => setIsOpen(false)}
              className="flex items-center gap-3 rounded-xl px-3 py-2.5 transition hover:bg-slate-100 hover:text-blue-600"
            >
              <HelpCircle className="h-4 w-4 text-blue-500" />
              <span className="font-semibold text-blue-600">{t('help_suggestions', 'Help & Suggestions')}</span>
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
