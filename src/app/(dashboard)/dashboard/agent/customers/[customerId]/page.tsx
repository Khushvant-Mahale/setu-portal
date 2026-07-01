import { notFound, redirect } from 'next/navigation';
import Link from 'next/link';
import { recordCustomerCharge, recordCustomerPayment, toggleAgentCustomerStatus, upsertCertificateRecord } from '@/app/(dashboard)/dashboard/agent/customers/actions';
import { PendingSubmitButton } from '@/components/dashboard/agent/pending-submit-button';
import { CertificateActionButtons } from '@/components/dashboard/agent/certificate-action-buttons';
import { ApplicationPrimaryStateBadge } from '@/components/dashboard/agent/application-state-badges';
import { getCurrentUser } from '@/lib/auth';
import { formatMoney, getAgentCustomerDetail, calculateCertificateReminderState } from '@/lib/cyber-agent';
import { buildBrandedMessage } from '@/lib/whatsapp';

import { uploadCustomerFolderDocument } from '@/app/(dashboard)/dashboard/agent/digilocker/actions';
import { DigiLockerTabbedView } from '@/components/dashboard/agent/digilocker-tabbed-view';
import { CUSTOMER_DOCUMENT_TYPES } from '@/lib/agent-mvp-modules';

type CustomerDetailPageProps = {
  params: Promise<{
    customerId: string;
  }>;
  searchParams?: Promise<{
    error?: string;
    tab?: string;
  }>;
};

type TabType = 'overview' | 'applications' | 'payments' | 'certificates' | 'digilocker' | 'notes';

function formatDateTime(date: Date) {
  return new Intl.DateTimeFormat('en-IN', {
    dateStyle: 'medium',
    timeStyle: 'short',
  }).format(date);
}

function formatNullable(value: string | null) {
  return value?.trim() || 'Not recorded';
}


function MoneySummaryCard({ label, value, tone }: { label: string; value: string; tone: 'neutral' | 'paid' | 'pending' }) {
  const toneClass = {
    neutral: 'border-blue-100 bg-blue-50/60 text-[#0b3b82]',
    paid: 'border-emerald-200 bg-emerald-50 text-emerald-800',
    pending: 'border-rose-200 bg-rose-50 text-rose-800',
  }[tone];

  return (
    <article className={`rounded-lg border p-4 ${toneClass}`}>
      <p className="text-[11px] font-semibold uppercase tracking-[0.12em]">{label}</p>
      <p className="mt-2 text-3xl font-semibold">{value}</p>
    </article>
  );
}

