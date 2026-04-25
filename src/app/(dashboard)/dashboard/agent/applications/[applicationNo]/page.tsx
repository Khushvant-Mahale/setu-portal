import { notFound, redirect } from 'next/navigation';
import Link from 'next/link';
import { ApplicationStateBreakdown } from '@/components/dashboard/agent/application-state-badges';
import { getCurrentUser } from '@/lib/auth';
import { APPLICATION_STATUS_LABELS } from '@/lib/application-status';
import { getDocumentDownloadHref } from '@/lib/document-access';
import { getCyberAgentApplicationDetail } from '@/lib/cyber-agent';
import { formatSubmittedFieldValue, getFieldSection, parseFieldValidation } from '@/lib/dynamic-service';

type TableCell = {
  column: string;
  row: string;
  label: string;
  value: string;
};

type DetailsPageProps = {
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

export default async function CyberAgentApplicationDetailsPage({ params }: DetailsPageProps) {
  const { applicationNo } = await params;
  const user = await getCurrentUser();

  if (!user || user.role !== 'CYBER_AGENT') {
    redirect('/login');
  }

  const application = await getCyberAgentApplicationDetail(user.id, applicationNo);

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
  const finalOutputDocuments = application.documents.filter((document) => document.isFinalOutput);

  const documentsByRule = application.documents.reduce((map, document) => {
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
        <p className="text-xs uppercase tracking-[0.16em] text-sky-300">Application Details</p>
        <h3 className="mt-2 text-2xl font-semibold text-white">{application.applicationNo}</h3>
        <div className="mt-3">
          <ApplicationStateBreakdown status={application.currentStatus} hasActiveAssignment={application.assignments.length > 0} />
        </div>
        <div className="mt-4 flex flex-wrap gap-2">
          <Link
            href="/dashboard/agent/applications"
            className="rounded-lg border border-white/15 px-3 py-1.5 text-xs font-semibold text-slate-100 transition hover:bg-white/10"
          >
            Back to My Applications
          </Link>
          {application.currentStatus === 'DRAFT' ? (
            <Link
              href={`/dashboard/agent/new?applicationNo=${application.applicationNo}`}
              className="rounded-lg bg-sky-500 px-3 py-1.5 text-xs font-semibold text-slate-950 transition hover:bg-sky-400"
            >
              Continue Draft
            </Link>
          ) : null}
          {application.currentStatus === 'NEED_CORRECTION' ? (
            <Link
              href={`/dashboard/agent/new?applicationNo=${application.applicationNo}`}
              className="rounded-lg bg-amber-400 px-3 py-1.5 text-xs font-semibold text-slate-950 transition hover:bg-amber-300"
            >
              Correct & Resubmit
            </Link>
          ) : null}
        </div>
      </header>

      {application.currentStatus === 'COMPLETED' ? (
        <section className="rounded-2xl border border-emerald-300/70 bg-emerald-50 p-4 text-emerald-950">
          <p className="text-xs uppercase tracking-[0.12em] text-emerald-700">Completed Output</p>
          <p className="mt-2 text-sm text-emerald-900">
            <span className="font-semibold text-emerald-950">Current state:</span> Completed
          </p>
          {finalOutputDocuments.length > 0 ? (
            <ul className="mt-3 space-y-2 text-sm">
              {finalOutputDocuments.map((document) => (
                <li key={document.id} className="rounded-lg border border-emerald-200 bg-emerald-100 px-3 py-2">
                  <p className="font-semibold text-emerald-950">{document.fileName}</p>
                  <p className="mt-1 text-xs text-emerald-800">
                    {document.serviceDocumentRule?.name ?? 'Final output'} | Uploaded on {formatDateTime(document.createdAt)}
                  </p>
                  <a href={getDocumentDownloadHref(document.id)} target="_blank" rel="noreferrer" className="mt-1 inline-flex text-xs font-semibold text-emerald-800 hover:text-emerald-950">
                    Open completed document
                  </a>
                </li>
              ))}
            </ul>
          ) : (
            <p className="mt-2 text-sm text-emerald-900">This application has been completed.</p>
          )}
        </section>
      ) : application.correctionRemark ? (
        <section className="rounded-2xl border border-amber-300/70 bg-amber-50 p-4 text-amber-950">
          <p className="text-xs uppercase tracking-[0.12em] text-amber-700">Latest Processor Query</p>
          <p className="mt-2 text-sm text-amber-900">{application.correctionRemark}</p>
          <p className="mt-2 text-xs text-amber-800">
            {application.correctionRequestedAt ? `Requested on ${formatDateTime(application.correctionRequestedAt)}` : 'Correction requested'}
            {application.correctionRespondedAt ? ` | Resubmitted on ${formatDateTime(application.correctionRespondedAt)}` : ''}
          </p>
        </section>
      ) : null}

      <div className="grid gap-4 lg:grid-cols-2">
        <section className="rounded-2xl border border-white/10 bg-slate-900/70 p-5">
          <h4 className="text-lg font-semibold text-white">Customer Information</h4>
          <dl className="mt-3 space-y-2 text-sm text-slate-300">
            <div>
              <dt className="text-slate-400">Name</dt>
              <dd>{application.applicant.name}</dd>
            </div>
            <div>
              <dt className="text-slate-400">Mobile</dt>
              <dd>{application.applicant.phone ?? 'N/A'}</dd>
            </div>
            <div>
              <dt className="text-slate-400">Service</dt>
              <dd>{application.service.name}</dd>
            </div>
          </dl>
        </section>

        <section className="rounded-2xl border border-white/10 bg-slate-900/70 p-5" id="documents">
          <h4 className="text-lg font-semibold text-white">Uploaded Documents</h4>
          {application.documents.length === 0 ? (
            <p className="mt-3 text-sm text-slate-400">No documents uploaded yet.</p>
          ) : (
            <ul className="mt-3 space-y-2 text-sm text-slate-300">
              {application.documents.map((document) => (
                <li key={document.id} className="rounded-lg border border-white/10 bg-white/5 px-3 py-2">
                  <p className="font-semibold text-slate-100">{document.fileName}</p>
                  <p className="mt-1 text-xs text-slate-400">
                    {document.serviceDocumentRule?.name ?? (document.isFinalOutput ? 'Final output document' : 'Unmapped document')} | {(document.fileSize / (1024 * 1024)).toFixed(2)} MB | Uploaded by {document.uploadedBy.name}
                  </p>
                  <p className="mt-1 text-xs text-slate-400">Uploaded at {formatDateTime(document.createdAt)}</p>
                  <a href={getDocumentDownloadHref(document.id)} target="_blank" rel="noreferrer" className="mt-2 inline-flex text-xs font-semibold text-sky-300 hover:text-sky-200">
                    Open document
                  </a>
                </li>
              ))}
            </ul>
          )}
        </section>
      </div>

      <section className="space-y-4">
        <h4 className="text-lg font-semibold text-white">Submitted Field Values</h4>
        {sections.length === 0 ? <p className="text-sm text-slate-400">No field values captured.</p> : null}
        {sections.map(([sectionName, section]) => (
          <article key={sectionName} className="rounded-2xl border border-white/10 bg-slate-900/70 p-5">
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

      <section className="rounded-2xl border border-white/10 bg-slate-900/70 p-5">
        <h4 className="text-lg font-semibold text-white">Document Checklist</h4>
        {application.service.documents.length === 0 ? (
          <p className="mt-3 text-sm text-slate-400">No document rules configured for this service.</p>
        ) : (
          <ul className="mt-3 space-y-2 text-sm text-slate-300">
            {application.service.documents.map((rule) => {
              const uploadedDocuments = documentsByRule.get(rule.id) ?? [];

              return (
                <li key={rule.id} className="rounded-lg border border-white/10 bg-white/5 px-3 py-2">
                  <p className="font-semibold text-slate-100">{rule.name}</p>
                  <p className="mt-1 text-xs text-slate-400">{rule.isRequired ? 'Required' : 'Optional'}</p>
                  {uploadedDocuments.length > 0 ? (
                    <ul className="mt-1 space-y-1 text-sm text-slate-300">
                      {uploadedDocuments.map((document) => (
                        <li key={document.id}>
                          Uploaded: <a href={getDocumentDownloadHref(document.id)} target="_blank" rel="noreferrer" className="text-sky-300 hover:text-sky-200">{document.fileName}</a>
                        </li>
                      ))}
                    </ul>
                  ) : (
                    <p className="mt-1 text-sm text-amber-200">Not uploaded yet.</p>
                  )}
                </li>
              );
            })}
            {finalOutputDocuments.length > 0 ? (
              <li className="rounded-lg border border-emerald-300/70 bg-emerald-50 px-3 py-2">
                <p className="font-semibold text-emerald-900">Completed Output</p>
                <p className="mt-1 text-xs text-emerald-700">Generated by processor</p>
                <ul className="mt-1 space-y-1 text-sm text-emerald-900">
                  {finalOutputDocuments.map((document) => (
                    <li key={document.id}>
                      Available: <a href={getDocumentDownloadHref(document.id)} target="_blank" rel="noreferrer" className="text-emerald-800 hover:text-emerald-950">{document.fileName}</a>
                    </li>
                  ))}
                </ul>
              </li>
            ) : null}
          </ul>
        )}
      </section>

      <section className="rounded-2xl border border-white/10 bg-slate-900/70 p-5">
        <h4 className="text-lg font-semibold text-white">Status Timeline & Remarks</h4>
        {application.statusLogs.length === 0 ? (
          <p className="mt-3 text-sm text-slate-400">No status history yet.</p>
        ) : (
          <ul className="mt-3 space-y-2 text-sm text-slate-300">
            {application.statusLogs.map((log) => (
              <li key={log.id} className="rounded-lg border border-white/10 bg-white/5 px-3 py-2">
                <p className="font-semibold text-slate-100">{APPLICATION_STATUS_LABELS[log.toStatus]}</p>
                <p className="text-xs text-slate-400">By {log.changedBy.name} on {new Date(log.createdAt).toLocaleString()}</p>
                {log.note ? <p className="mt-1">{log.note}</p> : null}
              </li>
            ))}
          </ul>
        )}
      </section>
    </section>
  );
}
