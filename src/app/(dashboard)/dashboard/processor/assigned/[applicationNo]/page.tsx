import { notFound, redirect } from 'next/navigation';
import Link from 'next/link';
import type { ApplicationStatus } from '@prisma/client';
import { ApplicationStateBreakdown } from '@/components/dashboard/agent/application-state-badges';
import { ApplicationDetailsTabbedLayout } from '@/components/dashboard/application-details-tabbed-layout';
import { DocumentFileInput } from '@/components/dashboard/agent/document-file-input';
import { OfficialApplicationIdBadge } from '@/components/dashboard/official-application-id-badge';
import { updateOfficialApplicationId, updateProcessorApplication } from '@/app/(dashboard)/dashboard/processor/actions';
import { getCurrentUser } from '@/lib/auth';
import { APPLICATION_STATUS_LABELS } from '@/lib/application-status';
import { getDocumentDownloadHref } from '@/lib/document-access';
import { MAX_UPLOAD_SIZE_MB } from '@/lib/upload-constants';
import { formatSubmittedFieldValue, getFieldSection, parseFieldValidation } from '@/lib/dynamic-service';
import { getProcessorApplicationDetail } from '@/lib/processor';

type TableCell = {
  column: string;
  row: string;
  label: string;
  value: string;
};

type ProcessorDetailPageProps = {
  params: Promise<{
    applicationNo: string;
  }>;
  searchParams?: Promise<{
    error?: string;
    success?: string;
  }>;
};

function formatDateTime(date: Date) {
  return new Intl.DateTimeFormat('en-IN', {
    dateStyle: 'medium',
    timeStyle: 'short',
  }).format(date);
}

const PROCESSOR_REVIEW_OPTIONS: Array<{ value: ApplicationStatus; label: string }> = [
  { value: 'UNDER_REVIEW', label: 'Under Review' },
  { value: 'IN_PROCESS', label: 'In Process' },
  { value: 'NEED_CORRECTION', label: 'Need Correction' },
  { value: 'COMPLETED', label: 'Completed' },
  { value: 'REJECTED', label: 'Rejected' },
];

