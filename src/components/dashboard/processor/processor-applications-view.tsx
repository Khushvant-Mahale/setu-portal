'use client';

import type { ApplicationStatus } from '@prisma/client';
import Link from 'next/link';
import { useEffect, useState } from 'react';
import { ApplicationPrimaryStateBadge } from '@/components/dashboard/agent/application-state-badges';
import { ApplicationViewControls, type ViewDensity, type ViewMode } from '@/components/dashboard/application-view-controls';
import { OfficialApplicationIdBadge } from '@/components/dashboard/official-application-id-badge';

export type SerializedProcessorApplication = {
  id: string;
  applicationNo: string;
  officialApplicationId?: string | null;
  currentStatus: ApplicationStatus;
  service: {
    name: string;
  };
  applicant: {
    name: string;
    phone?: string | null;
  };
  assignments: Array<{
    id: string;
    assignedAt: string;
    isActive: boolean;
  }>;
};

type ProcessorApplicationsViewProps = {
  applications: SerializedProcessorApplication[];
};

function formatDateTime(dateString?: string) {
  if (!dateString) return '-';
  return new Intl.DateTimeFormat('en-IN', {
    dateStyle: 'medium',
    timeStyle: 'short',
  }).format(new Date(dateString));
}

export function ProcessorApplicationsView({ applications }: ProcessorApplicationsViewProps) {
  const [viewMode, setViewMode] = useState<ViewMode>('list');
  const [density, setDensity] = useState<ViewDensity>('normal');

  useEffect(() => {
    const savedMode = localStorage.getItem('setu_app_view_mode') as ViewMode | null;
    const savedDensity = localStorage.getItem('setu_app_density') as ViewDensity | null;
    if (savedMode && (savedMode === 'list' || savedMode === 'columns')) {
      setViewMode(savedMode);
    }
    if (savedDensity && ['compact', 'normal', 'comfortable'].includes(savedDensity)) {
      setDensity(savedDensity);
    }
  }, []);

  const handleViewModeChange = (mode: ViewMode) => {
    setViewMode(mode);
    localStorage.setItem('setu_app_view_mode', mode);
  };

  const handleDensityChange = (size: ViewDensity) => {
    setDensity(size);
    localStorage.setItem('setu_app_density', size);
  };

  const tableCellPadding =
    density === 'compact' ? 'px-3 py-2 text-xs' : density === 'comfortable' ? 'px-5 py-4 text-sm' : 'px-4 py-3 text-sm';

  const gridCols =
    density === 'compact'
      ? 'grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 xl:grid-cols-5 gap-3'
      : density === 'comfortable'
        ? 'grid-cols-1 sm:grid-cols-2 lg:grid-cols-2 gap-6'
        : 'grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4';

  const cardPadding = density === 'compact' ? 'p-3 text-xs' : density === 'comfortable' ? 'p-5' : 'p-4';

  if (applications.length === 0) {
    return (
      <section className="overflow-hidden rounded-2xl border border-white/10 bg-slate-900/70 p-6 text-center text-sm text-slate-400">
        No assigned applications found for current filters.
      </section>
    );
  }

  return (
    <div className="space-y-4">
      <ApplicationViewControls
        viewMode={viewMode}
        onViewModeChange={handleViewModeChange}
        density={density}
        onDensityChange={handleDensityChange}
      />

      {viewMode === 'list' ? (
        <section className="overflow-hidden rounded-2xl border border-white/10 bg-slate-900/70">
          <div className="overflow-x-auto">
            <table className="min-w-full divide-y divide-white/10 text-left text-sm">
              <thead>
                <tr className="text-xs uppercase tracking-[0.08em] text-slate-400">
                  <th className={tableCellPadding}>Application</th>
                  <th className={tableCellPadding}>Applicant</th>
                  <th className={tableCellPadding}>Service</th>
                  <th className={tableCellPadding}>Assigned At</th>
                  <th className={tableCellPadding}>Status</th>
                  <th className={tableCellPadding}>Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-white/5 text-slate-200">
                {applications.map((application) => {
                  const latestAssignment = application.assignments[0];
                  const hasActiveAssignment = application.assignments.some((assignment) => assignment.isActive);

                  return (
                    <tr key={application.id} className="transition hover:bg-white/[0.02]">
                      <td className={`${tableCellPadding} font-semibold text-slate-100`}>
                        <div>{application.applicationNo}</div>
                        {application.officialApplicationId ? (
                          <div className="mt-1">
                            <OfficialApplicationIdBadge officialApplicationId={application.officialApplicationId} size="sm" />
                          </div>
                        ) : null}
                      </td>
                      <td className={tableCellPadding}>
                        <p className="font-medium text-slate-200">{application.applicant.name}</p>
                        <p className="text-xs text-slate-400">{application.applicant.phone ?? 'No mobile number'}</p>
                      </td>
                      <td className={`${tableCellPadding} text-slate-300`}>{application.service.name}</td>
                      <td className={`${tableCellPadding} text-xs text-slate-400`}>
                        {latestAssignment ? formatDateTime(latestAssignment.assignedAt) : '-'}
                      </td>
                      <td className={tableCellPadding}>
                        <ApplicationPrimaryStateBadge status={application.currentStatus} hasActiveAssignment={hasActiveAssignment} />
                      </td>
                      <td className={tableCellPadding}>
                        <Link
                          href={`/dashboard/processor/assigned/${application.applicationNo}`}
                          className="rounded-lg border border-white/15 px-3 py-1.5 text-xs font-semibold text-slate-100 transition hover:bg-white/10"
                        >
                          Review Application
                        </Link>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </section>
      ) : (
        <div className={`grid ${gridCols}`}>
          {applications.map((application) => {
            const latestAssignment = application.assignments[0];
            const hasActiveAssignment = application.assignments.some((assignment) => assignment.isActive);

            return (
              <article
                key={application.id}
                className={`group rounded-xl border border-white/10 bg-slate-900/70 ${cardPadding} transition hover:border-emerald-300/50 hover:bg-slate-900 flex flex-col justify-between`}
              >
                <div>
                  <div className="mb-3 flex items-start justify-between gap-2">
                    <div className="min-w-0">
                      <p className="text-xs font-semibold uppercase tracking-[0.08em] text-slate-400">App ID</p>
                      <p className="mt-1 truncate font-semibold text-slate-100">{application.applicationNo}</p>
                    </div>
                    <ApplicationPrimaryStateBadge status={application.currentStatus} hasActiveAssignment={hasActiveAssignment} />
                  </div>

                  {application.officialApplicationId ? (
                    <div className="mb-3">
                      <OfficialApplicationIdBadge officialApplicationId={application.officialApplicationId} size="sm" />
                    </div>
                  ) : null}

                  <div className="space-y-2 border-t border-white/10 pt-3">
                    <div>
                      <p className="text-xs text-slate-400">Applicant</p>
                      <p className="text-sm font-medium text-slate-200">{application.applicant.name}</p>
                      <p className="text-xs text-slate-500">{application.applicant.phone ?? 'No mobile number'}</p>
                    </div>

                    <div>
                      <p className="text-xs text-slate-400">Service</p>
                      <p className="text-sm font-medium text-slate-200">{application.service.name}</p>
                    </div>

                    <div className="text-xs text-slate-400">
                      <span>Assigned: {latestAssignment ? formatDateTime(latestAssignment.assignedAt) : '-'}</span>
                    </div>
                  </div>
                </div>

                <div className="mt-4 border-t border-white/10 pt-3">
                  <Link
                    href={`/dashboard/processor/assigned/${application.applicationNo}`}
                    className="block w-full text-center rounded-lg border border-white/15 px-3 py-1.5 text-xs font-semibold text-slate-100 transition hover:bg-white/10 hover:border-emerald-300/50"
                  >
                    Review Application
                  </Link>
                </div>
              </article>
            );
          })}
        </div>
      )}
    </div>
  );
}
