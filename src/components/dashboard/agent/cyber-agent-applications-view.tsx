'use client';

import { ApplicationStatus } from '@prisma/client';
import Link from 'next/link';
import { useEffect, useState } from 'react';
import { ApplicationPrimaryStateBadge } from '@/components/dashboard/agent/application-state-badges';
import { ApplicationViewControls, type ViewDensity, type ViewMode } from '@/components/dashboard/application-view-controls';
import { OfficialApplicationIdBadge } from '@/components/dashboard/official-application-id-badge';

export type SerializedApplication = {
  id: string;
  applicationNo: string;
  officialApplicationId?: string | null;
  currentStatus: ApplicationStatus;
  createdAt: string;
  service: {
    id: string;
    name: string;
  };
  applicant: {
    name: string;
    phone?: string | null;
  };
  assignments: Array<{
    id: string;
  }>;
};

type CyberAgentApplicationsViewProps = {
  activeApplications: SerializedApplication[];
  inactiveApplications: SerializedApplication[];
};

function formatDateTime(dateString: string) {
  return new Intl.DateTimeFormat('en-IN', {
    dateStyle: 'medium',
    timeStyle: 'short',
  }).format(new Date(dateString));
}

export function CyberAgentApplicationsView({
  activeApplications,
  inactiveApplications,
}: CyberAgentApplicationsViewProps) {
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

  const renderApplicationTable = (items: SerializedApplication[], isInactive: boolean) => (
    <div className="overflow-x-auto">
      <table className="min-w-full divide-y divide-white/10 text-left">
        <thead>
          <tr className="text-xs uppercase tracking-[0.08em] text-slate-400">
            <th className={tableCellPadding}>Application ID</th>
            <th className={tableCellPadding}>Customer</th>
            <th className={tableCellPadding}>Service</th>
            <th className={tableCellPadding}>Submitted At</th>
            <th className={tableCellPadding}>Status</th>
            <th className={tableCellPadding}>Actions</th>
          </tr>
        </thead>
        <tbody className="divide-y divide-white/5 text-slate-200">
          {items.map((application) => (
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
                {application.applicant.phone && <p className="text-xs text-slate-400">{application.applicant.phone}</p>}
              </td>
              <td className={`${tableCellPadding} text-slate-300`}>{application.service.name}</td>
              <td className={`${tableCellPadding} text-slate-400 text-xs`}>{formatDateTime(application.createdAt)}</td>
              <td className={tableCellPadding}>
                <ApplicationPrimaryStateBadge status={application.currentStatus} hasActiveAssignment={application.assignments.length > 0} />
              </td>
              <td className={tableCellPadding}>
                <div className="flex flex-wrap gap-2">
                  <Link
                    href={`/dashboard/agent/applications/${application.applicationNo}`}
                    className="rounded-lg border border-white/15 px-2.5 py-1 text-xs font-semibold text-slate-300 transition hover:border-sky-300/50 hover:bg-white/5"
                  >
                    Open
                  </Link>
                  {!isInactive && (
                    <span className="rounded-lg border border-white/15 px-2.5 py-1 text-xs font-semibold text-slate-400">
                      {application.currentStatus === 'DRAFT'
                        ? 'Review Draft'
                        : application.currentStatus === 'NEED_CORRECTION'
                          ? 'Review Correction'
                          : 'Review'}
                    </span>
                  )}
                  {!isInactive && (application.currentStatus === 'DRAFT' || application.currentStatus === 'NEED_CORRECTION') && (
                    <Link
                      href={`/dashboard/agent/new?applicationNo=${application.applicationNo}`}
                      className="rounded-lg bg-sky-500/20 px-2.5 py-1 text-xs font-semibold text-sky-200 transition hover:bg-sky-500/30"
                    >
                      {application.currentStatus === 'NEED_CORRECTION' ? 'Correct' : 'Continue'}
                    </Link>
                  )}
                </div>
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );

  const renderApplicationGrid = (items: SerializedApplication[], isInactive: boolean) => (
    <div className={`grid ${gridCols}`}>
      {items.map((application) => (
        <article
          key={application.id}
          className={`group rounded-xl border border-white/10 bg-slate-900/70 ${cardPadding} transition hover:border-sky-300/50 hover:bg-slate-900 flex flex-col justify-between`}
        >
          <div>
            <div className="mb-3 flex items-start justify-between gap-2">
              <div className="min-w-0">
                <p className="text-xs font-semibold uppercase tracking-[0.08em] text-slate-400">App ID</p>
                <p className="mt-1 truncate font-semibold text-slate-100">{application.applicationNo}</p>
              </div>
              <ApplicationPrimaryStateBadge status={application.currentStatus} hasActiveAssignment={application.assignments.length > 0} />
            </div>

            {application.officialApplicationId ? (
              <div className="mb-3">
                <OfficialApplicationIdBadge officialApplicationId={application.officialApplicationId} size="sm" />
              </div>
            ) : null}

            <div className="space-y-2 border-t border-white/10 pt-3">
              <div>
                <p className="text-xs text-slate-400">Customer</p>
                <p className="text-sm font-medium text-slate-200">{application.applicant.name}</p>
                {application.applicant.phone && <p className="text-xs text-slate-500">{application.applicant.phone}</p>}
              </div>

              <div>
                <p className="text-xs text-slate-400">Service</p>
                <p className="text-sm font-medium text-slate-200">{application.service.name}</p>
              </div>

              <div className="flex items-center justify-between text-xs text-slate-400">
                <span>Submitted: {formatDateTime(application.createdAt)}</span>
              </div>
            </div>
          </div>

          <div className="mt-4 flex flex-wrap gap-2 border-t border-white/10 pt-3">
            <Link
              href={`/dashboard/agent/applications/${application.applicationNo}`}
              className="rounded-lg border border-white/15 px-2.5 py-1 text-xs font-semibold text-slate-300 transition hover:border-sky-300/50 hover:bg-white/5"
            >
              Open
            </Link>
            {!isInactive ? (
              <>
                <span className="rounded-lg border border-white/15 px-2.5 py-1 text-xs font-semibold text-slate-300 group-hover:border-sky-300/50">
                  {application.currentStatus === 'DRAFT'
                    ? 'Review Draft'
                    : application.currentStatus === 'NEED_CORRECTION'
                      ? 'Review Correction'
                      : 'Review'}
                </span>
                {(application.currentStatus === 'DRAFT' || application.currentStatus === 'NEED_CORRECTION') && (
                  <Link
                    href={`/dashboard/agent/new?applicationNo=${application.applicationNo}`}
                    className="rounded-lg bg-sky-500/20 px-2.5 py-1 text-xs font-semibold text-sky-200 transition hover:bg-sky-500/30"
                  >
                    {application.currentStatus === 'NEED_CORRECTION' ? 'Correct' : 'Continue'}
                  </Link>
                )}
              </>
            ) : (
              <span className="rounded-lg border border-white/15 px-2.5 py-1 text-xs font-semibold text-slate-300 group-hover:border-slate-300/50">
                View Details
              </span>
            )}
          </div>
        </article>
      ))}
    </div>
  );

  return (
    <div className="space-y-6">
      <ApplicationViewControls
        viewMode={viewMode}
        onViewModeChange={handleViewModeChange}
        density={density}
        onDensityChange={handleDensityChange}
      />

      {activeApplications.length > 0 && (
        <section className="space-y-3">
          <div>
            <h4 className="text-lg font-semibold text-white">Active Applications</h4>
            <p className="mt-1 text-sm text-slate-400">
              Draft, assigned/unassigned submissions, and applications still moving through workflow.
            </p>
          </div>
          {viewMode === 'list' ? (
            <div className="overflow-hidden rounded-2xl border border-white/10 bg-slate-900/70">
              {renderApplicationTable(activeApplications, false)}
            </div>
          ) : (
            renderApplicationGrid(activeApplications, false)
          )}
        </section>
      )}

      {inactiveApplications.length > 0 && (
        <section className="space-y-3">
          <div>
            <h4 className="text-lg font-semibold text-white">Completed & Archived</h4>
            <p className="mt-1 text-sm text-slate-400">Completed and rejected applications for reference.</p>
          </div>
          {viewMode === 'list' ? (
            <div className="overflow-hidden rounded-2xl border border-white/10 bg-slate-900/70">
              {renderApplicationTable(inactiveApplications, true)}
            </div>
          ) : (
            renderApplicationGrid(inactiveApplications, true)
          )}
        </section>
      )}
    </div>
  );
}