function getPaymentToneClass(status: string) {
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


function generateWhatsAppMessage(customerName: string, certificateName: string, expiryDate: Date, isExpired: boolean) {
  const dateStr = new Intl.DateTimeFormat('en-IN', { dateStyle: 'medium' }).format(expiryDate);
  if (isExpired) {
    return `Hello ${customerName}, your ${certificateName} certificate expired on ${dateStr}. Please contact us for renewal assistance.`;
  }
  return `Hello ${customerName}, your ${certificateName} certificate will expire on ${dateStr}. Please contact us for renewal assistance.`;
}

export default async function AgentCustomerDetailPage({ params, searchParams }: CustomerDetailPageProps) {
  const { customerId } = await params;
  const resolvedSearchParams = await searchParams;
  const user = await getCurrentUser();

  if (!user || user.role !== 'CYBER_AGENT') {
    redirect('/login');
  }

  const detail = await getAgentCustomerDetail(user.id, customerId);

  if (!detail) {
    notFound();
  }

  const { customer, paymentSummary } = detail;
  const hasPendingAmount = paymentSummary.pendingAmount > 0;
  const activeTab: TabType = (resolvedSearchParams?.tab as TabType) || 'overview';
  
  // Helper to determine if tab is active
  const isTab = (tab: TabType) => activeTab === tab;
  
  // Tab styles
  const tabButtonClass = (tab: TabType) => 
    `px-4 py-3 text-sm font-semibold border-b-2 transition ${
      isTab(tab)
        ? 'border-[#0b3b82] text-[#0b3b82]'
        : 'border-transparent text-slate-600 hover:text-slate-900'
    }`;

  return (
    <section className="space-y-5">
      {/* Fixed Header */}
      <header className="rounded-2xl border border-slate-200 bg-white p-5">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div>
            <p className="text-xs font-bold uppercase tracking-[0.16em] text-blue-700">Citizen Profile Module</p>
            <h3 className="mt-2 text-2xl font-bold text-slate-950">{customer.name}</h3>
            <p className="mt-1 text-sm text-slate-600 font-semibold">{customer.mobile}</p>
          </div>
          <div className="flex flex-wrap gap-2">
            <Link href={`/dashboard/agent/new?customerId=${customer.id}`} className="gov-action-solid rounded-xl px-4 py-2.5 text-sm font-bold transition shadow-md">
              Start New Application
            </Link>
            <Link href={`/dashboard/agent/payment-ledger?q=${customer.mobile}`} className="rounded-xl border border-blue-300 bg-white px-4 py-2.5 text-sm font-bold text-blue-900 shadow-sm transition hover:bg-blue-50">
              📖 KhataBook Ledger
            </Link>
            <Link href={`/dashboard/agent/digilocker?customerId=${customer.id}`} className="rounded-xl border border-indigo-300 bg-white px-4 py-2.5 text-sm font-bold text-indigo-900 shadow-sm transition hover:bg-indigo-50">
              📂 DigiLocker Vault
            </Link>
            <Link href={`/dashboard/agent/customers/${customer.id}/edit`} className="rounded-xl border border-slate-300 bg-white px-4 py-2.5 text-sm font-bold text-slate-700 transition hover:bg-slate-50">
              Edit Customer
            </Link>
            <Link href="/dashboard/agent/customers" className="rounded-xl border border-slate-300 bg-white px-4 py-2.5 text-sm font-bold text-slate-700 transition hover:bg-slate-50">
              Back
            </Link>
          </div>
        </div>
      </header>

      {/* Summary Cards */}
      <div className="grid gap-3 sm:grid-cols-3">
        <MoneySummaryCard label="Total charged" value={formatMoney(paymentSummary.totalCharged)} tone="neutral" />
        <MoneySummaryCard label="Amount paid" value={formatMoney(paymentSummary.totalCollected)} tone="paid" />
        <MoneySummaryCard label="Pending amount" value={formatMoney(paymentSummary.pendingAmount)} tone={hasPendingAmount ? 'pending' : 'paid'} />
      </div>

      {/* Error Message */}
      {resolvedSearchParams?.error ? (
        <p className="rounded-xl border border-red-300/70 bg-red-50 px-4 py-3 text-sm text-red-800">{resolvedSearchParams.error}</p>
      ) : null}

      {/* Tab Navigation */}
      <div className="rounded-2xl border border-slate-200 bg-white">
        <div className="flex gap-1 border-b border-slate-200 px-5 overflow-x-auto">
          <Link href={`/dashboard/agent/customers/${customerId}?tab=overview`} className={tabButtonClass('overview')}>
            Overview
          </Link>
          <Link href={`/dashboard/agent/customers/${customerId}?tab=applications`} className={tabButtonClass('applications')}>
            Applications
          </Link>
          <Link href={`/dashboard/agent/customers/${customerId}?tab=payments`} className={tabButtonClass('payments')}>
            KhataBook (Ledger)
          </Link>
          <Link href={`/dashboard/agent/customers/${customerId}?tab=digilocker`} className={tabButtonClass('digilocker')}>
            DigiLocker Vault
          </Link>
          <Link href={`/dashboard/agent/customers/${customerId}?tab=certificates`} className={tabButtonClass('certificates')}>
            Certificate Follow-ups
          </Link>
          <Link href={`/dashboard/agent/customers/${customerId}?tab=notes`} className={tabButtonClass('notes')}>
            Notes
          </Link>
        </div>

        {/* Tab Content */}
        <div className="p-5">
          {/* Overview Tab */}
          {isTab('overview') && (
            <div className="space-y-5">
              <div className="grid gap-4 lg:grid-cols-[0.9fr_1.1fr]">
                {/* Profile Details */}
                <section className="rounded-2xl border border-slate-200 bg-white p-5">
                  <div className="flex items-start justify-between gap-3">
                    <h4 className="text-lg font-semibold text-slate-950">Profile Details</h4>
                    <span className={`rounded-full border px-2.5 py-1 text-xs font-semibold ${customer.isActive ? 'border-emerald-300 bg-emerald-100 text-emerald-900' : 'border-slate-300 bg-slate-100 text-slate-700'}`}>
                      {customer.isActive ? 'Active' : 'Inactive'}
                    </span>
                  </div>
                  <dl className="mt-4 grid gap-3 text-sm text-slate-700 sm:grid-cols-2">
                    <div>
                      <dt className="text-slate-500">Mobile</dt>
                      <dd>{customer.mobile}</dd>
                    </div>
                    <div>
                      <dt className="text-slate-500">Email</dt>
                      <dd>{formatNullable(customer.email)}</dd>
                    </div>
                    <div>
                      <dt className="text-slate-500">Aadhaar Last 4</dt>
                      <dd>{formatNullable(customer.aadhaarLast4)}</dd>
                    </div>
                    <div>
                      <dt className="text-slate-500">Pincode</dt>
                      <dd>{formatNullable(customer.pincode)}</dd>
                    </div>
                    <div className="sm:col-span-2">
                      <dt className="text-slate-500">Address</dt>
                      <dd>{[customer.addressLine, customer.villageTown, customer.taluka, customer.district].filter(Boolean).join(', ') || 'Not recorded'}</dd>
                    </div>
                  </dl>

                  <form action={toggleAgentCustomerStatus} className="mt-5">
                    <input type="hidden" name="customerId" value={customer.id} />
                    <button type="submit" className="rounded-lg border border-slate-300 px-4 py-2 text-sm font-semibold text-slate-700 transition hover:bg-slate-50">
                      Mark {customer.isActive ? 'Inactive' : 'Active'}
                    </button>
                  </form>
                </section>

                {/* Payment Status Breakdown */}
                <section className="rounded-2xl border border-slate-200 bg-white p-5">
                  <h4 className="text-lg font-semibold text-slate-950">Payment Status Breakdown</h4>
                  <div className="mt-4 grid gap-3 sm:grid-cols-2">
                    <article className="rounded-lg border border-rose-100 bg-rose-50 p-4 text-rose-800">
                      <p className="text-[11px] font-semibold uppercase tracking-[0.12em]">Pending</p>
                      <p className="mt-2 text-3xl font-semibold">{paymentSummary.byStatus.PENDING}</p>
                    </article>
                    <article className="rounded-lg border border-emerald-100 bg-emerald-50 p-4 text-emerald-800">
                      <p className="text-[11px] font-semibold uppercase tracking-[0.12em]">Paid</p>
                      <p className="mt-2 text-3xl font-semibold">{paymentSummary.byStatus.PAID}</p>
                    </article>
                    <article className="rounded-lg border border-amber-100 bg-amber-50 p-4 text-amber-800">
                      <p className="text-[11px] font-semibold uppercase tracking-[0.12em]">Partial</p>
                      <p className="mt-2 text-3xl font-semibold">{paymentSummary.byStatus.PARTIAL}</p>
                    </article>
                    <article className="rounded-lg border border-slate-200 bg-slate-50 p-4 text-slate-700">
                      <p className="text-[11px] font-semibold uppercase tracking-[0.12em]">Waived</p>
                      <p className="mt-2 text-3xl font-semibold">{paymentSummary.byStatus.WAIVED}</p>
                    </article>
                  </div>
                </section>
              </div>
            </div>
          )}

          {/* Applications Tab */}
          {isTab('applications') && (
            <div className="space-y-5">
              <section className="rounded-2xl border border-slate-200 bg-white p-5">
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div>
                    <h4 className="text-lg font-semibold text-slate-950">Application History</h4>
                    <p className="mt-1 text-sm text-slate-600">Applications started for this customer by your cyber agent account.</p>
                  </div>
                  <Link href={`/dashboard/agent/new?customerId=${customer.id}`} className="gov-action-solid rounded-lg px-4 py-2 text-sm font-semibold transition">
                    Start New Application
                  </Link>
                </div>

                <div className="mt-5 overflow-x-auto rounded-xl border border-slate-200">
                  <table className="min-w-full divide-y divide-slate-200 text-sm">
                    <thead>
                      <tr className="bg-slate-50 text-left text-xs uppercase tracking-[0.08em] text-slate-600">
                        <th className="px-4 py-3">Application</th>
                        <th className="px-4 py-3">Service</th>
                        <th className="px-4 py-3">State</th>
                        <th className="px-4 py-3">Payment</th>
                        <th className="px-4 py-3">Created</th>
                        <th className="px-4 py-3">Action</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100 text-slate-700">
                      {customer.applications.length === 0 ? (
                        <tr>
                          <td colSpan={6} className="px-4 py-6 text-center text-slate-500">
                            No applications recorded yet.
                          </td>
                        </tr>
                      ) : (
                        customer.applications.map((app) => {
                          const hasActiveAssignment = app.assignments.length > 0;
                          const chargedAmount = app.amountCharged ?? 0;
                          const paidAmount = app.amountPaid ?? 0;
                          const pendingAmount = Math.max(0, Number(chargedAmount) - Number(paidAmount));

                          return (
                            <tr key={app.id}>
                              <td className="px-4 py-3">
                                <Link href={`/dashboard/agent/applications/${app.applicationNo}`} className="font-semibold text-[#0b3b82] hover:underline">
                                  {app.applicationNo}
                                </Link>
                              </td>
                              <td className="px-4 py-3">{app.service.name}</td>
                              <td className="px-4 py-3">
                                <ApplicationPrimaryStateBadge status={app.currentStatus} hasActiveAssignment={hasActiveAssignment} />
                              </td>
                              <td className="px-4 py-3">
                                <div className="space-y-1">
                                  <p className="text-[#0b3b82]">Charged: {formatMoney(chargedAmount)}</p>
                                  <p className="text-emerald-700">Paid: {formatMoney(paidAmount)}</p>
                                  <p className="text-rose-700">Pending: {formatMoney(pendingAmount)}</p>
                                  <span className={`inline-flex rounded-full border px-2.5 py-1 text-xs font-semibold ${getPaymentToneClass(app.paymentStatus)}`}>
                                    {app.paymentStatus}
                                  </span>
                                </div>
                              </td>
                              <td className="px-4 py-3 text-xs text-slate-500">{formatDateTime(app.createdAt)}</td>
                              <td className="px-4 py-3">
                                <Link href={`/dashboard/agent/applications/${app.applicationNo}`} className="rounded-lg border border-slate-300 px-3 py-1.5 text-sm font-semibold text-slate-700 transition hover:bg-slate-50">
                                  Open
                                </Link>
                              </td>
                            </tr>
                          );
                        })
                      )}
                    </tbody>
                  </table>
                </div>
              </section>
            </div>
          )}

          {/* Payments Tab */}
          {isTab('payments') && (
            <div className="space-y-5">
              {/* Forms */}
              <div className="grid gap-4 xl:grid-cols-2">
                {/* Record Payment Form */}
                <section className="rounded-2xl border border-slate-200 bg-white p-5">
                  <h4 className="text-lg font-semibold text-slate-950">Record Payment</h4>
                  <p className="mt-1 text-sm text-slate-600">Record any amount received from this customer. Link it to an application when available.</p>
                  <form action={recordCustomerPayment} className="mt-4 grid gap-3 md:grid-cols-2">
                    <input type="hidden" name="customerId" value={customer.id} />
                    <input type="hidden" name="redirectTab" value="payments" />
                    <label className="text-xs font-semibold uppercase tracking-[0.08em] text-slate-700">
                      Amount Paid
                      <input name="amountPaid" required type="number" min="0.01" step="0.01" placeholder="0.00" className="mt-1.5 w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 outline-none focus:border-[#0b3b82] focus:ring-2 focus:ring-blue-100" />
                    </label>
                    <label className="text-xs font-semibold uppercase tracking-[0.08em] text-slate-700">
                      Link Application
                      <select name="applicationId" required defaultValue="" className="mt-1.5 w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 outline-none focus:border-[#0b3b82] focus:ring-2 focus:ring-blue-100">
                        <option value="" disabled>Select application</option>
                        {customer.applications.map((application) => (
                          <option key={application.id} value={application.id}>
                            {application.applicationNo} - {application.service.name}
                          </option>
                        ))}
                      </select>
                    </label>
                    <label className="text-xs font-semibold uppercase tracking-[0.08em] text-slate-700">
                      Mode
                      <select name="paymentMode" defaultValue="CASH" className="mt-1.5 w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 outline-none focus:border-[#0b3b82] focus:ring-2 focus:ring-blue-100">
                        <option value="CASH">Cash</option>
                        <option value="UPI">UPI</option>
                        <option value="BANK_TRANSFER">Bank Transfer</option>
                        <option value="CARD">Card</option>
                        <option value="OTHER">Other</option>
                      </select>
                    </label>
                    <label className="text-xs font-semibold uppercase tracking-[0.08em] text-slate-700">
                      Paid Date
                      <input name="paidAt" type="date" defaultValue={new Date().toISOString().slice(0, 10)} className="mt-1.5 w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 outline-none focus:border-[#0b3b82] focus:ring-2 focus:ring-blue-100" />
                    </label>
                    <label className="text-xs font-semibold uppercase tracking-[0.08em] text-slate-700 md:col-span-2">
                      Note
                      <input name="note" placeholder="Receipt / UPI ref" className="mt-1.5 w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 outline-none focus:border-[#0b3b82] focus:ring-2 focus:ring-blue-100" />
                    </label>
                    <div className="md:col-span-2">
                      <PendingSubmitButton
                        label="Add Payment"
                        pendingLabel="Adding Payment..."
                        className="gov-action-solid rounded-lg px-5 py-2.5 text-sm font-semibold transition"
                      />
                    </div>
                  </form>
                </section>

                {/* Add Pending Amount Form */}
                <section className="rounded-2xl border border-rose-200 bg-rose-50/50 p-5">
                  <h4 className="text-lg font-semibold text-slate-950">Add Pending Amount</h4>
                  <p className="mt-1 text-sm text-slate-600">Create an amount due for this customer. Link it to an application to increase that application&apos;s charged amount.</p>
                  <form action={recordCustomerCharge} className="mt-4 grid gap-3 md:grid-cols-2">
                    <input type="hidden" name="customerId" value={customer.id} />
                    <input type="hidden" name="redirectTab" value="payments" />
                    <label className="text-xs font-semibold uppercase tracking-[0.08em] text-slate-700">
                      Pending Amount
                      <input name="amountDue" required type="number" min="0.01" step="0.01" placeholder="0.00" className="mt-1.5 w-full rounded-lg border border-rose-200 bg-white px-3 py-2 text-sm text-slate-900 outline-none focus:border-rose-700 focus:ring-2 focus:ring-rose-100" />
                    </label>
                    <label className="text-xs font-semibold uppercase tracking-[0.08em] text-slate-700">
                      Adjust Application
                      <select name="applicationId" required defaultValue="" className="mt-1.5 w-full rounded-lg border border-rose-200 bg-white px-3 py-2 text-sm text-slate-900 outline-none focus:border-rose-700 focus:ring-2 focus:ring-rose-100">
                        <option value="" disabled>Select application</option>
                        {customer.applications.map((application) => (
                          <option key={application.id} value={application.id}>
                            {application.applicationNo} - {application.service.name}
                          </option>
                        ))}
                      </select>
                    </label>
                    <label className="text-xs font-semibold uppercase tracking-[0.08em] text-slate-700">
                      Due Date
                      <input name="chargedAt" type="date" defaultValue={new Date().toISOString().slice(0, 10)} className="mt-1.5 w-full rounded-lg border border-rose-200 bg-white px-3 py-2 text-sm text-slate-900 outline-none focus:border-rose-700 focus:ring-2 focus:ring-rose-100" />
                    </label>
                    <label className="text-xs font-semibold uppercase tracking-[0.08em] text-slate-700">
                      Note
                      <input name="note" placeholder="Service charge / balance note" className="mt-1.5 w-full rounded-lg border border-rose-200 bg-white px-3 py-2 text-sm text-slate-900 outline-none focus:border-rose-700 focus:ring-2 focus:ring-rose-100" />
                    </label>
                    <div className="md:col-span-2">
                      <PendingSubmitButton
                        label="Add Pending"
                        pendingLabel="Adding Pending..."
                        className="gov-action-danger rounded-lg px-5 py-2.5 text-sm font-semibold transition"
                      />
                    </div>
                  </form>
                </section>
              </div>

              {/* Payment Receipt History */}
              <section className="overflow-hidden rounded-2xl border border-emerald-200 bg-white">
                <div className="border-b border-emerald-100 px-5 py-4">
                  <h4 className="text-lg font-semibold text-slate-950">Payment Receipt History</h4>
                  <p className="mt-1 text-sm text-slate-600">Payments received from this customer, linked to applications.</p>
                </div>
                <div className="overflow-x-auto">
                  <table className="min-w-full divide-y divide-slate-200 text-sm">
                    <thead>
                      <tr className="bg-emerald-50 text-left text-xs uppercase tracking-[0.08em] text-slate-600">
                        <th className="px-4 py-3">Date</th>
                        <th className="px-4 py-3">Amount</th>
                        <th className="px-4 py-3">Mode</th>
                        <th className="px-4 py-3">Application</th>
                        <th className="px-4 py-3">Note</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100 text-slate-700">
                      {customer.payments.length === 0 ? (
                        <tr>
                          <td colSpan={5} className="px-4 py-6 text-slate-500">
                            No payments recorded yet.
                          </td>
                        </tr>
                      ) : (
                        customer.payments.map((payment) => (
                          <tr key={payment.id}>
                            <td className="px-4 py-3 text-xs text-slate-500">{formatDateTime(payment.paidAt)}</td>
                            <td className="px-4 py-3 font-semibold text-emerald-700">{formatMoney(payment.amount)}</td>
                            <td className="px-4 py-3 text-xs">{payment.paymentMode}</td>
                            <td className="px-4 py-3">
                              {payment.application ? (
                                <span>
                                  {payment.application.applicationNo}
                                  <span className="block text-xs text-slate-500">{payment.application.service.name}</span>
                                </span>
                              ) : (
                                'General customer record'
                              )}
                            </td>
                            <td className="px-4 py-3">{payment.note ?? 'No note'}</td>
                          </tr>
                        ))
                      )}
                    </tbody>
                  </table>
                </div>
              </section>

              {/* Pending Amount History */}
              <section className="overflow-hidden rounded-2xl border border-rose-200 bg-white">
                <div className="border-b border-rose-100 px-5 py-4">
                  <h4 className="text-lg font-semibold text-slate-950">Pending Amount History</h4>
                  <p className="mt-1 text-sm text-slate-600">Due amounts added for this customer. Linked entries are included in the application charged amount.</p>
                </div>
                <div className="overflow-x-auto">
                  <table className="min-w-full divide-y divide-slate-200 text-sm">
                    <thead>
                      <tr className="bg-rose-50 text-left text-xs uppercase tracking-[0.08em] text-slate-600">
                        <th className="px-4 py-3">Date</th>
                        <th className="px-4 py-3">Pending Amount</th>
                        <th className="px-4 py-3">Adjusted Application</th>
                        <th className="px-4 py-3">Note</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100 text-slate-700">
                      {customer.charges.length === 0 ? (
                        <tr>
                          <td colSpan={4} className="px-4 py-6 text-slate-500">
                            No pending amounts recorded yet.
                          </td>
                        </tr>
                      ) : (
                        customer.charges.map((charge) => (
                          <tr key={charge.id}>
                            <td className="px-4 py-3 text-xs text-slate-500">{formatDateTime(charge.chargedAt)}</td>
                            <td className="px-4 py-3 font-semibold text-rose-700">{formatMoney(charge.amount)}</td>
                            <td className="px-4 py-3">
                              {charge.application ? (
                                <span>
                                  {charge.application.applicationNo}
                                  <span className="block text-xs text-slate-500">{charge.application.service.name}</span>
                                </span>
                              ) : (
                                'Application unavailable'
                              )}
                            </td>
                            <td className="px-4 py-3">{charge.note ?? 'No note'}</td>
                          </tr>
                        ))
                      )}
                    </tbody>
                  </table>
                </div>
              </section>
            </div>
          )}

          {/* Certificates Tab */}
          {isTab('certificates') && (
            <div className="space-y-5">
              <section className="rounded-2xl border border-slate-200 bg-white p-5">
                <h4 className="text-lg font-semibold text-slate-950">Certificate Tracker</h4>
                <p className="mt-1 text-sm text-slate-600">Track certificate expiry dates and send renewal reminders to customers.</p>

                <form action={upsertCertificateRecord} className="mt-5 grid gap-3 md:grid-cols-2">
                  <input type="hidden" name="customerId" value={customer.id} />
                  <input type="hidden" name="redirectTab" value="certificates" />
                  <label className="text-xs font-semibold uppercase tracking-[0.08em] text-slate-700">
                    Service / Certificate Name
                    <input name="serviceName" required className="mt-1.5 w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 outline-none focus:border-[#0b3b82] focus:ring-2 focus:ring-blue-100" />
                  </label>
                  <label className="text-xs font-semibold uppercase tracking-[0.08em] text-slate-700">
                    Linked Application (optional)
                    <select name="applicationId" defaultValue="" className="mt-1.5 w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 outline-none focus:border-[#0b3b82] focus:ring-2 focus:ring-blue-100">
                      <option value="">None</option>
                      {customer.applications.map((a) => (
                        <option key={a.id} value={a.id}>
                          {a.applicationNo} - {a.service.name}
                        </option>
                      ))}
                    </select>
                  </label>
                  <label className="text-xs font-semibold uppercase tracking-[0.08em] text-slate-700">
                    Issued Date
                    <input name="issuedAt" type="date" className="mt-1.5 w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 outline-none focus:border-[#0b3b82] focus:ring-2 focus:ring-blue-100" />
                  </label>
                  <label className="text-xs font-semibold uppercase tracking-[0.08em] text-slate-700">
                    Expiry Date
                    <input name="expiresAt" required type="date" className="mt-1.5 w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 outline-none focus:border-[#0b3b82] focus:ring-2 focus:ring-blue-100" />
                  </label>
                  <label className="text-xs font-semibold uppercase tracking-[0.08em] text-slate-700">
                    Reminder Days Before
                    <input name="reminderDaysBefore" type="number" defaultValue={30} min={0} max={365} className="mt-1.5 w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 outline-none focus:border-[#0b3b82] focus:ring-2 focus:ring-blue-100" />
                  </label>
                  <label className="text-xs font-semibold uppercase tracking-[0.08em] text-slate-700 md:col-span-2">
                    Note
                    <input name="note" className="mt-1.5 w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 outline-none focus:border-[#0b3b82] focus:ring-2 focus:ring-blue-100" />
                  </label>
                  <div className="md:col-span-2">
                    <PendingSubmitButton label="Save Certificate" pendingLabel="Saving..." className="gov-action-solid rounded-lg px-5 py-2.5 text-sm font-semibold transition" />
                  </div>
                </form>

                {customer.certificateRecords && customer.certificateRecords.length > 0 ? (
                  <div className="mt-6 space-y-3 border-t border-slate-200 pt-4">
                    <p className="text-xs font-semibold uppercase tracking-[0.08em] text-slate-700">Certificates</p>
                    {customer.certificateRecords
                      .slice()
                      .sort((a, b) => {
                        const sa = calculateCertificateReminderState(a.expiresAt, a.reminderDaysBefore);
                        const sb = calculateCertificateReminderState(b.expiresAt, b.reminderDaysBefore);
                        const aActive = a.reminderStatus === 'PENDING' && (sa.isExpired || sa.isDue);
                        const bActive = b.reminderStatus === 'PENDING' && (sb.isExpired || sb.isDue);
                        if (aActive && !bActive) return -1;
                        if (!aActive && bActive) return 1;
                        return a.expiresAt.getTime() - b.expiresAt.getTime();
                      })
                      .map((rec) => {
                        const state = calculateCertificateReminderState(rec.expiresAt, rec.reminderDaysBefore);
                        const isActiveReminder = rec.reminderStatus === 'PENDING' && (state.isExpired || state.isDue);
                          const message = buildBrandedMessage(
                            generateWhatsAppMessage(customer.name, rec.serviceName || rec.certificateType, rec.expiresAt, state.isExpired),
                            user.name,
                          );

                        let statusLabel = '';
                        let statusColor = '';
                        let bgColor = 'bg-white';
                        if (rec.reminderStatus === 'SENT') {
                          statusLabel = 'Sent';
                          statusColor = 'border-emerald-300 bg-emerald-50 text-emerald-800';
                        } else if (rec.reminderStatus === 'DISMISSED') {
                          statusLabel = 'Dismissed';
                          statusColor = 'border-slate-300 bg-slate-50 text-slate-700';
                        } else if (state.isExpired) {
                          statusLabel = 'Expired';
                          statusColor = 'border-rose-200 bg-rose-50 text-rose-800';
                        } else if (state.isDue) {
                          statusLabel = 'Due';
                          statusColor = 'border-amber-200 bg-amber-50 text-amber-800';
                        } else {
                          statusLabel = 'Upcoming';
                          statusColor = 'border-slate-200 bg-slate-50 text-slate-700';
                        }

                        if (isActiveReminder) {
                          bgColor = state.isExpired || state.daysRemaining <= 7 ? 'border-rose-200 bg-rose-50' : 'border-amber-200 bg-amber-50';
                        }

                        return (
                          <div key={rec.id} className={`rounded-lg border p-4 ${bgColor}`}>
                            <div className="flex items-start justify-between gap-4">
                              <div className="flex-1">
                                <div className="flex items-center gap-3">
                                  <p className="font-semibold text-slate-950">{rec.serviceName}</p>
                                  <span className={`rounded-full border px-2.5 py-1 text-xs font-semibold ${statusColor}`}>{statusLabel}</span>
                                  {isActiveReminder && (
                                    <span className="rounded-full border border-red-400 bg-red-50 px-2.5 py-1 text-xs font-semibold text-red-800">Action Required</span>
                                  )}
                                </div>
                                <p className="mt-2 text-sm text-slate-600">
                                  Expires: {new Intl.DateTimeFormat('en-IN', { dateStyle: 'medium' }).format(rec.expiresAt)}
                                </p>
                                {rec.issuedAt && (
                                  <p className="text-sm text-slate-600">
                                    Issued: {new Intl.DateTimeFormat('en-IN', { dateStyle: 'medium' }).format(rec.issuedAt)}
                                  </p>
                                )}
                                {rec.lastReminderAt && (
                                  <p className="text-sm text-slate-600">
                                    Last reminded: {new Intl.DateTimeFormat('en-IN', { dateStyle: 'medium' }).format(rec.lastReminderAt)}
                                  </p>
                                )}
                                {rec.note && <p className="mt-1 text-sm text-slate-700 italic">{rec.note}</p>}
                              </div>
                              <CertificateActionButtons id={rec.id} customerId={customer.id} message={message} mobile={customer.mobile} reminderStatus={rec.reminderStatus} />
                            </div>
                          </div>
                        );
                      })}
                  </div>
                ) : (
                  <div className="mt-4 text-sm text-slate-600">No certificate records found for this customer.</div>
                )}
              </section>
            </div>
          )}

          {/* DigiLocker Documents Vault Tab */}
          {isTab('digilocker') && (
            <div className="space-y-5">
              <DigiLockerTabbedView
                selectedCustomer={{
                  id: customer.id,
                  name: customer.name,
                  mobile: customer.mobile,
                  email: customer.email,
                  customerDocuments: customer.customerDocuments || [],
                }}
                customerDocumentTypes={CUSTOMER_DOCUMENT_TYPES}
                uploadAction={uploadCustomerFolderDocument}
              />
            </div>
          )}

          {/* Notes Tab */}
          {isTab('notes') && (
            <div className="space-y-5">
              <section className="rounded-2xl border border-slate-200 bg-white p-5">
                <h4 className="text-lg font-semibold text-slate-950">Customer Notes</h4>
                <div className="mt-4">
                  {customer.notes ? (
                    <p className="whitespace-pre-wrap rounded-lg border border-slate-200 bg-slate-50 p-3 text-sm text-slate-700">{customer.notes}</p>
                  ) : (
                    <p className="text-sm text-slate-600">No notes recorded for this customer.</p>
                  )}
                </div>
                <p className="mt-3 text-xs text-slate-500">Edit customer details to update notes.</p>
              </section>

              <section className="rounded-2xl border border-slate-200 bg-white p-5">
                <h4 className="text-lg font-semibold text-slate-950">Activity Log</h4>
                <p className="mt-2 text-sm text-slate-600">
                  Detailed customer activity log can be added later.
                </p>
              </section>
            </div>
          )}
        </div>
      </div>
    </section>
  );
}
