'use client';

import { useState } from 'react';
import Link from 'next/link';
import type { DirectoryCategoryWithCounts, DirectoryServiceWithLink } from '@/lib/service-directory';
import { SlidingBanner } from './sliding-banner';

type ServiceDirectoryViewProps = {
  categories: DirectoryCategoryWithCounts[];
  role: 'agent' | 'user';
};

function getStatusBadge(status: DirectoryServiceWithLink['status'], canStart: boolean) {
  if (canStart) {
    return 'border-emerald-200 bg-emerald-50 text-emerald-800 dark:border-emerald-800/30 dark:bg-emerald-950/30 dark:text-emerald-400';
  }

  if (status === 'EXTERNAL') {
    return 'border-blue-200 bg-blue-50 text-blue-800 dark:border-blue-800/30 dark:bg-blue-950/30 dark:text-blue-400';
  }

  return 'border-slate-200 bg-slate-100 text-slate-600 dark:border-slate-800 dark:bg-slate-900 dark:text-slate-400';
}

function getStatusLabel(status: DirectoryServiceWithLink['status'], canStart: boolean) {
  if (canStart) return 'Available';
  if (status === 'EXTERNAL') return 'External Link';
  return 'Coming Soon';
}

function getStartHref(role: 'agent' | 'user', serviceId: string) {
  return role === 'agent' ? `/dashboard/agent/new?serviceId=${serviceId}` : `/dashboard/user/new?serviceId=${serviceId}`;
}

function getInfoHref(role: 'agent' | 'user', service: DirectoryServiceWithLink) {
  if (service.externalUrl?.startsWith('/dashboard/agent') && role === 'agent') {
    return service.externalUrl;
  }

  if (service.externalUrl?.startsWith('/dashboard/agent') && role === 'user') {
    return null;
  }

  return service.externalUrl ?? null;
}

