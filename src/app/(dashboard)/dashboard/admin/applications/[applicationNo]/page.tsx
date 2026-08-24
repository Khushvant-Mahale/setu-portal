import Link from 'next/link';
import { notFound, redirect } from 'next/navigation';
import { ApplicationStateBreakdown } from '@/components/dashboard/agent/application-state-badges';
import { ApplicationDetailsTabbedLayout } from '@/components/dashboard/application-details-tabbed-layout';
import { OfficialApplicationIdBadge } from '@/components/dashboard/official-application-id-badge';
import { AdminDeliverableReviewSection } from '@/components/dashboard/admin-deliverable-review-section';
import { APPLICATION_STATUS_LABELS } from '@/lib/application-status';
import { getAdminApplicationDetail } from '@/lib/admin';
import { getCurrentUser } from '@/lib/auth';
import { getDocumentDownloadHref } from '@/lib/document-access';
import { Download } from 'lucide-react';
import { formatSubmittedFieldValue, getFieldSection, parseFieldValidation } from '@/lib/dynamic-service';
import { updateAdminApplicationStatus } from '@/app/(dashboard)/dashboard/admin/actions';

type TableCell = {
  column: string;
  row: string;
  label: string;
  value: string;
};

type AdminApplicationDetailPageProps = {
  params: Promise<{
    applicationNo: string;
  }>;
  searchParams?: Promise<{
    error?: string;
    success?: string;
  }>;
};

const ADMIN_STATUS_OPTIONS = [
  { value: 'SUBMITTED', label: 'Submitted (Funded & Unassigned)' },
  { value: 'UNDER_REVIEW', label: 'Under Review' },
  { value: 'IN_PROCESS', label: 'In Process' },
  { value: 'NEED_CORRECTION', label: 'Need Correction (Send Back)' },
  { value: 'DELIVERED_PENDING_REVIEW', label: 'Delivered (Pending Agent Review)' },
  { value: 'COMPLETED', label: 'Completed' },
  { value: 'REJECTED', label: 'Rejected' },
];

function formatDateTime(date: Date) {
  return new Intl.DateTimeFormat('en-IN', {
    dateStyle: 'medium',
    timeStyle: 'short',
  }).format(date);
}

