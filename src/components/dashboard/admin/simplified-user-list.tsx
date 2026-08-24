'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { Role } from '@prisma/client';

interface UserRow {
  id: string;
  name: string;
  phone: string | null;
  email: string;
  role: Role;
  isActive: boolean;
  createdAt: Date | string;
  updatedAt: Date | string;
}

interface SimplifiedUserListProps {
  initialUsers: UserRow[];
  adminName: string;
}

type SortField = 'name' | 'phone' | 'email' | 'role' | 'isActive' | 'createdAt';

export function SimplifiedUserList({ initialUsers, adminName }: SimplifiedUserListProps) {
  const [searchTerm, setSearchTerm] = useState('');
  const [sortBy, setSortBy] = useState<SortField>('createdAt');
  const [sortOrder, setSortOrder] = useState<'asc' | 'desc'>('desc');

  const handleSort = (field: SortField) => {
    if (sortBy === field) {
      setSortOrder(sortOrder === 'asc' ? 'desc' : 'asc');
    } else {
      setSortBy(field);
      setSortOrder('asc');
    }
  };

  const renderSortIcon = (field: SortField) => {
    if (sortBy !== field) {
      return (
        <svg className="h-3 w-3 text-white/50 ml-1.5 inline-block" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={3}>
          <path strokeLinecap="round" strokeLinejoin="round" d="M7 16V4m0 0L3 8m4-4l4 4m6 0v12m0 0l4-4m-4 4l-4-4" />
        </svg>
      );
    }
    if (sortOrder === 'asc') {
      return (
        <svg className="h-3 w-3 text-white ml-1.5 inline-block" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={3}>
          <path strokeLinecap="round" strokeLinejoin="round" d="M5 15l7-7 7 7" />
        </svg>
      );
    }
    return (
      <svg className="h-3 w-3 text-white ml-1.5 inline-block" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={3}>
        <path strokeLinecap="round" strokeLinejoin="round" d="M19 9l-7 7-7-7" />
      </svg>
    );
  };

  // Format date as YYYY-MM-DD HH:mm:ss
  const formatDateTime = (dateVal: Date | string | null) => {
    if (!dateVal) return 'N/A';
    const date = new Date(dateVal);
    const pad = (n: number) => n.toString().padStart(2, '0');
    const yyyy = date.getFullYear();
    const mm = pad(date.getMonth() + 1);
    const dd = pad(date.getDate());
    const hh = pad(date.getHours());
    const min = pad(date.getMinutes());
    const ss = pad(date.getSeconds());
    return `${yyyy}-${mm}-${dd} ${hh}:${min}:${ss}`;
  };

  const filteredUsers = initialUsers.filter((user) => {
    const search = searchTerm.toLowerCase();
    const roleText = user.role.replace(/_/g, ' ').toLowerCase();
    return (
      user.name.toLowerCase().includes(search) ||
      (user.phone || '').includes(search) ||
      user.email.toLowerCase().includes(search) ||
      roleText.includes(search)
    );
  });

  const sortedUsers = [...filteredUsers].sort((a, b) => {
    let valA: string | number = '';
    let valB: string | number = '';

    if (sortBy === 'createdAt') {
      valA = new Date(a.createdAt).getTime();
      valB = new Date(b.createdAt).getTime();
    } else if (sortBy === 'isActive') {
      valA = a.isActive ? 1 : 0;
      valB = b.isActive ? 1 : 0;
    } else if (sortBy === 'phone') {
      valA = a.phone || '';
      valB = b.phone || '';
    } else if (sortBy === 'role') {
      valA = a.role;
      valB = b.role;
    } else if (sortBy === 'email') {
      valA = a.email.toLowerCase();
      valB = b.email.toLowerCase();
    } else {
      valA = (a.name || '').toLowerCase();
      valB = (b.name || '').toLowerCase();
    }

    if (valA < valB) return sortOrder === 'asc' ? -1 : 1;
    if (valA > valB) return sortOrder === 'asc' ? 1 : -1;
    return 0;
  });

  const roleLabel = (role: Role) => {
    return role.replace(/_/g, ' ');
  };

  const roleBadgeClass = (role: Role) => {
    switch (role) {
      case Role.ADMIN:
        return 'bg-violet-50 text-violet-700 border-violet-200';
      case Role.PROCESSOR:
        return 'bg-sky-50 text-sky-700 border-sky-200';
      case Role.CYBER_AGENT:
        return 'bg-amber-50 text-amber-700 border-amber-200';
      default:
        return 'bg-slate-50 text-slate-700 border-slate-200';
    }
  };

  return (
    <div className="min-h-screen bg-slate-50 font-sans antialiased text-slate-800 p-6 flex flex-col select-none">
      <main className="max-w-7xl w-full mx-auto flex-1 flex flex-col gap-6">
        
        {/* Minimal Header card */}
        <div className="bg-white rounded-2xl border border-slate-200/80 p-6 shadow-sm flex flex-col md:flex-row md:items-center md:justify-between gap-4">
          <div>
            <h2 className="text-2xl font-extrabold text-slate-800 tracking-tight flex items-center gap-2">
              <svg className="h-6 w-6 text-blue-600" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2.5}>
                <path strokeLinecap="round" strokeLinejoin="round" d="M12 4.354a4 4 0 110 5.292M15 21H3v-1a6 6 0 0112 0v1zm0 0h6v-1a6 6 0 00-9-5.197M13 7a4 4 0 11-8 0 4 4 0 018 0z" />
              </svg>
              Users Directory
            </h2>
            <p className="text-[10px] font-bold text-slate-400 tracking-wider uppercase mt-1">
              Role: Administrator • User: {adminName}
            </p>
          </div>
          
          <div className="flex items-center gap-3">
            {/* Search Input */}
            <div className="relative w-full sm:w-72">
              <input
                type="text"
                placeholder="Search name, phone, email, role..."
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2 pl-9 text-xs outline-none focus:border-blue-600 focus:bg-white transition shadow-inner font-medium text-slate-700"
              />
              <svg className="absolute left-3 top-2.5 h-4 w-4 text-slate-400" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2.5}>
                <path strokeLinecap="round" strokeLinejoin="round" d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" />
              </svg>
            </div>

            {/* Exit Link */}
            <Link
              href="/dashboard/admin/users"
              className="bg-slate-100 hover:bg-slate-200 text-slate-700 hover:text-slate-900 text-xs font-bold py-2 px-4 rounded-xl border border-slate-200 shadow-sm transition flex items-center gap-1.5"
            >
              <svg className="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2.5}>
                <path strokeLinecap="round" strokeLinejoin="round" d="M10 19l-7-7m0 0l7-7m-7 7h18" />
              </svg>
              Exit
            </Link>
          </div>
        </div>

        {/* Table Container */}
        <div className="overflow-hidden rounded-2xl border border-slate-200/80 shadow-sm bg-white">
          <div className="overflow-x-auto">
            <table className="w-full border-collapse text-sm text-left">
              <thead>
                <tr className="bg-[#1e3a8a] text-white text-xs font-bold uppercase tracking-wider select-none">
                  <th
                    onClick={() => handleSort('name')}
                    className="px-5 py-4 border-r border-[#2e4d9f] font-semibold text-[13px] cursor-pointer hover:bg-[#152e72] transition-colors"
                  >
                    Name {renderSortIcon('name')}
                  </th>
                  <th
                    onClick={() => handleSort('phone')}
                    className="px-5 py-4 border-r border-[#2e4d9f] font-semibold text-[13px] cursor-pointer hover:bg-[#152e72] transition-colors"
                  >
                    Mobile {renderSortIcon('phone')}
                  </th>
                  <th
                    onClick={() => handleSort('email')}
                    className="px-5 py-4 border-r border-[#2e4d9f] font-semibold text-[13px] cursor-pointer hover:bg-[#152e72] transition-colors"
                  >
                    Email {renderSortIcon('email')}
                  </th>
                  <th
                    onClick={() => handleSort('role')}
                    className="px-5 py-4 border-r border-[#2e4d9f] font-semibold text-[13px] cursor-pointer hover:bg-[#152e72] transition-colors"
                  >
                    Role {renderSortIcon('role')}
                  </th>
                  <th
                    onClick={() => handleSort('isActive')}
                    className="px-5 py-4 border-r border-[#2e4d9f] font-semibold text-[13px] cursor-pointer hover:bg-[#152e72] transition-colors w-32"
                  >
                    Status {renderSortIcon('isActive')}
                  </th>
                  <th
                    onClick={() => handleSort('createdAt')}
                    className="px-5 py-4 font-semibold text-[13px] cursor-pointer hover:bg-[#152e72] transition-colors w-52"
                  >
                    Created On {renderSortIcon('createdAt')}
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {sortedUsers.length === 0 ? (
                  <tr>
                    <td colSpan={6} className="px-5 py-12 text-center text-slate-400 font-medium bg-white">
                      No matching operational users found.
                    </td>
                  </tr>
                ) : (
                  sortedUsers.map((u, idx) => (
                    <tr
                      key={u.id}
                      className={`${
                        idx % 2 === 0 ? 'bg-white' : 'bg-slate-50/50'
                      } hover:bg-slate-100/70 transition-colors`}
                    >
                      <td className="px-5 py-4 border-r border-slate-100 font-bold text-slate-800">
                        {u.name}
                      </td>
                      <td className="px-5 py-4 border-r border-slate-100 font-semibold text-slate-700">
                        {u.phone || 'N/A'}
                      </td>
                      <td className="px-5 py-4 border-r border-slate-100 text-slate-600 font-medium text-xs font-mono">
                        {u.email}
                      </td>
                      <td className="px-5 py-4 border-r border-slate-100">
                        <span className={`inline-flex rounded-full border px-2.5 py-0.5 text-xs font-bold uppercase tracking-wider ${roleBadgeClass(u.role)}`}>
                          {roleLabel(u.role)}
                        </span>
                      </td>
                      <td className="px-5 py-4 border-r border-slate-100">
                        <span
                          className={`inline-flex rounded-full border px-2.5 py-0.5 text-xs font-bold uppercase tracking-wider ${
                            u.isActive ? 'border-emerald-200 bg-emerald-50 text-emerald-700' : 'border-rose-200 bg-rose-50 text-rose-700'
                          }`}
                        >
                          {u.isActive ? 'Active' : 'Inactive'}
                        </span>
                      </td>
                      <td className="px-5 py-4 text-xs font-mono text-slate-500 font-medium">
                        {formatDateTime(u.createdAt)}
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>
      </main>
    </div>
  );
}
