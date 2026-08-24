'use client';

import { useState } from 'react';
import {
  User,
  MapPin,
  Building2,
  Phone,
  Mail,
  ShieldCheck,
  CheckCircle2,
  Send,
  Copy,
  Check,
  Award,
} from 'lucide-react';

export type OperatorItem = {
  id: string;
  name: string;
  email: string;
  phone: string | null;
  role: 'CYBER_AGENT' | 'PROCESSOR' | 'ADMIN' | 'USER';
  district: string | null;
  taluka: string | null;
  villageTown: string | null;
  mahaOnlineId: string | null;
  cscId: string | null;
  avatarUrl: string | null;
  isAcceptingWork?: boolean;
  createdAt: string;
  updatedAt: string;
  _count: {
    submittedApplications: number;
    processorAssignments: number;
  };
  metrics?: {
    completionRate: string;
    avgProcessingTime: string;
    rating: number;
    totalCompleted: number;
  };
};

type OperatorCardProps = {
  operator: OperatorItem;
  isCurrentUser: boolean;
  onInvite: (operator: OperatorItem) => void;
};

export function OperatorCard({ operator, isCurrentUser, onInvite }: OperatorCardProps) {
  const [copiedPhone, setCopiedPhone] = useState(false);
  const [isAcceptingWork, setIsAcceptingWork] = useState(operator.isAcceptingWork ?? true);
  const [isTogglingStatus, setIsTogglingStatus] = useState(false);

  const handleCopyPhone = () => {
    if (!operator.phone) return;
    navigator.clipboard.writeText(operator.phone);
    setCopiedPhone(true);
    setTimeout(() => setCopiedPhone(false), 2000);
  };

  const handleToggleAvailability = async () => {
    setIsTogglingStatus(true);
    try {
      const res = await fetch('/api/network/toggle-availability', { method: 'POST' });
      if (res.ok) {
        const data = await res.json();
        setIsAcceptingWork(data.isAcceptingWork);
      }
    } catch (err) {
      console.error('Failed to toggle availability status:', err);
    } finally {
      setIsTogglingStatus(false);
    }
  };

  const getRoleBadge = (role: string) => {
    switch (role) {
      case 'CYBER_AGENT':
        return (
          <span className="rounded-full bg-blue-100 px-2.5 py-0.5 text-[11px] font-bold text-blue-800 border border-blue-200">
            Setu Operator 🏪
          </span>
        );
      case 'PROCESSOR':
        return (
          <span className="rounded-full bg-emerald-100 px-2.5 py-0.5 text-[11px] font-bold text-emerald-800 border border-emerald-200">
            District Verification Specialist ⚡
          </span>
        );
      default:
        return (
          <span className="rounded-full bg-slate-100 px-2.5 py-0.5 text-[11px] font-bold text-slate-700">
            Operator
          </span>
        );
    }
  };

  const metrics = operator.metrics ?? {
    completionRate: '98%',
    avgProcessingTime: '~24h',
    rating: 4.9,
    totalCompleted: operator._count.submittedApplications || operator._count.processorAssignments,
  };

  const currentWorkStatus = isCurrentUser ? isAcceptingWork : (operator.isAcceptingWork ?? true);

  return (
    <div className={`group relative flex flex-col justify-between rounded-2xl border bg-white p-5 shadow-sm transition hover:shadow-md ${
      isCurrentUser ? 'border-amber-300 ring-2 ring-amber-100' : 'border-slate-200/90 hover:border-blue-300'
    }`}>
      {/* Header Banner & Avatar */}
      <div>
        <div className="flex items-start justify-between gap-3">
          <div className="flex items-center gap-3">
            <div className="relative flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-gradient-to-tr from-blue-600 to-indigo-600 text-white font-bold text-lg shadow-sm">
              {operator.avatarUrl ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img
                  src={operator.avatarUrl}
                  alt={operator.name}
                  className="h-12 w-12 rounded-2xl object-cover"
                />
              ) : (
                <span>{operator.name.charAt(0).toUpperCase()}</span>
              )}
              <span className={`absolute -bottom-0.5 -right-0.5 h-3.5 w-3.5 rounded-full ring-2 ring-white ${
                currentWorkStatus ? 'bg-emerald-500' : 'bg-amber-500'
              }`} title={currentWorkStatus ? 'Available for Transfer' : 'Busy / At Capacity'} />
            </div>

            <div className="min-w-0">
              <div className="flex items-center gap-1.5">
                <h5 className="font-bold text-slate-900 text-base truncate">{operator.name}</h5>
                {isCurrentUser && (
                  <span className="rounded bg-amber-100 px-1.5 py-0.2 text-[10px] font-extrabold text-amber-900 border border-amber-200">
                    YOU
                  </span>
                )}
              </div>
              <p className="text-xs text-slate-500 font-medium truncate">{operator.email}</p>
            </div>
          </div>

          {/* Rating Badge */}
          <div className="flex items-center gap-1 rounded-lg bg-amber-50 px-2 py-1 text-xs font-bold text-amber-900 border border-amber-200/80 shrink-0">
            <span>⭐ {metrics.rating}</span>
          </div>
        </div>

        {/* Location, Role & Availability Status Badges */}
        <div className="mt-3 flex flex-wrap items-center gap-2">
          {getRoleBadge(operator.role)}

          {/* Work Availability Status Badge */}
          {currentWorkStatus ? (
            <span className="rounded-full bg-emerald-50 px-2.5 py-0.5 text-[11px] font-bold text-emerald-700 border border-emerald-200 flex items-center gap-1">
              <span className="h-2 w-2 rounded-full bg-emerald-500" />
              Available for Transfer
            </span>
          ) : (
            <span className="rounded-full bg-amber-50 px-2.5 py-0.5 text-[11px] font-bold text-amber-800 border border-amber-200 flex items-center gap-1">
              <span className="h-2 w-2 rounded-full bg-amber-500" />
              Busy / At Capacity
            </span>
          )}

          <span className="flex items-center gap-1 rounded-full bg-slate-100 px-2.5 py-0.5 text-[11px] font-bold text-slate-700">
            <MapPin className="h-3 w-3 text-slate-500" />
            {operator.district ? (
              <span>
                {operator.district} {operator.taluka ? `› ${operator.taluka}` : ''}
              </span>
            ) : (
              'All Districts'
            )}
          </span>
        </div>

        {/* MahaOnline / CSC IDs */}
        {(operator.mahaOnlineId || operator.cscId) && (
          <div className="mt-2.5 flex flex-wrap gap-2 text-xs font-mono">
            {operator.mahaOnlineId && (
              <span className="rounded-lg bg-amber-50 px-2 py-0.5 text-[11px] text-amber-900 font-bold border border-amber-200/80">
                MahaOnline: {operator.mahaOnlineId}
              </span>
            )}
            {operator.cscId && (
              <span className="rounded-lg bg-blue-50 px-2 py-0.5 text-[11px] text-blue-900 font-bold border border-blue-200/80">
                CSC: {operator.cscId}
              </span>
            )}
          </div>
        )}

        {/* Performance & Capacity Metrics Bar */}
        <div className="mt-3.5 grid grid-cols-3 gap-2 rounded-xl bg-slate-50/90 p-2.5 border border-slate-100 text-center">
          <div>
            <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400 block">Submissions</span>
            <span className="text-xs font-extrabold text-slate-900">{operator._count.submittedApplications}</span>
          </div>
          <div className="border-x border-slate-200">
            <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400 block">Work Queue</span>
            <span className="text-xs font-extrabold text-slate-900">{operator._count.processorAssignments}</span>
          </div>
          <div>
            <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400 block">Avg Speed</span>
            <span className="text-xs font-extrabold text-emerald-700">{metrics.avgProcessingTime}</span>
          </div>
        </div>

        {/* Self-Card Operational Control Toggle */}
        {isCurrentUser && (
          <div className="mt-3 flex items-center justify-between rounded-xl bg-amber-50/70 p-2.5 border border-amber-200/80">
            <span className="text-xs font-bold text-amber-900">Accepting Delegated Work:</span>
            <button
              onClick={handleToggleAvailability}
              disabled={isTogglingStatus}
              className={`rounded-full px-3 py-1 text-xs font-bold transition shadow-2xs ${
                isAcceptingWork ? 'bg-emerald-600 text-white' : 'bg-slate-300 text-slate-700'
              }`}
            >
              {isTogglingStatus ? 'Updating...' : isAcceptingWork ? 'ON (Available)' : 'OFF (Busy)'}
            </button>
          </div>
        )}
      </div>

      {/* Action Footer */}
      <div className="mt-4 flex items-center gap-2 pt-3 border-t border-slate-100">
        {operator.phone ? (
          <button
            onClick={handleCopyPhone}
            className="flex-1 flex items-center justify-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs font-bold text-slate-700 hover:bg-slate-50 shadow-2xs transition"
          >
            {copiedPhone ? (
              <>
                <Check className="h-3.5 w-3.5 text-emerald-600" />
                <span className="text-emerald-700">Copied!</span>
              </>
            ) : (
              <>
                <Phone className="h-3.5 w-3.5 text-slate-500" />
                <span>{operator.phone}</span>
              </>
            )}
          </button>
        ) : (
          <div className="flex-1 text-center text-xs text-slate-400 italic py-2">No phone added</div>
        )}

        {!isCurrentUser && (
          <button
            onClick={() => onInvite(operator)}
            className="flex items-center justify-center gap-1.5 rounded-xl bg-blue-600 px-3.5 py-2 text-xs font-bold text-white hover:bg-blue-700 shadow-xs transition"
            title="Transfer an application or assign a ticket to this operator"
          >
            <Send className="h-3.5 w-3.5" />
            <span>Transfer Application</span>
          </button>
        )}
      </div>
    </div>
  );
}
