import { notFound, redirect } from 'next/navigation';
import Link from 'next/link';
import { prisma } from '@/lib/prisma';
import { withdrawCyberAgentApplication, approveAndReleaseFunds, fileApplicationIssue } from '@/app/(dashboard)/dashboard/agent/applications/actions';
import { updateAgentApplicationPayment } from '@/app/(dashboard)/dashboard/agent/customers/actions';
import { ApplicationStateBreakdown } from '@/components/dashboard/agent/application-state-badges';
import { RerouteSubmittedApplicationControl } from '@/components/dashboard/agent/reroute-submitted-application-control';
import { ApplicationDetailsTabbedLayout } from '@/components/dashboard/application-details-tabbed-layout';
import { DeliverableReviewSection } from '@/components/dashboard/deliverable-review-section';
import { OfficialApplicationIdBadge } from '@/components/dashboard/official-application-id-badge';
import { getCurrentUser } from '@/lib/auth';
import { APPLICATION_STATUS_LABELS } from '@/lib/application-status';
import { getDocumentDownloadHref } from '@/lib/document-access';
import { Download } from 'lucide-react';
import { decimalToNumber, formatMoney, getCyberAgentApplicationDetail } from '@/lib/cyber-agent';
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
  searchParams?: Promise<{
    error?: string;
  }>;
};

function formatDateTime(date: Date) {
  return new Intl.DateTimeFormat('en-IN', {
    dateStyle: 'medium',
    timeStyle: 'short',
  }).format(date);
}

function paymentStatusBadgeClass(status: string) {
  switch (status) {
    case 'PAID':
      return 'border-emerald-200 bg-emerald-50 text-emerald-800';
    case 'PARTIAL':
      return 'border-amber-200 bg-amber-50 text-amber-800';
    case 'WAIVED':
      return 'border-slate-200 bg-slate-50 text-slate-700';
    default:
      return 'border-rose-200 bg-rose-50 text-rose-800';
  }
}

function MoneySummaryCard({ label, value, tone }: { label: string; value: string; tone: 'charged' | 'paid' | 'pending' }) {
  const toneClass = {
    charged: 'border-blue-100 bg-blue-50/60 text-[#0b3b82]',
    paid: 'border-emerald-200 bg-emerald-50 text-emerald-800',
    pending: 'border-rose-200 bg-rose-50 text-rose-800',
  }[tone];

  return (
    <article className={`rounded-lg border p-4 ${toneClass}`}>
      <p className="text-[11px] font-semibold uppercase tracking-[0.12em]">{label}</p>
      <p className="mt-2 text-2xl font-semibold">{value}</p>
    </article>
  );
}


