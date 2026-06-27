import Link from 'next/link';
import { notFound, redirect } from 'next/navigation';
import { ApplicationStateBreakdown } from '@/components/dashboard/agent/application-state-badges';
import { ApplicationDetailsTabbedLayout } from '@/components/dashboard/application-details-tabbed-layout';
import { OfficialApplicationIdBadge } from '@/components/dashboard/official-application-id-badge';
import { APPLICATION_STATUS_LABELS } from '@/lib/application-status';
import { getAdminApplicationDetail } from '@/lib/admin';
import { getCurrentUser } from '@/lib/auth';
import { getDocumentDownloadHref } from '@/lib/document-access';
import { formatSubmittedFieldValue, getFieldSection, parseFieldValidation } from '@/lib/dynamic-service';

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
};

function formatDateTime(date: Date) {
  return new Intl.DateTimeFormat('en-IN', {
    dateStyle: 'medium',
    timeStyle: 'short',
  }).format(date);
}

export default async function AdminApplicationDetailPage({ params }: AdminApplicationDetailPageProps) {
  const currentUser = await getCurrentUser();

  if (!currentUser || currentUser.role !== 'ADMIN') {
    redirect('/login');
  }

  const { applicationNo } = await params;
  const application = await getAdminApplicationDetail(applicationNo);

  if (!application) {
    notFound();
  }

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
      <header className="rounded-2xl border border-white/10 bg-white/5 p-5">
        <div className="mt-2 flex flex-wrap items-center gap-3">
          <h3 className="text-2xl font-semibold text-white">{application.applicationNo}</h3>
          <OfficialApplicationIdBadge officialApplicationId={application.officialApplicationId} size="lg" />
        </div>
        <div className="mt-3">
          <ApplicationStateBreakdown status={application.currentStatus} hasActiveAssignment={hasActiveAssignment} />
        </div>
        <div className="mt-4 flex flex-wrap gap-2">
          <Link
            href="/dashboard/admin/applications"
            className="rounded-lg border border-white/15 px-3 py-1.5 text-xs font-semibold text-slate-100 transition hover:bg-white/10"
          >
            Back to Applications
          </Link>
        </div>
      </header>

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
                  <a href={getDocumentDownloadHref(document.id)} target="_blank" rel="noreferrer" className="mt-2 inline-flex rounded-lg bg-emerald-700 px-3 py-1.5 text-xs font-semibold text-white hover:bg-emerald-800">
                    Download final document
                  </a>
                </li>
              ))}
            </ul>
          ) : (
            <p className="mt-2 text-sm text-emerald-900">The application is completed, but no final document is attached yet.</p>
          )}
        </section>
      ) : null}

      {application.correctionRemark ? (
        <section className="rounded-2xl border border-cyan-300/70 bg-cyan-50 p-4 text-cyan-950">
          <p className="text-xs uppercase tracking-[0.12em] text-cyan-700">Correction Cycle</p>
          <p className="mt-2 text-sm text-cyan-900">
            <span className="font-semibold text-cyan-950">Processor query:</span> {application.correctionRemark}
          </p>
          <p className="mt-2 text-xs text-cyan-800">
            {application.correctionRequestedAt ? `Correction requested on ${formatDateTime(application.correctionRequestedAt)}` : 'Correction requested'}
            {application.correctionRespondedAt ? ` | Resubmitted on ${formatDateTime(application.correctionRespondedAt)}` : ''}
          </p>
        </section>
      ) : null}

      <ApplicationDetailsTabbedLayout
        formFieldsTab={
          <div className="space-y-4">
            <div className="grid gap-4 lg:grid-cols-3">
              <section className="rounded-2xl border border-white/10 bg-slate-900/70 p-5 shadow-sm">
                <h4 className="text-lg font-semibold text-white">Applicant Information</h4>
                <dl className="mt-3 space-y-2 text-sm text-slate-300">
                  <div>
                    <dt className="text-slate-400">Name</dt>
                    <dd className="font-semibold text-white">{application.applicant.name}</dd>
                  </div>
                  <div>
                    <dt className="text-slate-400">Mobile</dt>
                    <dd className="font-semibold text-white">{application.applicant.phone ?? 'N/A'}</dd>
                  </div>
                  <div>
                    <dt className="text-slate-400">Email</dt>
                    <dd className="break-all font-semibold text-white">{application.applicant.email}</dd>
                  </div>
                </dl>
              </section>

              <section className="rounded-2xl border border-white/10 bg-slate-900/70 p-5 shadow-sm">
                <h4 className="text-lg font-semibold text-white">Submission Information</h4>
                <dl className="mt-3 space-y-2 text-sm text-slate-300">
                  <div>
                    <dt className="text-slate-400">Submitted By</dt>
                    <dd className="font-semibold text-white">{application.submittedBy?.name ?? 'Citizen self-service'}</dd>
                  </div>
                  <div>
                    <dt className="text-slate-400">Submitter Mobile</dt>
                    <dd className="font-semibold text-white">{application.submittedBy?.phone ?? application.applicant.phone ?? 'N/A'}</dd>
                  </div>
                  <div>
                    <dt className="text-slate-400">Created</dt>
                    <dd className="font-semibold text-white">{formatDateTime(application.createdAt)}</dd>
                  </div>
                  <div>
                    <dt className="text-slate-400">Last Updated</dt>
                    <dd className="font-semibold text-white">{formatDateTime(application.updatedAt)}</dd>
                  </div>
                </dl>
              </section>

              <section className="rounded-2xl border border-white/10 bg-slate-900/70 p-5 shadow-sm">
                <h4 className="text-lg font-semibold text-white">Service & Assignment</h4>
                <dl className="mt-3 space-y-2 text-sm text-slate-300">
                  <div>
                    <dt className="text-slate-400">Service</dt>
                    <dd className="font-semibold text-white">{application.service.name}</dd>
                  </div>
                  <div>
                    <dt className="text-slate-400">Service Code</dt>
                    <dd className="font-semibold text-white">{application.service.code}</dd>
                  </div>
                  <div>
                    <dt className="text-slate-400">Target Processing District / अर्ज प्रक्रिया जिल्हा</dt>
                    <dd className="font-semibold text-sky-300">{application.district ?? application.submittedBy?.district ?? 'Not specified'}</dd>
                  </div>
                  <div>
                    <dt className="text-slate-400">Assigned Processor</dt>
                    <dd className="font-semibold text-white">{displayAssignment?.processor.name ?? 'Unassigned'}</dd>
                  </div>
                  <div>
                    <dt className="text-slate-400">Assigned At</dt>
                    <dd className="font-semibold text-white">{displayAssignment ? formatDateTime(displayAssignment.assignedAt) : 'N/A'}</dd>
                  </div>
                </dl>
              </section>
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
          <div className="space-y-4">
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
                          {document.serviceDocumentRule?.name ?? 'Unmapped document'} | {(document.fileSize / (1024 * 1024)).toFixed(2)} MB | Uploaded by {document.uploadedBy.name}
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

            <section className="rounded-2xl border border-white/10 bg-slate-900/70 p-5 shadow-sm">
              <h4 className="text-lg font-semibold text-white">Document Checklist</h4>
              {inputDocumentRules.length === 0 ? (
                <p className="mt-3 text-sm text-slate-400">No document rules configured for this service.</p>
              ) : (
                <ul className="mt-3 space-y-2 text-sm text-slate-300">
                  {inputDocumentRules.map((rule) => {
                    const uploadedDocuments = documentsByRule.get(rule.id) ?? [];

                    return (
                      <li key={rule.id} className="rounded-lg border border-white/10 bg-white/5 px-3 py-2">
                        <p className="font-semibold text-slate-100">{rule.name}</p>
                        <p className="mt-1 text-xs text-slate-400">{rule.isRequired ? 'Required' : 'Optional'}</p>
                        {uploadedDocuments.length > 0 ? (
                          <ul className="mt-1 space-y-1 text-sm text-slate-300">
                            {uploadedDocuments.map((document) => (
                              <li key={document.id}>
                                Uploaded:{' '}
                                <a href={getDocumentDownloadHref(document.id)} target="_blank" rel="noreferrer" className="text-sky-300 hover:text-sky-200">
                                  {document.fileName}
                                </a>
                              </li>
                            ))}
                          </ul>
                        ) : (
                          <p className="mt-1 text-sm text-amber-200">Not uploaded yet.</p>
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
          <section className="rounded-2xl border border-white/10 bg-slate-900/70 p-5 shadow-sm">
            <h4 className="text-lg font-semibold text-white">Status Timeline & Remarks</h4>
            {application.statusLogs.length === 0 ? (
              <p className="mt-3 text-sm text-slate-400">No status timeline entries yet.</p>
            ) : (
              <ul className="mt-3 space-y-2 text-sm text-slate-300">
                {application.statusLogs.map((log) => (
                  <li key={log.id} className="rounded-lg border border-white/10 bg-white/5 px-3 py-2">
                    <p className="font-semibold text-slate-100">{APPLICATION_STATUS_LABELS[log.toStatus]}</p>
                    <p className="text-xs text-slate-400">
                      By {log.changedBy.name} ({log.changedBy.role.replace(/_/g, ' ')}) on {formatDateTime(log.createdAt)}
                    </p>
                    {log.note ? <p className="mt-1 text-slate-200">{log.note}</p> : null}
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