export default async function ProcessorAssignedApplicationDetailsPage({ params, searchParams }: ProcessorDetailPageProps) {
  const { applicationNo } = await params;
  const resolvedSearchParams = await searchParams;
  const user = await getCurrentUser();

  if (!user || user.role !== 'PROCESSOR') {
    redirect('/login');
  }

  const application = await getProcessorApplicationDetail(user.id, applicationNo);

  if (!application) {
    notFound();
  }

  const sectionMap = new Map<
    string,
    {
      normal: {
        id: string;
        label: string;
        value: string;
      }[];
      tables: Map<string, { columns: string[]; rows: string[]; cells: Map<string, Map<string, TableCell>> }>;
    }
  >();

  application.fieldValues.forEach((fieldValue) => {
    const validation = parseFieldValidation(fieldValue.serviceField.validation);
    const section = getFieldSection(validation);
    const sectionEntry =
      sectionMap.get(section) ??
      {
        normal: [],
        tables: new Map<string, { columns: string[]; rows: string[]; cells: Map<string, Map<string, TableCell>> }>(),
      };

    const formattedValue = formatSubmittedFieldValue(fieldValue);
    const tableGroup = validation.table?.group;

    if (!tableGroup) {
      sectionEntry.normal.push({
        id: fieldValue.id,
        label: fieldValue.serviceField.label,
        value: formattedValue,
      });
      sectionMap.set(section, sectionEntry);
      return;
    }

    const tableRow = validation.table?.row ?? fieldValue.serviceField.label;
    const tableColumn = validation.table?.column ?? fieldValue.serviceField.label;
    const table =
      sectionEntry.tables.get(tableGroup) ?? {
        columns: [],
        rows: [],
        cells: new Map<string, Map<string, TableCell>>(),
      };

    if (!table.columns.includes(tableColumn)) {
      table.columns.push(tableColumn);
    }

    if (!table.rows.includes(tableRow)) {
      table.rows.push(tableRow);
    }

    const rowMap = table.cells.get(tableRow) ?? new Map<string, TableCell>();
    rowMap.set(tableColumn, {
      column: tableColumn,
      row: tableRow,
      label: fieldValue.serviceField.label,
      value: formattedValue,
    });
    table.cells.set(tableRow, rowMap);
    sectionEntry.tables.set(tableGroup, table);
    sectionMap.set(section, sectionEntry);
  });

  const sections = Array.from(sectionMap.entries());

  const finalOutputRules = application.service.documents.filter((rule) => rule.category === 'FINAL_OUTPUT');
  const nextStatusOptions = PROCESSOR_REVIEW_OPTIONS.filter((option) => option.value !== application.currentStatus);
  const finalOutputDocuments = application.documents.filter((document) => document.isFinalOutput);
  const inputDocuments = application.documents.filter((document) => !document.isFinalOutput);
  const hasActiveAssignment = application.assignments.some((assignment) => assignment.isActive);
  const latestAssignment = application.assignments[0];
  const canUpdateApplication = application.currentStatus !== 'COMPLETED' && application.currentStatus !== 'REJECTED' && application.currentStatus !== 'WITHDRAWN';

  return (
    <section className="space-y-5">
      <header className="rounded-2xl border border-white/10 bg-white/5 p-5">
        <p className="text-xs uppercase tracking-[0.16em] text-emerald-300">Processor Review</p>
        <div className="mt-2 flex flex-wrap items-center gap-3">
          <h3 className="text-2xl font-semibold text-white">{application.applicationNo}</h3>
          <OfficialApplicationIdBadge officialApplicationId={application.officialApplicationId} size="lg" />
        </div>
        <div className="mt-3">
          <ApplicationStateBreakdown status={application.currentStatus} hasActiveAssignment={hasActiveAssignment} />
        </div>
        <div className="mt-4 flex flex-wrap gap-2">
          <Link
            href="/dashboard/processor/assigned"
            className="rounded-lg border border-white/15 px-3 py-1.5 text-xs font-semibold text-slate-100 transition hover:bg-white/10"
          >
            Back to Assigned Queue
          </Link>
        </div>
      </header>

      {application.currentStatus === 'COMPLETED' ? (
        <section className="rounded-2xl border border-emerald-300/70 bg-emerald-50 p-4 text-emerald-950">
          <p className="text-xs uppercase tracking-[0.12em] text-emerald-700">Final Document Ready</p>
          <p className="mt-2 text-sm text-emerald-900">
            <span className="font-semibold text-emerald-950">Current state:</span> Completed
          </p>
          <p className="mt-2 text-sm text-emerald-900">
            <span className="font-semibold text-emerald-950">Completed on:</span>{' '}
            {application.completedAt ? formatDateTime(application.completedAt) : 'Completion date not recorded'}
          </p>
          {application.remarks ? (
            <p className="mt-2 text-sm text-emerald-900">
              <span className="font-semibold text-emerald-950">Completion remark:</span> {application.remarks}
            </p>
          ) : null}
          {finalOutputDocuments.length > 0 ? (
            <ul className="mt-3 space-y-2 text-sm">
              {finalOutputDocuments.map((document) => (
                <li key={document.id} className="rounded-lg border border-emerald-200 bg-emerald-100 px-3 py-2">
                  <p className="font-semibold text-emerald-950">{document.fileName}</p>
                  <p className="mt-1 text-xs text-emerald-800">
                    {document.serviceDocumentRule?.name ?? 'Final output'} | Uploaded on {formatDateTime(document.createdAt)}
                  </p>
                  <a href={getDocumentDownloadHref(document.id)} target="_blank" rel="noreferrer" className="mt-2 inline-flex rounded-lg bg-emerald-700 px-3 py-1.5 text-xs font-semibold text-white hover:bg-emerald-800">
                    Download final document
                  </a>
                </li>
              ))}
            </ul>
          ) : (
            <p className="mt-2 text-sm text-emerald-900">This application has been completed.</p>
          )}
        </section>
      ) : application.currentStatus === 'REJECTED' ? (
        <section className="rounded-2xl border border-rose-300/70 bg-rose-50 p-4 text-rose-950">
          <p className="text-xs uppercase tracking-[0.12em] text-rose-700">Rejected Outcome</p>
          <p className="mt-2 text-sm text-rose-900">
            <span className="font-semibold text-rose-950">Current state:</span> Rejected
          </p>
          <p className="mt-2 text-sm text-rose-900">
            <span className="font-semibold text-rose-950">Processor note:</span> {application.remarks ?? 'No rejection note recorded.'}
          </p>
        </section>
      ) : application.correctionRemark ? (
        <section className="rounded-2xl border border-cyan-300/70 bg-cyan-50 p-4 text-cyan-950">
          <p className="text-xs uppercase tracking-[0.12em] text-cyan-700">Correction Cycle</p>
          <p className="mt-2 text-sm text-cyan-900"><span className="font-semibold text-cyan-950">Processor query:</span> {application.correctionRemark}</p>
          <p className="mt-2 text-sm text-cyan-900">
            <span className="font-semibold text-cyan-950">Current state:</span> {APPLICATION_STATUS_LABELS[application.currentStatus]}
            {application.currentStatus === 'CORRECTED' ? ' | Resubmitted after correction' : ''}
          </p>
          <p className="mt-2 text-xs text-cyan-800">
            {application.correctionRequestedAt ? `Correction requested on ${formatDateTime(application.correctionRequestedAt)}` : ''}
            {application.correctionRespondedAt ? ` | Resubmitted on ${formatDateTime(application.correctionRespondedAt)}` : ''}
          </p>
        </section>
      ) : null}

      {resolvedSearchParams?.error ? (
        <p className="rounded-xl border border-rose-300/70 bg-rose-50 px-4 py-3 text-sm text-rose-800">{resolvedSearchParams.error}</p>
      ) : null}
      {resolvedSearchParams?.success ? (
        <p className="rounded-xl border border-emerald-300/70 bg-emerald-50 px-4 py-3 text-sm text-emerald-800">{resolvedSearchParams.success}</p>
      ) : null}

      <ApplicationDetailsTabbedLayout
        documentsTabTitle={`📁 Verification Documents (${inputDocuments.length})`}
        timelineTabTitle="⚡ Review & Action Desk"
        formFieldsTab={
          <div className="space-y-4">
            {/* Unified 2-Column Parties Summary Grid */}
            <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
              <section className="rounded-2xl border border-white/10 bg-slate-900/70 p-5 shadow-sm flex flex-col justify-between">
                <div>
                  <p className="text-xs font-semibold uppercase tracking-[0.16em] text-slate-400">Applicant Details</p>
                  <h4 className="mt-1 text-lg font-semibold text-white">{application.applicant.name}</h4>
                  <dl className="mt-4 grid gap-3 text-sm sm:grid-cols-2">
                    <div>
                      <dt className="text-xs font-medium text-slate-400">Mobile</dt>
                      <dd className="mt-1 font-semibold text-white">{application.applicant.phone ?? 'N/A'}</dd>
                    </div>
                    <div>
                      <dt className="text-xs font-medium text-slate-400">Service</dt>
                      <dd className="mt-1 font-semibold text-white">{application.service.name}</dd>
                    </div>
                    <div className="sm:col-span-2">
                      <dt className="text-xs font-medium text-slate-400">Assigned at</dt>
                      <dd className="mt-1 font-semibold text-white">{latestAssignment ? formatDateTime(latestAssignment.assignedAt) : 'N/A'}</dd>
                    </div>
                  </dl>
                </div>
              </section>

              {application.submittedBy ? (
                <section className="rounded-2xl border border-white/10 bg-slate-900/70 p-5 shadow-sm flex flex-col justify-between">
                  <div>
                    <div className="flex flex-wrap items-center justify-between gap-2 border-b border-white/10 pb-3">
                      <div>
                        <p className="text-xs font-semibold uppercase tracking-[0.16em] text-sky-400">Submitting Cyber Agent</p>
                        <h4 className="mt-1 text-lg font-semibold text-white">{application.submittedBy.name}</h4>
                      </div>
                      <span className="rounded-full border border-white/10 bg-white/5 px-3 py-1 text-xs font-medium text-slate-300">
                        Agent Center
                      </span>
                    </div>
                    <dl className="mt-4 grid gap-3 text-sm sm:grid-cols-2">
                      <div>
                        <dt className="text-xs font-medium text-slate-400">Phone Number</dt>
                        <dd className="mt-1 font-semibold text-white">
                          {application.submittedBy.phone ? (
                            <a href={`tel:${application.submittedBy.phone}`} className="text-sky-400 hover:underline">
                              {application.submittedBy.phone}
                            </a>
                          ) : (
                            <span className="text-slate-400">Not provided</span>
                          )}
                        </dd>
                      </div>
                      <div>
                        <dt className="text-xs font-medium text-slate-400">Email Address</dt>
                        <dd className="mt-1 font-semibold text-white">
                          {application.submittedBy.email ? (
                            <a href={`mailto:${application.submittedBy.email}`} className="text-sky-400 hover:underline">
                              {application.submittedBy.email}
                            </a>
                          ) : (
                            <span className="text-slate-400">Not provided</span>
                          )}
                        </dd>
                      </div>
                      {application.submittedBy.district ? (
                        <div className="sm:col-span-2">
                          <dt className="text-xs font-medium text-slate-400">Center District</dt>
                          <dd className="mt-1 font-semibold text-white">{application.submittedBy.district}</dd>
                        </div>
                      ) : null}
                    </dl>
                  </div>
                </section>
              ) : null}
            </div>

            <section className="space-y-4">
              <h4 className="text-lg font-semibold text-white">Submitted Field Values</h4>
              {sections.length === 0 ? <p className="text-sm text-slate-400">No field values captured.</p> : null}
              {sections.map(([sectionName, section]) => (
                <article key={sectionName} className="rounded-2xl border border-white/10 bg-slate-900/70 p-5 shadow-sm">
                  <h5 className="text-base font-semibold text-slate-100">{sectionName}</h5>

                  {section.normal.length > 0 ? (
                    <dl className="mt-3 grid gap-2 sm:grid-cols-2">
                      {section.normal.map((entry) => (
                        <div key={entry.id} className="rounded-lg border border-white/10 bg-white/5 px-3 py-2 text-sm text-slate-300">
                          <dt className="font-semibold text-slate-100">{entry.label}</dt>
                          <dd className="mt-1">{entry.value}</dd>
                        </div>
                      ))}
                    </dl>
                  ) : null}

                  {Array.from(section.tables.entries()).map(([groupKey, table]) => (
                    <div key={groupKey} className="mt-4 overflow-x-auto rounded-xl border border-white/10">
                      <table className="min-w-full divide-y divide-white/10 text-sm text-slate-200">
                        <thead className="bg-white/5 text-xs uppercase tracking-[0.08em] text-slate-300">
                          <tr>
                            <th className="px-3 py-2 text-left">Item</th>
                            {table.columns.map((column) => (
                              <th key={column} className="px-3 py-2 text-left">
                                {column}
                              </th>
                            ))}
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-white/5">
                          {table.rows.map((row) => {
                            const rowCells = table.cells.get(row) ?? new Map<string, TableCell>();

                            return (
                              <tr key={row}>
                                <td className="px-3 py-2 font-medium text-slate-100">{row}</td>
                                {table.columns.map((column) => {
                                  const cell = rowCells.get(column);
                                  return (
                                    <td key={`${row}_${column}`} className="px-3 py-2 text-slate-300">
                                      {cell?.value ?? '-'}
                                    </td>
                                  );
                                })}
                              </tr>
                            );
                          })}
                        </tbody>
                      </table>
                    </div>
                  ))}
                </article>
              ))}
            </section>
          </div>
        }
        documentsTab={
          <section className="rounded-2xl border border-white/10 bg-slate-900/70 p-5 shadow-sm">
            <h4 className="text-lg font-semibold text-white">Uploaded Documents</h4>
            {inputDocuments.length === 0 ? (
              <p className="mt-3 text-sm text-slate-400">No uploaded documents available.</p>
            ) : (
              <ul className="mt-3 space-y-2 text-sm text-slate-300">
                {inputDocuments.map((document) => (
                  <li key={document.id} className="rounded-lg border border-white/10 bg-white/5 px-3 py-2 flex flex-wrap items-center justify-between gap-2">
                    <div>
                      <p className="font-semibold text-slate-100">{document.fileName}</p>
                      <p className="mt-1 text-xs text-slate-400">
                        {document.serviceDocumentRule?.name ?? 'Unmapped'} | {(document.fileSize / (1024 * 1024)).toFixed(2)} MB | Uploaded by {document.uploadedBy.name}
                      </p>
                    </div>
                    <a href={getDocumentDownloadHref(document.id)} target="_blank" rel="noreferrer" className="rounded-lg bg-sky-500/20 px-3 py-1.5 text-xs font-semibold text-sky-300 hover:bg-sky-500/30">
                      Open document
                    </a>
                  </li>
                ))}
              </ul>
            )}
          </section>
        }
        timelineTab={
          <div className="space-y-4">
            {canUpdateApplication ? (
              <>
                <section className="rounded-2xl border border-amber-400/30 bg-slate-900/70 p-5 shadow-[0_0_15px_rgba(245,158,11,0.05)]">
                  <h4 className="text-lg font-semibold text-amber-300 flex items-center gap-2">
                    <span>🏛️ Official Government Application ID</span>
                  </h4>
                  <p className="mt-1 text-xs text-slate-400">
                    Record or update the official government reference number for this application once submitted to the official portal.
                  </p>
                  <form action={updateOfficialApplicationId} className="mt-4 flex flex-wrap gap-3 items-end">
                    <input type="hidden" name="applicationNo" value={application.applicationNo} />
                    <div className="flex-1 min-w-[240px]">
                      <label className="text-xs font-semibold uppercase tracking-[0.08em] text-slate-300 block mb-1.5">
                        Official Application / Reference ID
                      </label>
                      <input
                        type="text"
                        name="officialApplicationId"
                        defaultValue={application.officialApplicationId ?? ''}
                        placeholder="e.g. MH-2026-88776655"
                        className="w-full rounded-xl border border-amber-400/40 bg-slate-950/70 px-3.5 py-2.5 text-sm text-white outline-none font-mono placeholder:text-slate-500 focus:border-amber-400"
                      />
                    </div>
                    <button
                      type="submit"
                      className="rounded-xl bg-amber-400 px-4 py-2.5 text-sm font-semibold text-slate-950 transition hover:bg-amber-300 shadow-[0_0_10px_rgba(245,158,11,0.3)]"
                    >
                      Save Official ID
                    </button>
                  </form>
                </section>

                <section className="rounded-2xl border border-white/10 bg-slate-900/70 p-5 shadow-sm">
                  <h4 className="text-lg font-semibold text-white">Review & Update Status</h4>
                  <form action={updateProcessorApplication} className="mt-4 space-y-4" encType="multipart/form-data">
                    <input type="hidden" name="applicationNo" value={application.applicationNo} />

                    <div className="grid gap-4 sm:grid-cols-2">
                      <label className="text-xs text-slate-300">
                        <span className="mb-1 block uppercase tracking-[0.08em] font-semibold text-amber-300">Official Govt Application ID</span>
                        <input
                          type="text"
                          name="officialApplicationId"
                          defaultValue={application.officialApplicationId ?? ''}
                          placeholder="e.g. MH-2026-88776655"
                          className="w-full rounded-xl border border-amber-400/30 bg-slate-900/65 px-3 py-2.5 text-sm text-white outline-none placeholder:text-slate-500 focus:border-amber-400 font-mono"
                        />
                      </label>

                      <label className="text-xs text-slate-300">
                        <span className="mb-1 block uppercase tracking-[0.08em]">New status</span>
                        <select name="toStatus" required defaultValue="" className="w-full rounded-xl border border-white/15 bg-slate-900/65 px-3 py-2.5 text-sm text-white outline-none focus:border-emerald-300">
                          <option value="" disabled>
                            Select next status
                          </option>
                          {nextStatusOptions.map((option) => (
                            <option key={option.value} value={option.value}>
                              {option.label}
                            </option>
                          ))}
                        </select>
                      </label>
                    </div>

                    <label className="text-xs text-slate-300">
                      <span className="mb-1 block uppercase tracking-[0.08em]">Review remarks / completion note</span>
                      <textarea
                        name="remarks"
                        rows={4}
                        placeholder="Add processor review notes, correction instructions, final completion remark, or rejection reason."
                        className="w-full rounded-xl border border-white/15 bg-slate-900/65 px-3 py-2.5 text-sm text-white outline-none placeholder:text-slate-500 focus:border-emerald-300"
                      />
                    </label>

                    <section className="rounded-xl border border-dashed border-white/20 bg-white/5 p-4">
                      <p className="text-sm font-semibold text-slate-100">Final Output / Completed Document</p>
                      <p className="mt-1 text-xs text-slate-400">Upload the completed certificate or final service document before marking the application as Completed.</p>
                      {finalOutputRules.length > 0 ? (
                        <div className="mt-3 space-y-3">
                          {finalOutputRules.map((rule) => (
                            <label key={rule.id} className="block rounded-xl border border-white/10 bg-slate-950/50 p-3 text-xs text-slate-300">
                              <span className="mb-1 block text-sm font-semibold text-slate-100">
                                {rule.name}
                                {rule.isRequired ? <span className="ml-1 text-red-300">*</span> : null}
                              </span>
                              <DocumentFileInput
                                name={`final_document_${rule.id}`}
                                multiple={rule.allowMultiple}
                                accept={rule.acceptedTypes.join(',')}
                                className="w-full rounded-lg border border-white/15 bg-slate-950/70 px-3 py-2 text-sm text-slate-100 file:mr-3 file:rounded-md file:border-0 file:bg-emerald-400 file:px-3 file:py-1.5 file:text-xs file:font-semibold file:text-slate-950 hover:file:bg-emerald-300"
                              />
                              <p className="mt-1 text-[11px] text-slate-400">
                                Accepted: {rule.acceptedTypes.join(', ')} | Max size: {MAX_UPLOAD_SIZE_MB}MB
                                {rule.allowMultiple ? ' | Multiple files allowed' : ' | Single file'}
                                {rule.maxFiles ? ` | Max files: ${rule.maxFiles}` : ''}
                              </p>
                            </label>
                          ))}
                        </div>
                      ) : (
                        <label className="mt-3 block rounded-xl border border-white/10 bg-slate-950/50 p-3 text-xs text-slate-300">
                          <span className="mb-1 block text-sm font-semibold text-slate-100">Final output file</span>
                          <DocumentFileInput
                            name="final_document_generic"
                            multiple
                            accept="application/pdf,image/jpeg,image/png"
                            className="w-full rounded-lg border border-white/15 bg-slate-950/70 px-3 py-2 text-sm text-slate-100 file:mr-3 file:rounded-md file:border-0 file:bg-emerald-400 file:px-3 file:py-1.5 file:text-xs file:font-semibold file:text-slate-950 hover:file:bg-emerald-300"
                          />
                          <p className="mt-1 text-[11px] text-slate-400">Accepted: application/pdf, image/jpeg, image/png | Max size: {MAX_UPLOAD_SIZE_MB}MB</p>
                        </label>
                      )}
                    </section>

                    <button type="submit" className="rounded-xl bg-emerald-400 px-4 py-2.5 text-sm font-semibold text-slate-950 transition hover:bg-emerald-300">
                      Update Application
                    </button>
                  </form>
                </section>
              </>
            ) : null}

            <section className="rounded-2xl border border-white/10 bg-slate-900/70 p-5 shadow-sm">
              <h4 className="text-lg font-semibold text-white">Status Timeline</h4>
              {application.statusLogs.length === 0 ? (
                <p className="mt-3 text-sm text-slate-400">No status timeline entries yet.</p>
              ) : (
                <ul className="mt-3 space-y-2 text-sm text-slate-300">
                  {application.statusLogs.map((log) => (
                    <li key={log.id} className="rounded-lg border border-white/10 bg-white/5 px-3 py-2">
                      <p className="font-semibold text-slate-100">{APPLICATION_STATUS_LABELS[log.toStatus]}</p>
                      <p className="text-xs text-slate-400">
                        By {log.changedBy.name} ({log.changedBy.role.replace(/_/g, ' ')}) on {new Date(log.createdAt).toLocaleString()}
                      </p>
                      {log.note ? <p className="mt-1 text-slate-200">{log.note}</p> : null}
                    </li>
                  ))}
                </ul>
              )}
            </section>
          </div>
        }
      />
    </section>
  );
}
