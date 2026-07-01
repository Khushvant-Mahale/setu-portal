'use client';

import { ApplicationStatus } from '@prisma/client';
import { Download } from 'lucide-react';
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
  documents?: Array<{
    id: string;
    createdAt: string;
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
      <table className="min-w-full divide-y divide-slate-200 text-left">
        <thead className="bg-slate-50">
          <tr className="text-xs font-bold uppercase tracking-[0.08em] text-slate-600">
            <th className={tableCellPadding}>Application ID</th>
            <th className={tableCellPadding}>Customer</th>
            <th className={tableCellPadding}>Service</th>
            <th className={tableCellPadding}>Submitted At</th>
            <th className={tableCellPadding}>Status</th>
            <th className={tableCellPadding}>Actions</th>
          </tr>
        </thead>
        <tbody className="divide-y divide-slate-100 bg-white text-slate-800">
          {items.map((application) => (
            <tr key={application.id} className="transition hover:bg-slate-50/80">
              <td className={`${tableCellPadding} font-semibold text-slate-900`}>
                <div>{application.applicationNo}</div>
                {application.officialApplicationId ? (
                  <div className="mt-1">
                    <OfficialApplicationIdBadge officialApplicationId={application.officialApplicationId} size="sm" />
                  </div>
                ) : null}
              </td>
              <td className={tableCellPadding}>
                <p className="font-semibold text-slate-900">{application.applicant.name}</p>
                {application.applicant.phone && <p className="text-xs text-slate-500">{application.applicant.phone}</p>}
              </td>
              <td className={`${tableCellPadding} text-slate-700 font-medium`}>{application.service.name}</td>
              <td className={`${tableCellPadding} text-slate-500 text-xs font-medium`}>{formatDateTime(application.createdAt)}</td>
              <td className={tableCellPadding}>
                <ApplicationPrimaryStateBadge status={application.currentStatus} hasActiveAssignment={application.assignments.length > 0} />
              </td>
              <td className={tableCellPadding}>
                <div className="flex flex-wrap gap-2">
                  <Link
                    href={`/dashboard/agent/applications/${application.applicationNo}`}
                    className="rounded-lg border border-slate-200 bg-white px-2.5 py-1 text-xs font-semibold text-slate-700 transition hover:bg-slate-100 shadow-sm"
                  >
                    Open
                  </Link>
                  {application.currentStatus === 'COMPLETED' && application.documents && application.documents.length > 0 && (
                    <a
                      href={`/api/documents/${application.documents[0].id}`}
                      target="_blank"
                      rel="noreferrer"
                      className="rounded-lg bg-emerald-600 px-2.5 py-1 text-xs font-semibold text-white transition hover:bg-emerald-700 shadow-sm inline-flex items-center gap-1"
                    >
                      <Download className="h-3 w-3" />
                      Download
                    </a>
                  )}
                  {!isInactive && (
                    <span className="rounded-lg border border-slate-200 bg-slate-50 px-2.5 py-1 text-xs font-semibold text-slate-600">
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
                      className="rounded-lg bg-blue-600 px-2.5 py-1 text-xs font-semibold text-white transition hover:bg-blue-700 shadow-sm"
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
          className={`group rounded-xl border border-slate-200 bg-white shadow-sm ${cardPadding} transition hover:border-blue-300 hover:shadow-md flex flex-col justify-between`}
        >
          <div>
            <div className="mb-3 flex items-start justify-between gap-2">
              <div className="min-w-0">
                <p className="text-xs font-bold uppercase tracking-[0.08em] text-slate-500">App ID</p>
                <p className="mt-1 truncate font-bold text-slate-900">{application.applicationNo}</p>
              </div>
              <ApplicationPrimaryStateBadge status={application.currentStatus} hasActiveAssignment={application.assignments.length > 0} />
            </div>

            {application.officialApplicationId ? (
              <div className="mb-3">
                <OfficialApplicationIdBadge officialApplicationId={application.officialApplicationId} size="sm" />
              </div>
            ) : null}

            <div className="space-y-2 border-t border-slate-100 pt-3">
              <div>
                <p className="text-xs font-semibold text-slate-400">Customer</p>
                <p className="text-sm font-semibold text-slate-900">{application.applicant.name}</p>
                {application.applicant.phone && <p className="text-xs text-slate-500">{application.applicant.phone}</p>}
              </div>

              <div>
                <p className="text-xs font-semibold text-slate-400">Service</p>
                <p className="text-sm font-medium text-slate-800">{application.service.name}</p>
              </div>

              <div className="flex items-center justify-between text-xs text-slate-500 font-medium">
                <span>Submitted: {formatDateTime(application.createdAt)}</span>
              </div>
            </div>
          </div>

          <div className="mt-4 flex flex-wrap gap-2 border-t border-slate-100 pt-3">
            <Link
              href={`/dashboard/agent/applications/${application.applicationNo}`}
              className="rounded-lg border border-slate-200 bg-white px-2.5 py-1 text-xs font-semibold text-slate-700 transition hover:bg-slate-100 shadow-sm"
            >
              Open
            </Link>
            {application.currentStatus === 'COMPLETED' && application.documents && application.documents.length > 0 && (
              <a
                href={`/api/documents/${application.documents[0].id}`}
                target="_blank"
                rel="noreferrer"
                className="rounded-lg bg-emerald-600 px-2.5 py-1 text-xs font-semibold text-white transition hover:bg-emerald-700 shadow-sm inline-flex items-center gap-1"
              >
                <Download className="h-3 w-3" />
                Download
              </a>
            )}
            {!isInactive ? (
              <>
                <span className="rounded-lg border border-slate-200 bg-slate-50 px-2.5 py-1 text-xs font-semibold text-slate-600">
                  {application.currentStatus === 'DRAFT'
                    ? 'Review Draft'
                    : application.currentStatus === 'NEED_CORRECTION'
                      ? 'Review Correction'
                      : 'Review'}
                </span>
                {(application.currentStatus === 'DRAFT' || application.currentStatus === 'NEED_CORRECTION') && (
                  <Link
                    href={`/dashboard/agent/new?applicationNo=${application.applicationNo}`}
                    className="rounded-lg bg-blue-600 px-2.5 py-1 text-xs font-semibold text-white transition hover:bg-blue-700 shadow-sm"
                  >
                    {application.currentStatus === 'NEED_CORRECTION' ? 'Correct' : 'Continue'}
                  </Link>
                )}
              </>
            ) : (
              <span className="rounded-lg border border-slate-200 bg-slate-50 px-2.5 py-1 text-xs font-semibold text-slate-600">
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
            <h4 className="text-lg font-bold text-slate-900">Active Applications</h4>
            <p className="mt-0.5 text-sm text-slate-600">
              Draft, assigned/unassigned submissions, and applications still moving through workflow.
            </p>
          </div>
          {viewMode === 'list' ? (
            <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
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
            <h4 className="text-lg font-bold text-slate-900">Completed & Archived</h4>
            <p className="mt-0.5 text-sm text-slate-600">Completed and rejected applications for reference.</p>
          </div>
          {viewMode === 'list' ? (
            <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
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
