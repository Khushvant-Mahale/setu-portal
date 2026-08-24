import { notFound, redirect } from 'next/navigation';
import Link from 'next/link';
import type { ApplicationStatus } from '@prisma/client';
import { ApplicationStateBreakdown } from '@/components/dashboard/agent/application-state-badges';
import { ApplicationDetailsTabbedLayout } from '@/components/dashboard/application-details-tabbed-layout';
import { DocumentFileInput } from '@/components/dashboard/agent/document-file-input';
import { OfficialApplicationIdBadge } from '@/components/dashboard/official-application-id-badge';
import { updateProcessorApplication } from '@/app/(dashboard)/dashboard/processor/actions';
import { getCurrentUser } from '@/lib/auth';
import { APPLICATION_STATUS_LABELS } from '@/lib/application-status';
import { getDocumentDownloadHref } from '@/lib/document-access';
import { Download, Upload } from 'lucide-react';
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

  if (!user || (user.role !== 'PROCESSOR' && user.role !== 'CYBER_AGENT')) {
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
      <header className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
        <p className="text-xs uppercase tracking-[0.16em] text-emerald-700 font-bold">Processor Review</p>
        <div className="mt-2 flex flex-wrap items-center gap-3">
          <h3 className="text-2xl font-semibold text-slate-950">{application.applicationNo}</h3>
          <OfficialApplicationIdBadge officialApplicationId={application.officialApplicationId} size="lg" />
        </div>
        <div className="mt-3">
          <ApplicationStateBreakdown status={application.currentStatus} hasActiveAssignment={hasActiveAssignment} />
        </div>
        <div className="mt-4 flex flex-wrap gap-2">
          <Link
            href="/dashboard/processor/assigned"
            className="rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-xs font-semibold text-slate-700 transition hover:bg-slate-50"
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

      {canUpdateApplication ? (
        <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm space-y-4">
          <div className="flex items-center justify-between border-b border-slate-100 pb-3">
            <div>
              <h4 className="text-lg font-bold text-slate-900">Processor Review & Action Panel</h4>
              <p className="text-sm text-slate-600 font-medium mt-0.5">
                Update status, record official government reference ID, add review remarks, or upload final deliverables.
              </p>
            </div>
          </div>

          <form action={updateProcessorApplication} className="space-y-4">
            <input type="hidden" name="applicationNo" value={application.applicationNo} />

            <div className="grid gap-4 sm:grid-cols-2">
              <label className="text-sm font-bold text-slate-800 block">
                <span className="mb-1.5 block uppercase tracking-[0.08em] font-bold text-amber-800 text-xs">
                  🏛️ Official Govt Application ID
                </span>
                <input
                  type="text"
                  name="officialApplicationId"
                  defaultValue={application.officialApplicationId ?? ''}
                  placeholder="e.g. MH-2026-88776655"
                  className="w-full rounded-xl border border-amber-300 bg-white px-3.5 py-2.5 text-sm font-semibold text-slate-900 outline-none placeholder:text-slate-400 focus:border-amber-500 font-mono"
                />
              </label>

              <label className="text-sm font-bold text-slate-800 block">
                <span className="mb-1.5 block uppercase tracking-[0.08em] font-bold text-slate-800 text-xs">
                  New Status <span className="text-red-500">*</span>
                </span>
                <select
                  name="toStatus"
                  required
                  defaultValue=""
                  className="w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 text-sm font-semibold text-slate-900 outline-none focus:border-blue-600"
                >
                  <option value="" disabled className="text-slate-400">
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

            <label className="text-sm font-bold text-slate-800 block">
              <span className="mb-1.5 block uppercase tracking-[0.08em] font-bold text-slate-800 text-xs">
                Review Remarks / Correction Note
              </span>
              <textarea
                name="remarks"
                rows={3}
                placeholder="Add processor review notes, correction instructions, final completion remark, or rejection reason."
                className="w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 text-sm font-medium text-slate-900 outline-none placeholder:text-slate-400 focus:border-blue-600"
              />
            </label>

            {/* HIGHLIGHTED FINAL OUTPUT UPLOAD SECTION */}
            <div className="rounded-2xl border-2 border-emerald-500/80 bg-gradient-to-r from-emerald-50/90 via-teal-50/50 to-emerald-50/30 p-4 shadow-sm">
              <div className="flex flex-wrap items-center justify-between gap-2 mb-3">
                <div className="flex items-center gap-2.5">
                  <div className="flex h-8 w-8 items-center justify-center rounded-xl bg-emerald-600 text-white shadow-xs">
                    <Upload className="h-4 w-4" />
                  </div>
                  <div>
                    <div className="flex items-center gap-2">
                      <p className="text-sm font-bold text-emerald-950">Final Output / Completed Document</p>
                      <span className="rounded-full bg-emerald-200/90 px-2.5 py-0.5 text-[11px] font-black text-emerald-900 uppercase tracking-wide">
                        Required for Completion
                      </span>
                    </div>
                    <p className="text-xs font-semibold text-emerald-800 mt-0.5">
                      Upload the completed certificate or final service deliverable before marking as Completed.
                    </p>
                  </div>
                </div>
              </div>

              {finalOutputRules.length > 0 ? (
                <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                  {finalOutputRules.map((rule) => {
                    const formattedTypes = rule.acceptedTypes
                      .map((t) => t.split('/')[1] || t)
                      .join(', ')
                      .toUpperCase();
                    return (
                      <label key={rule.id} className="flex flex-col justify-between rounded-xl border-2 border-emerald-400/80 bg-white p-3.5 text-sm text-slate-800 shadow-sm">
                        <span className="mb-2 block text-sm font-bold text-slate-950">
                          {rule.name}
                          {rule.isRequired ? <span className="ml-1 text-red-600 font-bold">*</span> : null}
                        </span>
                        <div className="space-y-1.5">
                          <DocumentFileInput
                            name={`final_document_${rule.id}`}
                            multiple={rule.allowMultiple}
                            accept={rule.acceptedTypes.join(',')}
                            className="w-full rounded-lg border border-emerald-300 bg-emerald-50/50 px-2.5 py-1.5 text-sm text-slate-800 file:mr-2 file:rounded-md file:border-0 file:bg-emerald-600 file:px-3 file:py-1 file:text-xs file:font-bold file:text-white hover:file:bg-emerald-700 cursor-pointer"
                          />
                          <p className="text-xs text-slate-500 font-medium">
                            Formats: {formattedTypes} | Max: {MAX_UPLOAD_SIZE_MB}MB
                          </p>
                        </div>
                      </label>
                    );
                  })}
                </div>
              ) : (
                <label className="flex flex-col justify-between rounded-xl border-2 border-emerald-400/80 bg-white p-3.5 text-sm text-slate-800 max-w-lg shadow-sm">
                  <span className="mb-2 block text-sm font-bold text-slate-950">Final Output File / अखेरचा दस्तावेज</span>
                  <div className="space-y-1.5">
                    <DocumentFileInput
                      name="final_document_generic"
                      multiple
                      accept="application/pdf,image/jpeg,image/png"
                      className="w-full rounded-lg border border-emerald-300 bg-emerald-50/50 px-2.5 py-1.5 text-sm text-slate-800 file:mr-2 file:rounded-md file:border-0 file:bg-emerald-600 file:px-3 file:py-1 file:text-xs file:font-bold file:text-white hover:file:bg-emerald-700 cursor-pointer"
                    />
                    <p className="text-xs text-slate-500 font-medium">Formats: PDF, JPEG, PNG | Max: {MAX_UPLOAD_SIZE_MB}MB</p>
                  </div>
                </label>
              )}
            </div>

            <button type="submit" className="rounded-xl bg-blue-600 px-6 py-2.5 text-sm font-bold text-white transition hover:bg-blue-700 shadow-md">
              Update Application
            </button>
          </form>
        </section>
      ) : null}

      <ApplicationDetailsTabbedLayout
        formFieldsTab={
          <div className="space-y-4">
            <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
              <h4 className="text-lg font-semibold text-slate-950">Applicant Details</h4>
              <dl className="mt-3 grid gap-3 text-sm text-slate-700 sm:grid-cols-2">
                <div>
                  <dt className="text-slate-500">Applicant Name</dt>
                  <dd className="font-semibold text-slate-900">{application.applicant.name}</dd>
                </div>
                <div>
                  <dt className="text-slate-500">Mobile</dt>
                  <dd className="font-semibold text-slate-900">{application.applicant.phone ?? 'N/A'}</dd>
                </div>
                <div>
                  <dt className="text-slate-500">Service</dt>
                  <dd className="font-semibold text-slate-900">{application.service.name}</dd>
                </div>
                <div>
                  <dt className="text-slate-500">Service Speed & Type</dt>
                  <dd className="font-semibold text-amber-900">{application.paymentNotes ?? 'Regular Service 🏪'}</dd>
                </div>
                <div>
                  <dt className="text-slate-500">Sender Service Fee Charged (₹)</dt>
                  <dd className="font-bold text-emerald-700 text-base">
                    {application.amountCharged ? `₹${Number(application.amountCharged).toFixed(2)}` : '₹0.00'}
                  </dd>
                </div>
                <div>
                  <dt className="text-slate-500">Assigned at</dt>
                  <dd className="font-semibold text-slate-900">{latestAssignment ? formatDateTime(latestAssignment.assignedAt) : 'N/A'}</dd>
                </div>
                <div>
                  <dt className="text-slate-500">Target Processing District / अर्ज प्रक्रिया जिल्हा</dt>
                  <dd className="font-semibold text-blue-900">{application.district ?? application.submittedBy?.district ?? 'Not specified'}</dd>
                </div>
              </dl>
            </section>

            {application.submittedBy ? (
              <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
                <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-100 pb-3">
                  <div>
                    <p className="text-xs font-semibold uppercase tracking-[0.16em] text-[#0b3b82]">Submitting Cyber Agent</p>
                    <h4 className="mt-1 text-lg font-semibold text-slate-950">{application.submittedBy.name}</h4>
                  </div>
                  <span className="rounded-full border border-slate-200 bg-slate-50 px-3 py-1 text-xs font-medium text-slate-700">
                    Agent Center
                  </span>
                </div>
                <dl className="mt-4 grid gap-4 text-sm sm:grid-cols-2">
                  <div>
                    <dt className="text-xs font-medium text-slate-500">Phone Number</dt>
                    <dd className="mt-1 font-semibold text-slate-900">
                      {application.submittedBy.phone ? (
                        <a href={`tel:${application.submittedBy.phone}`} className="text-[#0b3b82] hover:underline">
                          {application.submittedBy.phone}
                        </a>
                      ) : (
                        <span className="text-slate-500">Not provided</span>
                      )}
                    </dd>
                  </div>
                  <div>
                    <dt className="text-xs font-medium text-slate-500">Email Address</dt>
                    <dd className="mt-1 font-semibold text-slate-900">
                      {application.submittedBy.email ? (
                        <a href={`mailto:${application.submittedBy.email}`} className="text-[#0b3b82] hover:underline">
                          {application.submittedBy.email}
                        </a>
                      ) : (
                        <span className="text-slate-500">Not provided</span>
                      )}
                    </dd>
                  </div>
                  {application.submittedBy.district ? (
                    <div className="sm:col-span-2">
                      <dt className="text-xs font-medium text-slate-500">Center District</dt>
                      <dd className="mt-1 font-semibold text-slate-900">{application.submittedBy.district}</dd>
                    </div>
                  ) : null}
                </dl>
              </section>
            ) : null}

            <section className="space-y-4">
              <h4 className="text-lg font-semibold text-slate-950">Submitted Field Values</h4>
              {sections.length === 0 ? <p className="text-sm text-slate-500">No field values captured.</p> : null}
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
          <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
            <h4 className="text-lg font-semibold text-slate-950">Uploaded Documents</h4>
            {inputDocuments.length === 0 ? (
              <p className="mt-3 text-sm text-slate-505">No uploaded documents available.</p>
            ) : (
              <ul className="mt-3 space-y-2 text-sm text-slate-700">
                {inputDocuments.map((document) => (
                  <li key={document.id} className="rounded-lg border border-slate-200 bg-slate-50 px-3 py-2 flex flex-wrap items-center justify-between gap-2">
                    <div>
                      <p className="font-semibold text-slate-900">{document.fileName}</p>
                      <p className="mt-1 text-xs text-slate-500">
                        {document.serviceDocumentRule?.name ?? 'Unmapped'} | {(document.fileSize / (1024 * 1024)).toFixed(2)} MB | Uploaded by {document.uploadedBy.name}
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
        }
        timelineTab={
          <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
            <h4 className="text-lg font-semibold text-slate-950">Status Timeline</h4>
            {application.statusLogs.length === 0 ? (
              <p className="mt-3 text-sm text-slate-500">No status timeline entries yet.</p>
            ) : (
              <ul className="mt-3 space-y-2 text-sm text-slate-700">
                {application.statusLogs.map((log) => (
                  <li key={log.id} className="rounded-lg border border-slate-200 bg-slate-50 px-3 py-2">
                    <p className="font-semibold text-slate-900">{APPLICATION_STATUS_LABELS[log.toStatus]}</p>
                    <p className="text-xs text-slate-500">
                      By {log.changedBy.name} ({log.changedBy.role.replace(/_/g, ' ')}) on {new Date(log.createdAt).toLocaleString()}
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
