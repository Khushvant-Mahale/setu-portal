'use client';

import { useState, useEffect, useCallback } from 'react';
import {
  Users,
  Search,
  MapPin,
  Filter,
  RefreshCw,
  Building2,
  CheckCircle2,
  Sparkles,
  ShieldCheck,
} from 'lucide-react';
import { OperatorCard, type OperatorItem } from '@/components/dashboard/network/operator-card';
import { OperatorInviteModal } from '@/components/dashboard/network/operator-invite-modal';

export default function NetworkOfOperatorsPage() {
  const [operators, setOperators] = useState<OperatorItem[]>([]);
  const [districtCounts, setDistrictCounts] = useState<Record<string, number>>({});
  const [districtTalukas, setDistrictTalukas] = useState<Record<string, string[]>>({});
  const [currentUserId, setCurrentUserId] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [selectedDistrict, setSelectedDistrict] = useState<string>('ALL');
  const [selectedTaluka, setSelectedTaluka] = useState<string>('ALL');
  const [selectedRole, setSelectedRole] = useState<string>('ALL');
  const [searchQuery, setSearchQuery] = useState<string>('');
  const [targetOperatorForInvite, setTargetOperatorForInvite] = useState<OperatorItem | null>(null);

  const fetchOperators = useCallback(async () => {
    setIsLoading(true);
    try {
      const params = new URLSearchParams();
      if (selectedDistrict !== 'ALL') params.set('district', selectedDistrict);
      if (selectedTaluka !== 'ALL') params.set('taluka', selectedTaluka);
      if (selectedRole !== 'ALL') params.set('role', selectedRole);
      if (searchQuery.trim()) params.set('search', searchQuery.trim());

      const res = await fetch(`/api/network/operators?${params.toString()}`);
      if (res.ok) {
        const data = await res.json();
        setOperators(data.operators || []);
        setDistrictCounts(data.districtCounts || {});
        setDistrictTalukas(data.districtTalukas || {});
        if (data.currentUserId) setCurrentUserId(data.currentUserId);
      }
    } catch (err) {
      console.error('Failed to fetch operators network:', err);
    } finally {
      setIsLoading(false);
    }
  }, [selectedDistrict, selectedTaluka, selectedRole, searchQuery]);

  useEffect(() => {
    fetchOperators();
  }, [fetchOperators]);

  const uniqueDistricts = Object.keys(districtCounts).sort();

  return (
    <div className="space-y-6">
      {/* Header Banner */}
      <header className="rounded-2xl border border-blue-200/80 bg-gradient-to-r from-blue-50/90 via-indigo-50/50 to-white p-6 shadow-sm border-t-4 border-t-blue-600">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <p className="text-xs font-bold uppercase tracking-[0.16em] text-blue-800 flex items-center gap-1.5">
              <Sparkles className="h-3.5 w-3.5" />
              <span>Inter-Operator Directory & Collaboration Hub</span>
            </p>
            <h3 className="mt-1 text-2xl font-extrabold text-slate-950">
              Network of Operators / चालक नेटवर्क 🌐
            </h3>
            <p className="mt-1.5 text-sm text-slate-700 font-medium max-w-3xl leading-relaxed">
              Connect with verified Setu Operators and District Verification Specialists across Maharashtra. Collaborate, transfer applications, and process cases faster.
            </p>
          </div>

          <button
            onClick={fetchOperators}
            disabled={isLoading}
            className="flex items-center gap-1.5 rounded-xl border border-blue-200 bg-white px-3.5 py-2 text-xs font-bold text-blue-700 hover:bg-blue-50 shadow-xs transition"
          >
            <RefreshCw className={`h-3.5 w-3.5 ${isLoading ? 'animate-spin' : ''}`} />
            <span>Refresh Directory</span>
          </button>
        </div>

        {/* Metrics Row */}
        <div className="mt-6 grid grid-cols-1 sm:grid-cols-3 gap-3">
          <div className="flex items-center gap-3 rounded-xl border border-blue-100 bg-white/80 p-3 shadow-2xs">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-blue-600 text-white font-bold">
              <Users className="h-5 w-5" />
            </div>
            <div>
              <span className="text-xs font-semibold text-slate-500 block">Total Operators</span>
              <span className="text-lg font-black text-slate-900">{operators.length}</span>
            </div>
          </div>

          <div className="flex items-center gap-3 rounded-xl border border-indigo-100 bg-white/80 p-3 shadow-2xs">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-indigo-600 text-white font-bold">
              <Building2 className="h-5 w-5" />
            </div>
            <div>
              <span className="text-xs font-semibold text-slate-500 block">Districts Connected</span>
              <span className="text-lg font-black text-slate-900">{uniqueDistricts.length}</span>
            </div>
          </div>

          <div className="flex items-center gap-3 rounded-xl border border-emerald-100 bg-white/80 p-3 shadow-2xs">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-emerald-600 text-white font-bold">
              <ShieldCheck className="h-5 w-5" />
            </div>
            <div>
              <span className="text-xs font-semibold text-slate-500 block">Live Network Status</span>
              <span className="text-xs font-bold text-emerald-700 flex items-center gap-1">
                <span className="h-2 w-2 rounded-full bg-emerald-500 animate-pulse" />
                Active Peer Sessions
              </span>
            </div>
          </div>
        </div>
      </header>

      {/* Filter & Search Bar */}
      <section className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm space-y-3">
        <div className="flex flex-col md:flex-row gap-3 items-stretch md:items-center justify-between">
          {/* Search Box */}
          <div className="relative flex-1">
            <Search className="absolute left-3.5 top-2.5 h-4 w-4 text-slate-400" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search by operator name, MahaOnline ID, CSC ID, or district..."
              className="w-full rounded-xl border border-slate-300 bg-white pl-10 pr-4 py-2 text-sm text-slate-900 outline-none placeholder:text-slate-400 focus:border-blue-600 font-medium"
            />
          </div>

          {/* Taluka Sub-Filter */}
          <div className="flex items-center gap-2">
            <select
              value={selectedTaluka}
              onChange={(e) => setSelectedTaluka(e.target.value)}
              className="rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm font-semibold text-slate-700 outline-none focus:border-blue-600 cursor-pointer"
            >
              <option value="ALL">All Talukas / Tehsil Offices</option>
              {((selectedDistrict !== 'ALL' ? districtTalukas[selectedDistrict] : Object.values(districtTalukas).flat()) || [])
                .filter((v, i, a) => a.indexOf(v) === i)
                .map((taluka) => (
                  <option key={taluka} value={taluka}>
                    {taluka}
                  </option>
                ))}
            </select>
          </div>

          {/* Role Filter */}
          <div className="flex items-center gap-2">
            <Filter className="h-4 w-4 text-slate-400 shrink-0" />
            <select
              value={selectedRole}
              onChange={(e) => setSelectedRole(e.target.value)}
              className="rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm font-semibold text-slate-700 outline-none focus:border-blue-600 cursor-pointer"
            >
              <option value="ALL">All Operator Roles</option>
              <option value="CYBER_AGENT">Setu Operators (Kendra)</option>
              <option value="PROCESSOR">District Processors</option>
            </select>
          </div>
        </div>

        {/* District Pills Bar */}
        <div className="flex items-center gap-1.5 overflow-x-auto pt-2 pb-1 custom-scrollbar">
          <button
            onClick={() => {
              setSelectedDistrict('ALL');
              setSelectedTaluka('ALL');
            }}
            className={`shrink-0 rounded-full px-3.5 py-1 text-xs font-bold transition ${
              selectedDistrict === 'ALL'
                ? 'bg-blue-600 text-white shadow-xs'
                : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
            }`}
          >
            All Districts ({operators.length})
          </button>

          {uniqueDistricts.map((districtName) => {
            const count = districtCounts[districtName] || 0;
            const isSelected = selectedDistrict.toLowerCase() === districtName.toLowerCase();

            return (
              <button
                key={districtName}
                onClick={() => {
                  setSelectedDistrict(districtName);
                  setSelectedTaluka('ALL');
                }}
                className={`shrink-0 rounded-full px-3.5 py-1 text-xs font-bold transition flex items-center gap-1 ${
                  isSelected
                    ? 'bg-blue-600 text-white shadow-xs'
                    : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
                }`}
              >
                <MapPin className="h-3 w-3" />
                <span>{districtName}</span>
                <span className={`ml-1 rounded-full px-1.5 py-0.2 text-[10px] ${isSelected ? 'bg-blue-800 text-white' : 'bg-slate-200 text-slate-700'}`}>
                  {count}
                </span>
              </button>
            );
          })}
        </div>
      </section>

      {/* Operator Cards Grid */}
      <section>
        {isLoading ? (
          <div className="py-16 text-center text-slate-400 text-sm animate-pulse">
            Loading operator network directory...
          </div>
        ) : operators.length === 0 ? (
          <div className="rounded-2xl border border-slate-200 bg-white p-12 text-center text-slate-500 shadow-sm">
            <Users className="mx-auto h-12 w-12 text-slate-300 mb-3" />
            <h4 className="text-base font-bold text-slate-800">No operators found</h4>
            <p className="text-xs text-slate-500 mt-1">Try resetting search filters or selecting another district.</p>
            <button
              onClick={() => {
                setSelectedDistrict('ALL');
                setSelectedRole('ALL');
                setSearchQuery('');
              }}
              className="mt-4 inline-flex items-center gap-1.5 rounded-xl bg-blue-600 px-4 py-2 text-xs font-bold text-white hover:bg-blue-700"
            >
              Reset Filters
            </button>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
            {operators.map((operator) => (
              <OperatorCard
                key={operator.id}
                operator={operator}
                isCurrentUser={operator.id === currentUserId}
                onInvite={(op) => setTargetOperatorForInvite(op)}
              />
            ))}
          </div>
        )}
      </section>

      {/* Direct Collaboration / Invite Modal */}
      <OperatorInviteModal
        operator={targetOperatorForInvite}
        onClose={() => setTargetOperatorForInvite(null)}
      />
    </div>
  );
}
