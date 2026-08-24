'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { Prisma } from '@prisma/client';

interface CustomerRow {
  id: string;
  name: string;
  mobile: string;
  createdAt: Date | string;
  villageTown: string | null;
  taluka: string | null;
  district: string | null;
  totalApplications: number;
  pendingApplications: number;
  totalCollected: number;
  pendingAmount: number;
  lastApplicationAt: Date | string | null;
  applications: Array<{
    id: string;
    currentStatus: string;
    amountCharged: Prisma.Decimal | null;
    amountPaid: Prisma.Decimal;
    paymentStatus: string;
    createdAt: Date | string;
  }>;
}

interface SimplifiedCustomerListProps {
  initialCustomers: CustomerRow[];
  agentName: string;
  agentPhone: string | null;
}

export function SimplifiedCustomerList({
  initialCustomers,
  agentName,
  agentPhone,
}: SimplifiedCustomerListProps) {
  const [searchTerm, setSearchTerm] = useState('');
  const [selectedCustomer, setSelectedCustomer] = useState<CustomerRow | null>(null);
  const [sortBy, setSortBy] = useState<'mobile' | 'name' | 'address' | 'createdAt'>('createdAt');
  const [sortOrder, setSortOrder] = useState<'asc' | 'desc'>('desc');

  const handleSort = (field: 'mobile' | 'name' | 'address' | 'createdAt') => {
    if (sortBy === field) {
      setSortOrder(sortOrder === 'asc' ? 'desc' : 'asc');
    } else {
      setSortBy(field);
      setSortOrder('asc');
    }
  };

  const renderSortIcon = (field: 'mobile' | 'name' | 'address' | 'createdAt') => {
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

  const filteredCustomers = initialCustomers.filter((customer) => {
    const search = searchTerm.toLowerCase();
    const fullAddress = [customer.villageTown, customer.taluka, customer.district]
      .filter(Boolean)
      .join(', ')
      .toLowerCase();

    return (
      customer.name.toLowerCase().includes(search) ||
      customer.mobile.includes(search) ||
      fullAddress.includes(search)
    );
  });

  // Sort customers
  const sortedCustomers = [...filteredCustomers].sort((a, b) => {
    let valA: string | number = '';
    let valB: string | number = '';

    if (sortBy === 'createdAt') {
      valA = new Date(a.createdAt).getTime();
      valB = new Date(b.createdAt).getTime();
    } else if (sortBy === 'address') {
      valA = [a.villageTown, a.taluka, a.district].filter(Boolean).join(', ').toLowerCase();
      valB = [b.villageTown, b.taluka, b.district].filter(Boolean).join(', ').toLowerCase();
    } else if (sortBy === 'mobile') {
      valA = a.mobile;
      valB = b.mobile;
    } else {
      valA = (a.name || '').toLowerCase();
      valB = (b.name || '').toLowerCase();
    }

    if (valA < valB) return sortOrder === 'asc' ? -1 : 1;
    if (valA > valB) return sortOrder === 'asc' ? 1 : -1;
    return 0;
  });

  // Derived CSC ID from phone if present
  const cscId = agentPhone ? `469${agentPhone.slice(-9)}` : null;

  // Determine back navigation path based on user role context
  const exitHref = agentPhone ? '/dashboard/agent/customers' : '/dashboard/admin';

  return (
    <div className="min-h-screen bg-slate-50 font-sans antialiased text-slate-800 p-6 flex flex-col select-none">
      {/* Centered clean workspace wrapper */}
      <main className="max-w-7xl w-full mx-auto flex-1 flex flex-col gap-6">
        
        {/* Minimal Title & Search Header */}
        <div className="bg-white rounded-2xl border border-slate-200/80 p-6 shadow-sm flex flex-col md:flex-row md:items-center md:justify-between gap-4">
          <div>
            <h2 className="text-2xl font-extrabold text-slate-800 tracking-tight flex items-center gap-2">
              <svg className="h-6 w-6 text-blue-600" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2.5}>
                <path strokeLinecap="round" strokeLinejoin="round" d="M17 20h5v-2a3 3 0 00-5.356-1.857M17 20H7m10 0v-2c0-.656-.126-1.283-.356-1.857M7 20H2v-2a3 3 0 015.356-1.857M7 20v-2c0-.656.126-1.283.356-1.857m0 0a5.002 5.002 0 019.288 0M15 7a3 3 0 11-6 0 3 3 0 016 0zm6 3a2 2 0 11-4 0 2 2 0 014 0zM7 10a2 2 0 11-4 0 2 2 0 014 0z" />
              </svg>
              Leads
            </h2>
            <p className="text-[10px] font-bold text-slate-400 tracking-wider uppercase mt-1">
              {cscId ? `CSCID: ${cscId} • Agent: ${agentName}` : `Role: Administrator • User: ${agentName}`}
            </p>
          </div>
          
          <div className="flex items-center gap-3">
            {/* Search Input */}
            <div className="relative w-full sm:w-72">
              <input
                type="text"
                placeholder="Search by name, phone, address..."
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2 pl-9 text-xs outline-none focus:border-blue-600 focus:bg-white transition shadow-inner font-medium text-slate-700"
              />
              <svg className="absolute left-3 top-2.5 h-4 w-4 text-slate-400" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2.5}>
                <path strokeLinecap="round" strokeLinejoin="round" d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" />
              </svg>
            </div>

            {/* Back Button */}
            <Link
              href={exitHref}
              className="bg-slate-100 hover:bg-slate-200 text-slate-700 hover:text-slate-900 text-xs font-bold py-2 px-4 rounded-xl border border-slate-200 shadow-sm transition flex items-center gap-1.5"
              title="Return to Dashboard"
            >
              <svg className="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2.5}>
                <path strokeLinecap="round" strokeLinejoin="round" d="M10 19l-7-7m0 0l7-7m-7 7h18" />
              </svg>
              Exit
            </Link>
          </div>
        </div>

        {/* Table Container */}
        <div className="overflow-x-auto rounded-2xl border border-slate-200/80 shadow-sm bg-white">
          <table className="w-full border-collapse text-sm text-left">
            <thead>
              <tr className="bg-[#C25E33] text-white text-xs font-bold uppercase tracking-wider select-none">
                <th
                  onClick={() => handleSort('mobile')}
                  className="px-5 py-4 border-r border-[#d97c55] font-semibold text-[13px] cursor-pointer hover:bg-[#b05228] transition-colors"
                >
                  Contact NO {renderSortIcon('mobile')}
                </th>
                <th
                  onClick={() => handleSort('name')}
                  className="px-5 py-4 border-r border-[#d97c55] font-semibold text-[13px] cursor-pointer hover:bg-[#b05228] transition-colors"
                >
                  Name {renderSortIcon('name')}
                </th>
                <th
                  onClick={() => handleSort('address')}
                  className="px-5 py-4 border-r border-[#d97c55] font-semibold text-[13px] cursor-pointer hover:bg-[#b05228] transition-colors"
                >
                  Address {renderSortIcon('address')}
                </th>
                <th
                  onClick={() => handleSort('createdAt')}
                  className="px-5 py-4 border-r border-[#d97c55] font-semibold text-[13px] cursor-pointer hover:bg-[#b05228] transition-colors"
                >
                  Date {renderSortIcon('createdAt')}
                </th>
                <th className="px-5 py-4 font-semibold text-[13px] text-center w-36">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {sortedCustomers.length === 0 ? (
                <tr>
                  <td colSpan={5} className="px-5 py-12 text-center text-slate-400 font-medium bg-white">
                    No matching leads found.
                  </td>
                </tr>
              ) : (
                sortedCustomers.map((customer, idx) => {
                  const fullAddress = [customer.villageTown, customer.taluka, customer.district]
                    .filter(Boolean)
                    .join(', ') || 'Not recorded';

                  return (
                    <tr
                      key={customer.id}
                      className={`${
                        idx % 2 === 0 ? 'bg-white' : 'bg-slate-50/50'
                      } hover:bg-slate-100/70 transition-colors`}
                    >
                      <td className="px-5 py-4 border-r border-slate-100 font-semibold text-slate-700">
                        {customer.mobile}
                      </td>
                      <td className="px-5 py-4 border-r border-slate-100 uppercase font-medium text-slate-700">
                        {customer.name}
                      </td>
                      <td className="px-5 py-4 border-r border-slate-100 text-slate-500 font-medium">
                        {fullAddress}
                      </td>
                      <td className="px-5 py-4 border-r border-slate-100 text-xs font-mono text-slate-500 font-medium">
                        {formatDateTime(customer.createdAt)}
                      </td>
                      <td className="px-5 py-4 text-center">
                        <button
                          onClick={() => setSelectedCustomer(customer)}
                          className="bg-[#1c3d70] hover:bg-[#0f2b5c] text-white text-xs font-bold py-2 px-4 rounded-xl shadow-sm transition tracking-wide uppercase"
                        >
                          Check Status
                        </button>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </main>

      {/* 4. Customer Status Modal */}
      {selectedCustomer && (
        <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl max-w-2xl w-full shadow-2xl overflow-hidden border border-slate-200 animate-in fade-in zoom-in-95 duration-200">
            {/* Modal Header */}
            <div className="bg-[#1c3d70] text-white px-6 py-4 flex items-center justify-between">
              <div>
                <span className="text-[10px] uppercase font-bold tracking-widest text-blue-200">Lead Status Inquiry</span>
                <h3 className="text-lg font-bold uppercase">{selectedCustomer.name}</h3>
              </div>
              <button
                onClick={() => setSelectedCustomer(null)}
                className="text-white/80 hover:text-white bg-white/10 hover:bg-white/20 p-1.5 rounded-full transition"
              >
                <svg className="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                  <path strokeLinecap="round" strokeLinejoin="round" d="M6 18L18 6M6 6l12 12" />
                </svg>
              </button>
            </div>

            {/* Modal Body */}
            <div className="p-6 space-y-5 max-h-[75vh] overflow-y-auto">
              {/* Profile Overview */}
              <div className="grid grid-cols-2 gap-4 bg-slate-50 p-4 rounded-xl border border-slate-100">
                <div>
                  <p className="text-[10px] uppercase font-bold text-slate-500 tracking-wider">Contact Number</p>
                  <p className="text-sm font-semibold text-slate-800">{selectedCustomer.mobile}</p>
                </div>
                <div>
                  <p className="text-[10px] uppercase font-bold text-slate-500 tracking-wider">Registration Date</p>
                  <p className="text-sm font-semibold text-slate-800">{formatDateTime(selectedCustomer.createdAt)}</p>
                </div>
                <div className="col-span-2">
                  <p className="text-[10px] uppercase font-bold text-slate-500 tracking-wider">Address (City/Village)</p>
                  <p className="text-sm font-semibold text-slate-800">
                    {[selectedCustomer.villageTown, selectedCustomer.taluka, selectedCustomer.district]
                      .filter(Boolean)
                      .join(', ') || 'Not recorded'}
                  </p>
                </div>
              </div>

              {/* Application Statuses */}
              <div>
                <h4 className="text-xs font-bold uppercase tracking-wider text-slate-500 mb-3">Submitted Applications</h4>
                {selectedCustomer.applications.length === 0 ? (
                  <p className="text-xs font-medium text-slate-500 bg-slate-50 p-4 rounded-xl border border-dashed border-slate-200 text-center">
                    No applications submitted yet for this customer.
                  </p>
                ) : (
                  <div className="space-y-2">
                    {selectedCustomer.applications.map((app) => (
                      <div
                        key={app.id}
                        className="flex items-center justify-between p-3 rounded-xl border border-slate-100 bg-white shadow-sm hover:border-slate-200 transition"
                      >
                        <div>
                          <p className="text-xs font-bold text-slate-700">App ID: {app.id}</p>
                          <p className="text-[10px] text-slate-400 font-medium">Applied on: {new Date(app.createdAt).toLocaleDateString('en-IN')}</p>
                        </div>
                        <div className="flex items-center gap-3">
                          <span
                            className={`px-2.5 py-0.5 rounded-full text-[11px] font-bold tracking-wide uppercase ${
                              app.currentStatus === 'COMPLETED'
                                ? 'bg-emerald-100 text-emerald-800 border border-emerald-200'
                                : app.currentStatus === 'NEED_CORRECTION'
                                ? 'bg-amber-100 text-amber-800 border border-amber-200'
                                : app.currentStatus === 'REJECTED'
                                ? 'bg-rose-100 text-rose-800 border border-rose-200'
                                : 'bg-blue-100 text-blue-800 border border-blue-200'
                            }`}
                          >
                            {app.currentStatus}
                          </span>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>

              {/* Payments Ledger Summary */}
              <div className="grid grid-cols-2 gap-4 border-t border-slate-100 pt-4">
                <div className="bg-emerald-50/50 p-3 rounded-xl border border-emerald-100">
                  <p className="text-[10px] uppercase font-bold text-emerald-700 tracking-wider">Amount Collected</p>
                  <p className="text-base font-extrabold text-emerald-800 mt-0.5">
                    ₹{selectedCustomer.totalCollected.toFixed(2)}
                  </p>
                </div>
                <div
                  className={`p-3 rounded-xl border ${
                    selectedCustomer.pendingAmount > 0
                      ? 'bg-rose-50/50 border-rose-100 text-rose-800'
                      : 'bg-emerald-50/50 border-emerald-100 text-emerald-800'
                  }`}
                >
                  <p className="text-[10px] uppercase font-bold tracking-wider">Balance Due</p>
                  <p className="text-base font-extrabold mt-0.5">
                    ₹{selectedCustomer.pendingAmount.toFixed(2)}
                  </p>
                </div>
              </div>
            </div>

            {/* Modal Footer */}
            <div className="bg-slate-50 px-6 py-4 border-t border-slate-200 flex justify-end gap-2">
              <button
                onClick={() => setSelectedCustomer(null)}
                className="px-4 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-100 rounded-lg transition"
              >
                Close
              </button>
              <Link
                href={`/dashboard/agent/customers/${selectedCustomer.id}`}
                target="_blank"
                className="bg-[#1c3d70] hover:bg-[#0f2b5c] text-white text-xs font-bold py-2 px-4 rounded-lg shadow-sm transition"
              >
                Manage Profile & Ledgers
              </Link>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