export default async function AdminApplicationDetailPage({ params, searchParams }: AdminApplicationDetailPageProps) {
  const currentUser = await getCurrentUser();

  if (!currentUser || currentUser.role !== 'ADMIN') {
    redirect('/login');
  }

  const { applicationNo } = await params;
  const application = await getAdminApplicationDetail(applicationNo);

  if (!application) {
    notFound();
  }

  const resolvedSearchParams = await searchParams;
  const errorMsg = resolvedSearchParams?.error;
  const successMsg = resolvedSearchParams?.success;

  const activeAssignment = application.assignments.find((assignment) => assignment.isActive);
  const latestAssignment = application.assignments[0];
  const displayAssignment = activeAssignment ?? latestAssignment;
  const hasActiveAssignment = Boolean(activeAssignment);
  const finalOutputDocuments = application.documents.filter((document) => document.isFinalOutput);
  const inputDocuments = application.documents.filter((document) => !document.isFinalOutput);
  const inputDocumentRules = application.service.documents.filter((rule) => rule.category !== 'FINAL_OUTPUT');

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
  const documentsByRule = inputDocuments.reduce((map, document) => {
    const key = document.serviceDocumentRuleId;
    if (!key) {
      return map;
    }

    const existing = map.get(key) ?? [];
    existing.push(document);
    map.set(key, existing);
    return map;
  }, new Map<string, (typeof application.documents)[number][]>());

  return (
    <section className="space-y-5">
      <header className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
        <div className="mt-2 flex flex-wrap items-center gap-3">
          <h3 className="text-2xl font-semibold text-slate-950">{application.applicationNo}</h3>
          <OfficialApplicationIdBadge officialApplicationId={application.officialApplicationId} size="lg" />
        </div>
        <div className="mt-3">
          <ApplicationStateBreakdown status={application.currentStatus} hasActiveAssignment={hasActiveAssignment} />
        </div>
        <div className="mt-4 flex flex-wrap gap-2">
          <Link
            href="/dashboard/admin/applications"
            className="rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-xs font-semibold text-slate-700 transition hover:bg-slate-50"
          >
            Back to Applications
          </Link>
        </div>
      </header>

      {errorMsg && (
        <div className="rounded-xl border border-rose-300/40 bg-rose-500/10 px-4 py-3 text-sm text-rose-200">
          ⚠️ {errorMsg}
        </div>
      )}

      {successMsg && (
        <div className="rounded-xl border border-emerald-300/40 bg-emerald-500/10 px-4 py-3 text-sm text-emerald-200">
          ✅ {successMsg}
        </div>
      )}

      {application.currentStatus === 'COMPLETED' ? (
        <section className="rounded-2xl border border-emerald-300/70 bg-emerald-50 p-4 text-emerald-950">
          <p className="text-xs uppercase tracking-[0.12em] text-emerald-700">Final Document Ready</p>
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
                  <div className="mt-2 flex flex-wrap items-center gap-2">
                    <a href={getDocumentDownloadHref(document.id)} target="_blank" rel="noreferrer" className="inline-flex rounded-lg bg-emerald-700 px-3 py-1.5 text-xs font-semibold text-white hover:bg-emerald-800">
                      Open document
                    </a>
                    <a
                      href={getDocumentDownloadHref(document.id, true)}
                      download={document.fileName}
                      className="inline-flex items-center gap-1.5 rounded-lg bg-emerald-900 px-3 py-1.5 text-xs font-bold text-white hover:bg-black shadow-xs transition"
                    >
                      <Download className="h-3.5 w-3.5" />
                      Download
                    </a>
                  </div>
                </li>
              ))}
            </ul>
          ) : (
            <p className="mt-2 text-sm text-emerald-900">The application is completed, but no final document is attached yet.</p>
          )}
        </section>
      ) : null}

      {application.correctionRemark ? (
        <section className="rounded-2xl border border-amber-300/70 bg-amber-50 p-4 text-amber-950 shadow-[0_0_15px_rgba(245,158,11,0.05)]">
          <p className="text-xs uppercase tracking-[0.12em] text-amber-700 font-bold">Latest Processor Query</p>
          <p className="mt-2 text-sm text-amber-900 font-medium">{application.correctionRemark}</p>
          <p className="mt-2 text-xs text-amber-800">
            {application.correctionRequestedAt ? `Requested on ${formatDateTime(application.correctionRequestedAt)}` : 'Correction requested'}
            {application.correctionRespondedAt ? ` | Resubmitted on ${formatDateTime(application.correctionRespondedAt)}` : ''}
          </p>
        </section>
      ) : null}

      {application.currentStatus !== 'COMPLETED' && finalOutputDocuments.length > 0 ? (
        <AdminDeliverableReviewSection documents={finalOutputDocuments} />
      ) : null}

      {/* Admin Controls Panel */}
      <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm space-y-4">
        <div>
          <h4 className="text-lg font-semibold text-slate-950 flex items-center gap-2">
            <span>🛡️</span> Admin Controls: Update Status & Reference ID
          </h4>
          <p className="text-xs text-slate-500 mt-1">
            As an Administrator, you can override the application status, update the Official Government ID, and upload final output files.
          </p>
        </div>

        <form action={updateAdminApplicationStatus} className="space-y-4">
          <input type="hidden" name="applicationNo" value={application.applicationNo} />

          <div className="grid gap-4 sm:grid-cols-2">
            <label className="text-xs text-slate-700 font-medium">
              <span className="mb-1 block uppercase tracking-[0.08em] font-semibold text-amber-800">Official Govt Application ID</span>
              <input
                type="text"
                name="officialApplicationId"
                defaultValue={application.officialApplicationId ?? ''}
                placeholder="e.g. MH-2026-88776655"
                className="w-full rounded-xl border border-amber-300 bg-white px-3 py-2.5 text-sm text-slate-900 outline-none placeholder:text-slate-400 focus:border-amber-500 font-mono"
              />
            </label>

            <label className="text-xs text-slate-700 font-medium">
              <span className="mb-1 block uppercase tracking-[0.08em] font-semibold text-slate-700">New Status</span>
              <select name="toStatus" required defaultValue={application.currentStatus} className="w-full rounded-xl border border-slate-300 bg-white px-3 py-2.5 text-sm text-slate-900 outline-none focus:border-emerald-500">
                {ADMIN_STATUS_OPTIONS.map((option) => (
                  <option key={option.value} value={option.value}>
                    {option.label}
                  </option>
                ))}
              </select>
            </label>
          </div>

          <label className="text-xs text-slate-700 block font-medium">
            <span className="mb-1 block uppercase tracking-[0.08em] font-semibold text-slate-700">Remarks / Correction Note / Rejection Reason</span>
            <textarea
              name="remarks"
              rows={3}
              placeholder="Provide comments for the change. Required when choosing Need Correction or Rejected."
              className="w-full rounded-xl border border-slate-300 bg-white px-3 py-2.5 text-sm text-slate-900 outline-none placeholder:text-slate-400 focus:border-emerald-500"
            />
          </label>

          {/* Final completed documents section */}
          {application.service.documents.filter((d) => d.category === 'FINAL_OUTPUT').length > 0 && (
            <section className="rounded-xl border border-dashed border-slate-200 bg-slate-50 p-4 space-y-3">
              <p className="text-sm font-semibold text-slate-900">Upload Final Completed Document(s)</p>
              <p className="text-xs text-slate-500">If marking the application completed, you can attach the final documents below.</p>
              {application.service.documents.filter((d) => d.category === 'FINAL_OUTPUT').map((rule) => (
                <label key={rule.id} className="block rounded-xl border border-slate-200 bg-white p-3 text-xs text-slate-700">
                  <span className="mb-1 block text-sm font-semibold text-slate-900">
                    {rule.name}
                    {rule.isRequired ? <span className="ml-1 text-red-655 font-bold">*</span> : null}
                  </span>
                  <input
                    type="file"
                    name={`final_document_${rule.id}`}
                    multiple={rule.allowMultiple}
                    accept={rule.acceptedTypes.join(',')}
                    className="w-full rounded-lg border border-slate-200 bg-slate-50 px-3 py-2 text-sm text-slate-700 file:mr-3 file:rounded-md file:border-0 file:bg-emerald-50 file:px-3 file:py-1.5 file:text-xs file:font-semibold file:text-emerald-800 hover:file:bg-emerald-100 border border-slate-200"
                  />
                </label>
              ))}
            </section>
          )}

          <button type="submit" className="w-full rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-semibold py-3 text-sm transition-all duration-300">
            Submit Admin Update
          </button>
        </form>
      </section>

      <ApplicationDetailsTabbedLayout
        formFieldsTab={
          <div className="space-y-4">
            <div className="grid gap-4 lg:grid-cols-3">
              <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
                <h4 className="text-lg font-semibold text-slate-950">Applicant Information</h4>
                <dl className="mt-3 space-y-2 text-sm text-slate-700">
                  <div>
                    <dt className="text-slate-500">Name</dt>
                    <dd className="font-semibold text-slate-900">{application.applicant.name}</dd>
                  </div>
                  <div>
                    <dt className="text-slate-500">Mobile</dt>
                    <dd className="font-semibold text-slate-900">{application.applicant.phone ?? 'N/A'}</dd>
                  </div>
                  <div>
                    <dt className="text-slate-500">Email</dt>
                    <dd className="break-all font-semibold text-slate-900">{application.applicant.email}</dd>
                  </div>
                </dl>
              </section>

              <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
                <h4 className="text-lg font-semibold text-slate-950">Submission Information</h4>
                <dl className="mt-3 space-y-2 text-sm text-slate-700">
                  <div>
                    <dt className="text-slate-500">Submitted By</dt>
                    <dd className="font-semibold text-slate-900">{application.submittedBy?.name ?? 'Citizen self-service'}</dd>
                  </div>
                  <div>
                    <dt className="text-slate-500">Submitter Mobile</dt>
                    <dd className="font-semibold text-slate-900">{application.submittedBy?.phone ?? application.applicant.phone ?? 'N/A'}</dd>
                  </div>
                  <div>
                    <dt className="text-slate-500">Created</dt>
                    <dd className="font-semibold text-slate-900">{formatDateTime(application.createdAt)}</dd>
                  </div>
                  <div>
                    <dt className="text-slate-500">Last Updated</dt>
                    <dd className="font-semibold text-slate-900">{formatDateTime(application.updatedAt)}</dd>
                  </div>
                </dl>
              </section>

              <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
                <h4 className="text-lg font-semibold text-slate-950">Service & Assignment</h4>
                <dl className="mt-3 space-y-2 text-sm text-slate-700">
                  <div>
                    <dt className="text-slate-500">Service</dt>
                    <dd className="font-semibold text-slate-900">{application.service.name}</dd>
                  </div>
                  <div>
                    <dt className="text-slate-500">Service Code</dt>
                    <dd className="font-semibold text-slate-900">{application.service.code}</dd>
                  </div>
                  <div>
                    <dt className="text-slate-500">Target Processing District / अर्ज प्रक्रिया जिल्हा</dt>
                    <dd className="font-semibold text-blue-900">{application.district ?? application.submittedBy?.district ?? 'Not specified'}</dd>
                  </div>
                  <div>
                    <dt className="text-slate-500">Assigned Processor</dt>
                    <dd className="font-semibold text-slate-900">{displayAssignment?.processor.name ?? 'Unassigned'}</dd>
                  </div>
                  <div>
                    <dt className="text-slate-500">Assigned At</dt>
                    <dd className="font-semibold text-slate-900">{displayAssignment ? formatDateTime(displayAssignment.assignedAt) : 'N/A'}</dd>
                  </div>
                </dl>
              </section>
            </div>

            <section className="space-y-4">
              <h4 className="text-lg font-semibold text-slate-950">Submitted Field Values</h4>
              {sections.length === 0 ? <p className="text-sm text-slate-505">No field values captured.</p> : null}
              {sections.map(([sectionName, section]) => (
                <article key={sectionName} className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
                  <h5 className="text-base font-semibold text-slate-900">{sectionName}</h5>

                  {section.normal.length > 0 ? (
                    <dl className="mt-3 grid gap-2 sm:grid-cols-2">
                      {section.normal.map((entry) => (
                        <div key={entry.id} className="rounded-lg border border-slate-200 bg-slate-50 px-3 py-2 text-sm text-slate-700">
                          <dt className="font-semibold text-slate-900">{entry.label}</dt>
                          <dd className="mt-1">{entry.value}</dd>
                        </div>
                      ))}
                    </dl>
                  ) : null}

                  {Array.from(section.tables.entries()).map(([groupKey, table]) => (
                    <div key={groupKey} className="mt-4 overflow-x-auto rounded-xl border border-slate-200">
                      <table className="min-w-full divide-y divide-slate-200 text-sm text-slate-700">
                        <thead className="bg-slate-50 text-xs uppercase tracking-[0.08em] text-slate-600">
                          <tr>
                            <th className="px-3 py-2 text-left">Item</th>
                            {table.columns.map((column) => (
                              <th key={column} className="px-3 py-2 text-left">
                                {column}
                              </th>
                            ))}
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-slate-100">
                          {table.rows.map((row) => {
                            const rowCells = table.cells.get(row) ?? new Map<string, TableCell>();

                            return (
                              <tr key={row}>
                                <td className="px-3 py-2 font-medium text-slate-900">{row}</td>
                                {table.columns.map((column) => {
                                  const cell = rowCells.get(column);
                                  return (
                                    <td key={`${row}_${column}`} className="px-3 py-2 text-slate-800">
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
          <div className="space-y-4">
            <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
              <h4 className="text-lg font-semibold text-slate-950">Uploaded Documents</h4>
              {inputDocuments.length === 0 ? (
                <p className="mt-3 text-sm text-slate-500">No uploaded documents available.</p>
              ) : (
                <ul className="mt-3 space-y-2 text-sm text-slate-700">
                  {inputDocuments.map((document) => (
                    <li key={document.id} className="rounded-lg border border-slate-200 bg-slate-50 px-3 py-2 flex flex-wrap items-center justify-between gap-2">
                      <div>
                        <p className="font-semibold text-slate-900">{document.fileName}</p>
                        <p className="mt-1 text-xs text-slate-500">
                          {document.serviceDocumentRule?.name ?? 'Unmapped document'} | {(document.fileSize / (1024 * 1024)).toFixed(2)} MB | Uploaded by {document.uploadedBy.name}
                        </p>
                      </div>
                      <div className="flex items-center gap-2">
                        <a href={getDocumentDownloadHref(document.id)} target="_blank" rel="noreferrer" className="rounded-lg bg-sky-50 px-3 py-1.5 text-xs font-semibold text-sky-700 hover:bg-sky-100 border border-sky-200">
                          Open document
                        </a>
                        <a
                          href={getDocumentDownloadHref(document.id, true)}
                          download={document.fileName}
                          className="flex items-center gap-1.5 rounded-lg bg-blue-600 px-3 py-1.5 text-xs font-bold text-white hover:bg-blue-700 shadow-xs transition"
                        >
                          <Download className="h-3.5 w-3.5" />
                          <span>Download</span>
                        </a>
                      </div>
                    </li>
                  ))}
                </ul>
              )}
            </section>

            <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
              <h4 className="text-lg font-semibold text-slate-950">Document Checklist</h4>
              {inputDocumentRules.length === 0 ? (
                <p className="mt-3 text-sm text-slate-500">No document rules configured for this service.</p>
              ) : (
                <ul className="mt-3 space-y-2 text-sm text-slate-700">
                  {inputDocumentRules.map((rule) => {
                    const uploadedDocuments = documentsByRule.get(rule.id) ?? [];

                    return (
                      <li key={rule.id} className="rounded-lg border border-slate-200 bg-slate-50 px-3 py-2">
                        <p className="font-semibold text-slate-900">{rule.name}</p>
                        <p className="mt-1 text-xs text-slate-500">{rule.isRequired ? 'Required' : 'Optional'}</p>
                        {uploadedDocuments.length > 0 ? (
                          <ul className="mt-1 space-y-1 text-sm text-slate-700">
                            {uploadedDocuments.map((document) => (
                              <li key={document.id} className="flex items-center gap-2">
                                <span>Uploaded:</span>
                                <a href={getDocumentDownloadHref(document.id)} target="_blank" rel="noreferrer" className="text-sky-600 hover:text-sky-700 font-semibold">
                                  {document.fileName}
                                </a>
                                <a
                                  href={getDocumentDownloadHref(document.id, true)}
                                  download={document.fileName}
                                  className="inline-flex items-center gap-1 rounded bg-blue-50 px-2 py-0.5 text-[11px] font-bold text-blue-700 hover:bg-blue-100 border border-blue-200"
                                >
                                  <Download className="h-3 w-3" />
                                  Download
                                </a>
                              </li>
                            ))}
                          </ul>
                        ) : (
                          <p className="mt-1 text-sm text-amber-600 font-semibold">Not uploaded yet.</p>
                        )}
                      </li>
                    );
                  })}
                </ul>
              )}
            </section>
          </div>
        }
        timelineTab={
          <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
            <h4 className="text-lg font-semibold text-slate-950">Status Timeline & Remarks</h4>
            {application.statusLogs.length === 0 ? (
              <p className="mt-3 text-sm text-slate-500">No status timeline entries yet.</p>
            ) : (
              <ul className="mt-3 space-y-2 text-sm text-slate-700">
                {application.statusLogs.map((log) => (
                  <li key={log.id} className="rounded-lg border border-slate-200 bg-slate-50 px-3 py-2">
                    <p className="font-semibold text-slate-900">{APPLICATION_STATUS_LABELS[log.toStatus]}</p>
                    <p className="text-xs text-slate-505">
                      By {log.changedBy.name} ({log.changedBy.role.replace(/_/g, ' ')}) on {formatDateTime(log.createdAt)}
                    </p>
                    {log.note ? <p className="mt-1 text-slate-800">{log.note}</p> : null}
                  </li>
                ))}
              </ul>
            )}
          </section>
        }
      />
    </section>
  );
}