export default async function CyberAgentApplicationDetailsPage({ params, searchParams }: DetailsPageProps) {
  const { applicationNo } = await params;
  const resolvedSearchParams = await searchParams;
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
  const inputDocuments = application.documents.filter((document) => !document.isFinalOutput);
  const inputDocumentRules = application.service.documents.filter((rule) => rule.category !== 'FINAL_OUTPUT');
  const amountCharged = decimalToNumber(application.amountCharged);
  const amountPaid = decimalToNumber(application.amountPaid);
  const pendingAmount = Math.max(amountCharged - amountPaid, 0);
  const hasActiveAssignment = application.assignments.length > 0;
  const canEditSubmitted = application.currentStatus === 'SUBMITTED' && !hasActiveAssignment;
  const canWithdraw = application.currentStatus === 'DRAFT' || canEditSubmitted;
  const lockedFromDirectEdit = ['UNDER_REVIEW', 'IN_PROCESS', 'CORRECTED'].includes(application.currentStatus) || (application.currentStatus === 'SUBMITTED' && hasActiveAssignment);
  const inviteRecord = await prisma.applicationInvite.findFirst({
    where: {
      applicationId: application.id,
      createdById: user.id,
      expiresAt: { gt: new Date() },
    },
    select: { token: true },
  });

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
          <ApplicationStateBreakdown status={application.currentStatus} hasActiveAssignment={application.assignments.length > 0} />
        </div>
        <div className="mt-4 flex flex-wrap gap-2">
          <Link href="/dashboard/agent/applications" className="rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-xs font-semibold text-slate-700 transition hover:bg-slate-50">
            Back to My Applications
          </Link>
          {application.currentStatus === 'DRAFT' ? (
            <Link
              href={`/dashboard/agent/new?applicationNo=${application.applicationNo}`}
              className="rounded-lg bg-[#0b3b82] px-3 py-1.5 text-xs font-semibold !text-white transition hover:bg-[#0d4a9b]"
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
          {canEditSubmitted ? (
            <Link
              href={`/dashboard/agent/new?applicationNo=${application.applicationNo}`}
              className="rounded-lg bg-[#0b3b82] px-3 py-1.5 text-xs font-semibold !text-white transition hover:bg-[#0d4a9b]"
            >
              Edit Submitted Application
            </Link>
          ) : null}
        </div>
      </header>

      {resolvedSearchParams?.error ? (
        <p className="rounded-xl border border-red-300/70 bg-red-50 px-4 py-3 text-sm text-red-800">{resolvedSearchParams.error}</p>
      ) : null}

      {canWithdraw ? (
        <section className="rounded-2xl border border-rose-200 bg-rose-50 p-4">
          <p className="text-xs font-semibold uppercase tracking-[0.12em] text-rose-700">Withdraw Application</p>
          <p className="mt-2 text-sm text-rose-900">
            {application.currentStatus === 'DRAFT'
              ? 'Cancel this draft without deleting its audit history.'
              : 'Withdraw this submitted application before processor assignment. It will leave the unassigned pool.'}
          </p>
          <form action={withdrawCyberAgentApplication} className="mt-3 flex flex-col gap-3 sm:flex-row">
            <input type="hidden" name="applicationNo" value={application.applicationNo} />
            <input
              name="reason"
              required
              minLength={5}
              placeholder="Reason for withdrawal"
              className="min-w-0 flex-1 rounded-lg border border-rose-200 bg-white px-3 py-2 text-sm text-slate-900 outline-none focus:border-rose-700 focus:ring-2 focus:ring-rose-100"
            />
            <button type="submit" className="rounded-lg bg-rose-700 px-4 py-2 text-sm font-semibold !text-white transition hover:bg-rose-800">
              Withdraw Application
            </button>
          </form>
        </section>
      ) : lockedFromDirectEdit ? (
        <p className="rounded-xl border border-amber-300 bg-amber-50 px-4 py-3 text-sm text-amber-900">
          This application is locked for direct editing because it is assigned or under processor review. If details need changes, request a correction from the processor.
        </p>
      ) : application.currentStatus === 'WITHDRAWN' ? (
        <p className="rounded-xl border border-slate-300 bg-slate-50 px-4 py-3 text-sm text-slate-700">
          This application has been withdrawn and is retained only for history and reporting.
        </p>
      ) : application.currentStatus === 'REJECTED' ? (
        <p className="rounded-xl border border-rose-300 bg-rose-50 px-4 py-3 text-sm text-rose-900">This application is rejected and locked.</p>
      ) : null}

      {application.currentStatus === 'DELIVERED_PENDING_REVIEW' ? (
        <DeliverableReviewSection
          applicationNo={application.applicationNo}
          documents={finalOutputDocuments.map((doc) => ({
            id: doc.id,
            fileName: doc.fileName,
            createdAt: doc.createdAt,
          }))}
          isCompleted={false}
          approveAction={approveAndReleaseFunds}
          fileIssueAction={fileApplicationIssue}
        />
      ) : null}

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

      <ApplicationDetailsTabbedLayout
        formFieldsTab={
          <div className="space-y-4">
            <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
              <div className="flex flex-wrap items-start justify-between gap-3">
                <h4 className="text-lg font-semibold text-slate-950">Customer Information</h4>
              </div>
              <dl className="mt-3 grid gap-3 text-sm text-slate-700 sm:grid-cols-2">
                <div>
                  <dt className="text-slate-500">Name</dt>
                  <dd className="font-semibold text-slate-900">{application.applicant.name}</dd>
                </div>
                <div>
                  <dt className="text-slate-500">Mobile</dt>
                  <dd className="font-semibold text-slate-900">{application.applicant.phone ?? 'N/A'}</dd>
                </div>
                {application.customerProfile ? (
                  <div className="sm:col-span-2">
                    <dt className="text-slate-500">Linked Customer Profile</dt>
                    <dd className="font-semibold text-slate-900">{application.customerProfile.name} | {application.customerProfile.mobile}</dd>
                  </div>
                ) : null}
                <div>
                  <dt className="text-slate-500">Service</dt>
                  <dd className="font-semibold text-slate-900">{application.service.name}</dd>
                </div>
                {application.routingMode === 'POOL' ? (
                  <>
                    <div>
                      <dt className="text-slate-500">Processing District / अर्ज प्रक्रिया जिल्हा</dt>
                      <dd className="font-semibold text-blue-900">{application.district ?? application.submittedBy?.district ?? 'Not specified'}</dd>
                    </div>
                    {application.taluka ? (
                      <div>
                        <dt className="text-slate-500">Processing Taluka / अर्ज प्रक्रिया तालुका</dt>
                        <dd className="font-semibold text-blue-900">{application.taluka}</dd>
                      </div>
                    ) : null}
                    {application.villageTown ? (
                      <div>
                        <dt className="text-slate-500">Processing Village or Town / अर्ज प्रक्रिया गाव/शहर</dt>
                        <dd className="font-semibold text-blue-900">{application.villageTown}</dd>
                      </div>
                    ) : null}
                  </>
                ) : null}
              </dl>
            </section>

            {canEditSubmitted && (
              <RerouteSubmittedApplicationControl
                applicationNo={application.applicationNo}
                hasInvite={Boolean(inviteRecord)}
                inviteToken={inviteRecord?.token}
              />
            )}

            {application.assignments.length > 0 && application.assignments[0].processor ? (
              <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
                <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-100 pb-3">
                  <div>
                    <p className="text-xs font-semibold uppercase tracking-[0.16em] text-[#0b3b82]">Assigned Official Processor</p>
                    <h4 className="mt-1 text-lg font-semibold text-slate-950">{application.assignments[0].processor.name}</h4>
                  </div>
                  <span className="rounded-full border border-sky-200 bg-sky-50 px-3 py-1 text-xs font-semibold text-sky-800">
                    Claimed & In Processing
                  </span>
                </div>
                <dl className="mt-4 grid gap-4 text-sm sm:grid-cols-2">
                  <div>
                    <dt className="text-xs font-medium text-slate-500">Phone Number</dt>
                    <dd className="mt-1 font-semibold text-slate-900">
                      {application.assignments[0].processor.phone ? (
                        <a href={`tel:${application.assignments[0].processor.phone}`} className="text-[#0b3b82] hover:underline">
                          {application.assignments[0].processor.phone}
                        </a>
                      ) : (
                        <span className="text-slate-500">Not provided</span>
                      )}
                    </dd>
                  </div>
                  <div>
                    <dt className="text-xs font-medium text-slate-500">Email Address</dt>
                    <dd className="mt-1 font-semibold text-slate-900">
                      {application.assignments[0].processor.email ? (
                        <a href={`mailto:${application.assignments[0].processor.email}`} className="text-[#0b3b82] hover:underline">
                          {application.assignments[0].processor.email}
                        </a>
                      ) : (
                        <span className="text-slate-500">Not provided</span>
                      )}
                    </dd>
                  </div>
                </dl>
              </section>
            ) : (
              <section className="rounded-2xl border border-dashed border-slate-300 bg-slate-50 p-4 text-xs font-medium text-slate-600 flex items-center justify-between">
                <span>⏳ Status: Waiting to be claimed by an active operator in queue.</span>
              </section>
            )}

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
          <div className="space-y-4">
            <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm" id="documents">
              <h4 className="text-lg font-semibold text-slate-950">Uploaded Documents</h4>
              {inputDocuments.length === 0 ? (
                <p className="mt-3 text-sm text-slate-500">No documents uploaded yet.</p>
              ) : (
                <ul className="mt-3 space-y-2 text-sm text-slate-700">
                  {inputDocuments.map((document) => (
                    <li key={document.id} className="rounded-lg border border-slate-200 bg-slate-50 px-3 py-2 flex flex-wrap items-center justify-between gap-2">
                      <div>
                        <p className="font-semibold text-slate-900">{document.fileName}</p>
                        <p className="mt-1 text-xs text-slate-400">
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
              <h4 className="text-lg font-semibold text-slate-950">Document Verification Checklist</h4>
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
                          <ul className="mt-1 space-y-1 text-sm text-slate-600">
                            {uploadedDocuments.map((document) => (
                              <li key={document.id} className="flex items-center gap-2">
                                <span>Uploaded:</span>
                                <a href={getDocumentDownloadHref(document.id)} target="_blank" rel="noreferrer" className="text-sky-600 hover:text-sky-700 font-semibold">{document.fileName}</a>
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
        paymentTab={
          <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
            <div className="flex flex-wrap items-start justify-between gap-3">
              <div>
                <h4 className="text-lg font-semibold text-slate-950">Payment Tracking</h4>
                <p className="mt-1 text-sm text-slate-600">
                  {application.customerProfile ? 'Payments updated here are also recorded in this customer record.' : 'Track amount charged and amount received for this application.'}
                </p>
              </div>
              <span className={`rounded-full border px-2.5 py-1 text-xs font-semibold ${paymentStatusBadgeClass(application.paymentStatus)}`}>
                {application.paymentStatus}
              </span>
            </div>

            <div className="mt-4 grid gap-3 sm:grid-cols-3">
              <MoneySummaryCard label="Amount charged" value={formatMoney(amountCharged)} tone="charged" />
              <MoneySummaryCard label="Amount paid" value={formatMoney(amountPaid)} tone="paid" />
              <MoneySummaryCard label="Pending amount" value={formatMoney(pendingAmount)} tone={pendingAmount > 0 ? 'pending' : 'paid'} />
            </div>

            <dl className="mt-4 grid gap-3 text-sm text-slate-700 sm:grid-cols-2">
              <div>
                <dt className="text-slate-500">Payment Mode</dt>
                <dd>{application.paymentMode ?? 'Not recorded'}</dd>
              </div>
              <div>
                <dt className="text-slate-500">Paid At</dt>
                <dd>{application.paidAt ? formatDateTime(application.paidAt) : 'Not paid'}</dd>
              </div>
              <div className="sm:col-span-2">
                <dt className="text-slate-500">Payment Notes</dt>
                <dd>{application.paymentNotes ?? 'No notes recorded'}</dd>
              </div>
            </dl>

            <form action={updateAgentApplicationPayment} className="mt-5 grid gap-3 sm:grid-cols-2">
              <input type="hidden" name="applicationNo" value={application.applicationNo} />
              <label className="text-xs font-semibold uppercase tracking-[0.08em] text-slate-700">
                Amount Charged
                <input
                  name="amountCharged"
                  type="number"
                  min="0"
                  step="0.01"
                  defaultValue={application.amountCharged ? String(application.amountCharged) : ''}
                  className="mt-1.5 w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 outline-none focus:border-[#0b3b82] focus:ring-2 focus:ring-blue-100"
                />
              </label>
              <label className="text-xs font-semibold uppercase tracking-[0.08em] text-slate-700">
                Payment Status
                <select name="paymentStatus" defaultValue={application.paymentStatus} className="mt-1.5 w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 outline-none focus:border-[#0b3b82] focus:ring-2 focus:ring-blue-100">
                  <option value="PENDING">Pending</option>
                  <option value="PAID">Paid</option>
                  <option value="PARTIAL">Partial</option>
                  <option value="WAIVED">Waived</option>
                </select>
              </label>
              <label className="text-xs font-semibold uppercase tracking-[0.08em] text-slate-700">
                Amount Paid Now
                <input
                  name="amountPaidNow"
                  type="number"
                  min="0"
                  step="0.01"
                  className="mt-1.5 w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 outline-none focus:border-[#0b3b82] focus:ring-2 focus:ring-blue-100"
                  placeholder="0.00"
                />
              </label>
              <label className="text-xs font-semibold uppercase tracking-[0.08em] text-slate-700">
                Payment Mode
                <select name="paymentMode" defaultValue={application.paymentMode ?? ''} className="mt-1.5 w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 outline-none focus:border-[#0b3b82] focus:ring-2 focus:ring-blue-100">
                  <option value="">Select mode</option>
                  <option value="CASH">Cash</option>
                  <option value="UPI">UPI</option>
                  <option value="BANK_TRANSFER">Bank Transfer</option>
                  <option value="CARD">Card</option>
                  <option value="OTHER">Other</option>
                </select>
              </label>
              <label className="text-xs font-semibold uppercase tracking-[0.08em] text-slate-700">
                Payment Notes
                <input
                  name="paymentNotes"
                  defaultValue={application.paymentNotes ?? ''}
                  className="mt-1.5 w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 outline-none focus:border-[#0b3b82] focus:ring-2 focus:ring-blue-100"
                />
              </label>
              <div className="sm:col-span-2">
                <button type="submit" className="rounded-lg bg-[#0b3b82] px-5 py-2.5 text-sm font-semibold !text-white transition hover:bg-[#0d4a9b]">
                  Update Payment
                </button>
              </div>
            </form>
          </section>
        }
        timelineTab={
          <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
            <h4 className="text-lg font-semibold text-slate-950">Status Timeline & Audit Remarks</h4>
            {application.statusLogs.length === 0 ? (
              <p className="mt-3 text-sm text-slate-500">No status history yet.</p>
            ) : (
              <ul className="mt-3 space-y-2 text-sm text-slate-700">
                {application.statusLogs.map((log) => (
                  <li key={log.id} className="rounded-lg border border-slate-200 bg-slate-50 px-3 py-2">
                    <p className="font-semibold text-slate-900">{APPLICATION_STATUS_LABELS[log.toStatus]}</p>
                    <p className="text-xs text-slate-500">By {log.changedBy.name} on {new Date(log.createdAt).toLocaleString()}</p>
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
