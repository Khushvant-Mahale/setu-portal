'use client';

import { useState } from 'react';
import Link from 'next/link';
import type { DirectoryCategoryWithCounts, DirectoryServiceWithLink } from '@/lib/service-directory';
import { SlidingBanner } from './sliding-banner';

type ServiceDirectoryViewProps = {
  categories: DirectoryCategoryWithCounts[];
  role: 'agent' | 'user';
};

// Map category names to aesthetic gradients to mimic the colorful service icons of UMANG
function getCategoryGradient(categoryName: string): string {
  const name = categoryName.toLowerCase();
  if (name.includes('certif')) return 'from-emerald-400 to-teal-500';
  if (name.includes('revenue') || name.includes('land')) return 'from-amber-400 to-orange-500';
  if (name.includes('transp')) return 'from-blue-400 to-indigo-500';
  if (name.includes('educ')) return 'from-violet-400 to-purple-500';
  if (name.includes('employ') || name.includes('job')) return 'from-cyan-400 to-blue-500';
  if (name.includes('health')) return 'from-rose-400 to-pink-500';
  if (name.includes('agri')) return 'from-green-400 to-emerald-500';
  if (name.includes('finan') || name.includes('loan')) return 'from-emerald-500 to-teal-600';
  if (name.includes('util') || name.includes('bill')) return 'from-sky-400 to-blue-500';
  if (name.includes('docu') || name.includes('digi')) return 'from-indigo-400 to-purple-500';
  return 'from-slate-400 to-slate-500';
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
      const matchesCategory = !selectedCategory || category.name === selectedCategory;
      return matchesCategory && category.services.length > 0;
    });

  return (
    <section className="space-y-6">
      {/* Redesigned Search & Header Card */}
      <header className="relative overflow-hidden rounded-3xl border border-blue-200/80 bg-gradient-to-r from-blue-50/90 via-indigo-50/50 to-white p-6 shadow-sm border-t-4 border-t-blue-600">
        <div className="flex flex-col gap-6 md:flex-row md:items-center md:justify-between">
          <div className="max-w-2xl">
            <span className="text-[10px] font-bold uppercase tracking-[0.2em] text-blue-700">Setu e-Seva Directory</span>
            <h3 className="mt-1 text-2xl font-bold tracking-tight text-slate-950 md:text-3xl">All Services Directory</h3>
            <p className="mt-2 text-sm leading-relaxed text-slate-700 font-medium">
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

      {/* Service Listings Deck - Redesigned to match UMANG home page style */}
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
            <article key={category.name} className="space-y-3">
              {/* Category Header */}
              <div className="flex items-center gap-2 border-l-4 border-[#007aff] pl-3">
                <h4 className="text-base font-extrabold text-slate-900 tracking-tight">{category.name}</h4>
              </div>

              {/* Service Cards Grid - Compact UMANG Layout */}
              <div className="grid gap-4 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4">
                {category.services.map((service) => {
                  const canStart = service.status === 'AVAILABLE' && Boolean(service.linkedService);
                  const infoHref = getInfoHref(role, service);
                  const serviceName = service.linkedService?.name ?? service.name;
                  const firstLetter = serviceName.charAt(0).toUpperCase();
                  const gradient = getCategoryGradient(category.name);

                  // Determine href for link
                  const href = canStart && service.linkedService
                    ? getStartHref(role, service.linkedService.id)
                    : infoHref ?? null;

                  const cardInner = (
                    <>
                      {/* Left circular color-gradient icon container */}
                      <div className={`flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-gradient-to-br ${gradient} text-white text-base font-extrabold shadow-sm group-hover:scale-105 transition-transform duration-200`}>
                        {firstLetter}
                      </div>
                      {/* Right text layout */}
                      <div className="min-w-0 flex-1">
                        <h5 className="text-sm font-bold text-slate-800 leading-snug truncate group-hover:text-[#007aff] transition-colors">
                          {serviceName}
                        </h5>
                        <p className="mt-0.5 text-[11px] font-semibold text-slate-400">
                          {canStart ? 'Apply Now' : service.status === 'EXTERNAL' ? 'Official Portal' : 'Coming Soon'}
                        </p>
                      </div>
                    </>
                  );

                  const cardClass = `group flex items-center gap-4 rounded-2xl border border-slate-200 bg-white p-4 transition-all duration-200 hover:border-[#007aff] hover:shadow-sm ${href ? 'cursor-pointer' : 'opacity-80'}`;

                  return href ? (
                    <Link
                      key={`${category.name}-${service.name}`}
                      href={href}
                      className={cardClass}
                    >
                      {cardInner}
                    </Link>
                  ) : (
                    <div
                      key={`${category.name}-${service.name}`}
                      className={cardClass}
                    >
                      {cardInner}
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