export function ServiceDirectoryView({ categories, role }: ServiceDirectoryViewProps) {
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedCategory, setSelectedCategory] = useState<string | null>(null);

  // Filter categories and services based on search query and category filters
  const filteredCategories = categories
    .map((category) => {
      const services = category.services.filter((service) => {
        const name = (service.linkedService?.name ?? service.name).toLowerCase();
        const desc = (service.description ?? '').toLowerCase();
        const query = searchQuery.toLowerCase();
        return name.includes(query) || desc.includes(query);
      });

      return {
        ...category,
        services,
      };
    })
    .filter((category) => {
      // Keep category if it matches the selected category filter and has matching services
      const matchesCategory = !selectedCategory || category.name === selectedCategory;
      return matchesCategory && category.services.length > 0;
    });

  return (
    <section className="space-y-6">
      {/* Redesigned Search & Header Card */}
      <header className="relative overflow-hidden rounded-3xl border border-slate-200/80 bg-white p-6 shadow-sm">
        <div className="flex flex-col gap-6 md:flex-row md:items-center md:justify-between">
          <div className="max-w-2xl">
            <span className="text-[10px] font-bold uppercase tracking-[0.2em] text-[#007aff]">Setu e-Seva Directory</span>
            <h3 className="mt-1 text-2xl font-bold tracking-tight text-slate-900 md:text-3xl">All Services Directory</h3>
            <p className="mt-2 text-sm leading-relaxed text-slate-600">
              Browse government certificates and offline link placeholders in a unified interface. Filter by categories or search directly below.
            </p>
          </div>
          
          {/* Dynamic Search Bar */}
          <div className="relative w-full md:max-w-xs">
            <div className="pointer-events-none absolute inset-y-0 left-3.5 flex items-center text-slate-400">
              <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={2} stroke="currentColor" className="h-5 w-5">
                <path strokeLinecap="round" strokeLinejoin="round" d="M21 21l-5.197-5.197m0 0A7.5 7.5 0 105.196 5.196a7.5 7.5 0 0010.637 10.637z" />
              </svg>
            </div>
            <input
              type="text"
              placeholder="Search e.g. Income Certificate"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="w-full rounded-2xl border border-slate-200 bg-slate-50/50 py-3 pl-11 pr-4 text-sm font-medium text-slate-950 placeholder-slate-400 outline-none transition focus:border-[#007aff] focus:bg-white focus:ring-2 focus:ring-blue-100"
            />
          </div>
        </div>
      </header>

      {/* Sliding Banner component */}
      <SlidingBanner />

      {/* UMANG-style Category Quick Filters */}
      <section className="space-y-3">
        <div className="flex items-center justify-between">
          <h4 className="text-xs font-bold uppercase tracking-wider text-slate-500">Categories</h4>
          {selectedCategory && (
            <button
              onClick={() => setSelectedCategory(null)}
              className="text-xs font-semibold text-[#007aff] hover:underline"
            >
              Clear Filter
            </button>
          )}
        </div>
        
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
          {categories.map((category) => {
            const isSelected = selectedCategory === category.name;
            const availableCount = category.availableCount;
            
            return (
              <button
                key={category.name}
                onClick={() => setSelectedCategory(isSelected ? null : category.name)}
                className={`flex flex-col text-left rounded-2xl border p-4 transition-all duration-200 ${
                  isSelected
                    ? 'border-[#007aff] bg-[#007aff]/5 shadow-sm ring-1 ring-blue-500/20'
                    : 'border-slate-200/80 bg-white hover:border-slate-300 hover:shadow-sm'
                }`}
              >
                <div className="flex w-full items-start justify-between gap-3">
                  <h5 className="font-bold text-slate-900 text-sm leading-snug">{category.name}</h5>
                  <span className={`inline-flex rounded-full px-2 py-0.5 text-[10px] font-bold ${
                    availableCount > 0 ? 'bg-emerald-50 text-emerald-800' : 'bg-slate-100 text-slate-600'
                  }`}>
                    {availableCount} Active
                  </span>
                </div>
                <p className="mt-2 text-xs text-slate-500 leading-normal line-clamp-2">
                  {category.description}
                </p>
              </button>
            );
          })}
        </div>
      </section>

      {/* Service Listings Deck */}
      <section className="space-y-6">
        {filteredCategories.length === 0 ? (
          <div className="rounded-3xl border border-dashed border-slate-200 bg-white py-12 text-center">
            <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor" className="mx-auto h-12 w-12 text-slate-300">
              <path strokeLinecap="round" strokeLinejoin="round" d="M12 9v3.75m9-.75a9 9 0 11-18 0 9 9 0 0118 0zm-9 3.75h.008v.008H12v-.008z" />
            </svg>
            <h5 className="mt-4 text-base font-bold text-slate-900">No Services Found</h5>
            <p className="mt-1 text-sm text-slate-500">Try modifying your search query or clearing the category filter.</p>
          </div>
        ) : (
          filteredCategories.map((category) => (
            <article key={category.name} className="overflow-hidden rounded-3xl border border-slate-200/80 bg-white shadow-sm">
              {/* Category Header */}
              <div className="border-b border-slate-100 bg-slate-50/50 px-6 py-4">
                <span className="text-[10px] font-extrabold uppercase tracking-wider text-[#007aff]">Category</span>
                <h4 className="mt-0.5 text-lg font-bold text-slate-900">{category.name}</h4>
                <p className="text-xs text-slate-500 mt-1">{category.description}</p>
              </div>

              {/* Service Cards Grid */}
              <div className="grid gap-4 p-6 md:grid-cols-2">
                {category.services.map((service) => {
                  const canStart = service.status === 'AVAILABLE' && Boolean(service.linkedService);
                  const infoHref = getInfoHref(role, service);

                  return (
                    <div
                      key={`${category.name}-${service.name}`}
                      className={`flex flex-col justify-between rounded-2xl border p-5 transition-all duration-200 hover:shadow-sm ${
                        canStart 
                          ? 'border-emerald-100 bg-emerald-50/10 hover:border-emerald-200' 
                          : 'border-slate-150 bg-slate-50/30 hover:border-slate-200'
                      }`}
                    >
                      <div>
                        {/* Title & Status Badge */}
                        <div className="flex items-start justify-between gap-4">
                          <h5 className="font-bold text-slate-900 leading-snug">
                            {service.linkedService?.name ?? service.name}
                          </h5>
                          <span className={`inline-flex shrink-0 rounded-full border px-2.5 py-0.5 text-[10px] font-bold ${getStatusBadge(service.status, canStart)}`}>
                            {getStatusLabel(service.status, canStart)}
                          </span>
                        </div>
                        
                        {/* Description */}
                        <p className="mt-2 text-xs text-slate-500 leading-relaxed">
                          {service.description}
                        </p>

                        {/* Service Metadata Grid */}
                        <dl className="mt-4 grid grid-cols-3 gap-2">
                          <div className="rounded-xl border border-slate-100 bg-white p-2.5 shadow-[xs]">
                            <dt className="text-[9px] font-extrabold uppercase tracking-wider text-slate-400">Documents</dt>
                            <dd className="mt-0.5 text-[10px] font-semibold text-slate-700 line-clamp-2">
                              {service.requiredDocuments.join(', ')}
                            </dd>
                          </div>
                          
                          <div className="rounded-xl border border-slate-100 bg-white p-2.5 shadow-[xs]">
                            <dt className="text-[9px] font-extrabold uppercase tracking-wider text-slate-400">Official Fee</dt>
                            <dd className="mt-0.5 text-[10px] font-semibold text-slate-700 truncate">
                              {service.feeNote}
                            </dd>
                          </div>

                          <div className="rounded-xl border border-slate-100 bg-white p-2.5 shadow-[xs]">
                            <dt className="text-[9px] font-extrabold uppercase tracking-wider text-slate-400">Duration</dt>
                            <dd className="mt-0.5 text-[10px] font-semibold text-slate-700 truncate">
                              {service.processingTime}
                            </dd>
                          </div>
                        </dl>
                      </div>

                      {/* Action Button */}
                      <div className="mt-5">
                        {canStart && service.linkedService ? (
                          <Link
                            href={getStartHref(role, service.linkedService.id)}
                            className="inline-flex items-center justify-center rounded-xl bg-gradient-to-r from-blue-600 to-indigo-600 px-4 py-2 text-xs font-bold text-white shadow-sm hover:from-blue-700 hover:to-indigo-700 transition"
                          >
                            Start Application
                          </Link>
                        ) : infoHref ? (
                          <Link
                            href={infoHref}
                            className="inline-flex items-center justify-center rounded-xl border border-blue-200 bg-blue-50 px-4 py-2 text-xs font-bold text-blue-700 hover:bg-blue-100/75 transition"
                          >
                            {service.status === 'EXTERNAL' ? 'Open Official Link' : 'View Details'}
                          </Link>
                        ) : (
                          <button
                            type="button"
                            disabled
                            className="inline-flex items-center justify-center rounded-xl border border-slate-200 bg-slate-50 px-4 py-2 text-xs font-bold text-slate-400 cursor-not-allowed"
                          >
                            {service.status === 'EXTERNAL' ? 'Link Coming Soon' : 'Coming Soon'}
                          </button>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>
            </article>
          ))
        )}
      </section>
    </section>
  );
}
