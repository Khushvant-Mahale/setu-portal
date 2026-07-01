import { redirect } from 'next/navigation';
import { createLoanEnquiry, updateLoanEnquiryStatus } from '@/app/(dashboard)/dashboard/agent/loans/actions';
import { SubmitButton } from '@/components/dashboard/submit-button';
import { LOAN_STATUS_LABELS, formatModuleDate, formatModuleDateTime, getAgentLoanEnquiries } from '@/lib/agent-mvp-modules';
import { getCurrentUser } from '@/lib/auth';
import { getAgentCustomerOptions } from '@/lib/cyber-agent';
import { buildWhatsAppDeepLink } from '@/lib/whatsapp';

type LoanPageProps = {
  searchParams?: Promise<{
    status?: string | string[];
    error?: string | string[];
  }>;
};

function firstValue(value?: string | string[]) {
  return Array.isArray(value) ? value[0] : value;
}

function formatMoney(value: unknown) {
  return new Intl.NumberFormat('en-IN', { style: 'currency', currency: 'INR', maximumFractionDigits: 0 }).format(Number(value));
}

function buildLoanMessage(enquiry: { customerName: string; loanAmount: unknown; preferredProvider: string; status: string }, senderName: string) {
  return `Namaste ${enquiry.customerName}, your loan enquiry for ${formatMoney(enquiry.loanAmount)} with ${enquiry.preferredProvider} is currently ${LOAN_STATUS_LABELS[enquiry.status as keyof typeof LOAN_STATUS_LABELS] ?? enquiry.status}. Please share pending documents if requested.\n\n- ${senderName}`;
}

export default async function AgentLoansPage({ searchParams }: LoanPageProps) {
  const user = await getCurrentUser();
  if (!user || user.role !== 'CYBER_AGENT') {
    redirect('/login');
  }

  const resolved = await searchParams;
  const status = firstValue(resolved?.status) ?? '';
  const error = firstValue(resolved?.error);
  const [enquiries, customers] = await Promise.all([
    getAgentLoanEnquiries(user.id, status),
    getAgentCustomerOptions(user.id),
  ]);

  const totalRequested = enquiries.reduce((sum, enquiry) => sum + Number(enquiry.loanAmount), 0);
  const pendingFollowUps = enquiries.filter((enquiry) => enquiry.status === 'NEW' || enquiry.status === 'DOCUMENTS_PENDING' || enquiry.status === 'SUBMITTED').length;

  return (
    <section className="space-y-5">
      <header className="rounded-2xl border border-amber-200/80 bg-gradient-to-r from-amber-50/90 via-orange-50/50 to-white p-6 shadow-sm border-t-4 border-t-amber-600">
        <p className="text-xs font-bold uppercase tracking-[0.16em] text-amber-800">Loan Facility Desk</p>
        <h3 className="mt-2 text-2xl font-bold text-slate-950">Loan Enquiry & Assistance Tracking</h3>
        <p className="mt-2 max-w-3xl text-sm leading-6 text-slate-700 font-medium">
          Record customer loan enquiries and follow-ups. Approval depends on partner finance eligibility.
        </p>
      </header>

      <section className="grid gap-4 md:grid-cols-3">
        <article className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm">
          <p className="text-xs font-semibold uppercase tracking-[0.12em] text-slate-500">Total Enquiries</p>
          <p className="mt-2 text-2xl font-semibold text-slate-950">{enquiries.length}</p>
        </article>
        <article className="rounded-2xl border border-emerald-200 bg-emerald-50 p-4 shadow-sm">
          <p className="text-xs font-semibold uppercase tracking-[0.12em] text-emerald-700">Amount Requested</p>
          <p className="mt-2 text-2xl font-semibold text-emerald-800">{formatMoney(totalRequested)}</p>
        </article>
        <article className="rounded-2xl border border-amber-200 bg-amber-50 p-4 shadow-sm">
          <p className="text-xs font-semibold uppercase tracking-[0.12em] text-amber-700">Open Follow-ups</p>
          <p className="mt-2 text-2xl font-semibold text-amber-800">{pendingFollowUps}</p>
        </article>
      </section>

      <section className="rounded-2xl border border-amber-200 bg-amber-50 p-4 text-sm text-amber-900">
        Loan amount helper: typical small-ticket enquiries are between <strong>₹10,000 and ₹50,000</strong>. No finance/NBFC API is integrated in this MVP.
      </section>

      {error ? <section className="rounded-2xl border border-rose-200 bg-rose-50 p-4 text-sm font-medium text-rose-800">{error}</section> : null}

      <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
        <p className="text-xs font-semibold uppercase tracking-[0.16em] text-[#0b3b82]">Add Enquiry</p>
        <form action={createLoanEnquiry} className="mt-4 grid gap-4 md:grid-cols-2 xl:grid-cols-3">
          <label className="text-xs font-semibold uppercase tracking-[0.08em] text-slate-600">
            Link Customer
            <select name="customerProfileId" className="mt-1.5 w-full rounded-xl border border-slate-300 bg-white px-3 py-2.5 text-sm text-slate-900">
              <option value="">Not linked</option>
              {customers.map((customer) => (
                <option key={customer.id} value={customer.id}>
                  {customer.name} - {customer.mobile}
                </option>
              ))}
            </select>
          </label>
          <label className="text-xs font-semibold uppercase tracking-[0.08em] text-slate-600">
            Customer Name
            <input name="customerName" required className="mt-1.5 w-full rounded-xl border border-slate-300 bg-white px-3 py-2.5 text-sm text-slate-900" />
          </label>
          <label className="text-xs font-semibold uppercase tracking-[0.08em] text-slate-600">
            Mobile
            <input name="mobile" required minLength={10} maxLength={10} inputMode="numeric" className="mt-1.5 w-full rounded-xl border border-slate-300 bg-white px-3 py-2.5 text-sm text-slate-900" />
          </label>
          <label className="text-xs font-semibold uppercase tracking-[0.08em] text-slate-600">
            Loan Amount Requested
            <input name="loanAmount" type="number" min={10000} max={50000} step="100" required className="mt-1.5 w-full rounded-xl border border-slate-300 bg-white px-3 py-2.5 text-sm text-slate-900" />
          </label>
          <label className="text-xs font-semibold uppercase tracking-[0.08em] text-slate-600">
            Loan Type
            <select name="loanType" required className="mt-1.5 w-full rounded-xl border border-slate-300 bg-white px-3 py-2.5 text-sm text-slate-900">
              <option value="Personal">Personal</option>
              <option value="Business">Business</option>
              <option value="Education">Education</option>
              <option value="Vehicle">Vehicle</option>
              <option value="Other">Other</option>
            </select>
          </label>
          <label className="text-xs font-semibold uppercase tracking-[0.08em] text-slate-600">
            Preferred Finance Provider
            <select name="preferredProvider" required className="mt-1.5 w-full rounded-xl border border-slate-300 bg-white px-3 py-2.5 text-sm text-slate-900">
              <option value="Bajaj Finance">Bajaj Finance</option>
              <option value="Tata Capital">Tata Capital</option>
              <option value="Adani Capital">Adani Capital</option>
              <option value="Other">Other</option>
            </select>
          </label>
          <label className="text-xs font-semibold uppercase tracking-[0.08em] text-slate-600">
            Required Documents Status
            <select name="requiredDocumentsStatus" required className="mt-1.5 w-full rounded-xl border border-slate-300 bg-white px-3 py-2.5 text-sm text-slate-900">
              <option value="Not Collected">Not Collected</option>
              <option value="Partial">Partial</option>
              <option value="Complete">Complete</option>
            </select>
          </label>
          <label className="text-xs font-semibold uppercase tracking-[0.08em] text-slate-600">
            Follow-up Date
            <input name="followUpDate" type="date" className="mt-1.5 w-full rounded-xl border border-slate-300 bg-white px-3 py-2.5 text-sm text-slate-900" />
          </label>
          <label className="text-xs font-semibold uppercase tracking-[0.08em] text-slate-600">
            Status
            <select name="status" className="mt-1.5 w-full rounded-xl border border-slate-300 bg-white px-3 py-2.5 text-sm text-slate-900">
              {Object.entries(LOAN_STATUS_LABELS).map(([value, label]) => (
                <option key={value} value={value}>
                  {label}
                </option>
              ))}
            </select>
          </label>
          <label className="text-xs font-semibold uppercase tracking-[0.08em] text-slate-600 md:col-span-2 xl:col-span-3">
            Notes
            <textarea name="notes" rows={3} className="mt-1.5 w-full rounded-xl border border-slate-300 bg-white px-3 py-2.5 text-sm text-slate-900" />
          </label>
          <div className="md:col-span-2 xl:col-span-3">
            <SubmitButton idleLabel="Save Loan Enquiry" pendingLabel="Saving..." className="rounded-xl bg-[#0b3b82] px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-[#092f68]" />
          </div>
        </form>
      </section>

      <section className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
        <div className="flex flex-wrap items-end justify-between gap-3 border-b border-slate-200 px-5 py-4">
          <div>
            <p className="text-xs font-semibold uppercase tracking-[0.16em] text-[#0b3b82]">Enquiry Register</p>
            <h4 className="mt-1 text-lg font-semibold text-slate-950">Loan Follow-up Records</h4>
          </div>
          <form>
            <select name="status" defaultValue={status} className="rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900">
              <option value="">All statuses</option>
              {Object.entries(LOAN_STATUS_LABELS).map(([value, label]) => (
                <option key={value} value={value}>
                  {label}
                </option>
              ))}
            </select>
            <button className="ml-2 rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm font-semibold text-slate-700">Filter</button>
          </form>
        </div>
        <div className="overflow-x-auto">
          <table className="min-w-full divide-y divide-slate-200 text-sm">
            <thead className="bg-slate-50 text-left text-xs uppercase tracking-[0.08em] text-slate-600">
              <tr>
                <th className="px-4 py-3">Customer</th>
                <th className="px-4 py-3">Amount / Provider</th>
                <th className="px-4 py-3">Docs</th>
                <th className="px-4 py-3">Follow-up</th>
                <th className="px-4 py-3">Status</th>
                <th className="px-4 py-3">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 text-slate-700">
              {enquiries.length === 0 ? (
                <tr>
                  <td colSpan={6} className="px-4 py-8 text-center text-slate-500">No loan enquiries recorded yet.</td>
                </tr>
              ) : (
                enquiries.map((enquiry) => (
                  <tr key={enquiry.id}>
                    <td className="px-4 py-3">
                      <p className="font-semibold text-slate-950">{enquiry.customerName}</p>
                      <p className="text-xs text-slate-500">{enquiry.mobile}</p>
                      <p className="text-xs text-slate-400">Created {formatModuleDateTime(enquiry.createdAt)}</p>
                    </td>
                    <td className="px-4 py-3">
                      <p className="font-semibold text-slate-950">{formatMoney(enquiry.loanAmount)}</p>
                      <p className="text-xs text-slate-500">{enquiry.loanType} | {enquiry.preferredProvider}</p>
                    </td>
                    <td className="px-4 py-3">{enquiry.requiredDocumentsStatus}</td>
                    <td className="px-4 py-3">{formatModuleDate(enquiry.followUpDate)}</td>
                    <td className="px-4 py-3">
                      <form action={updateLoanEnquiryStatus} className="flex gap-2">
                        <input type="hidden" name="enquiryId" value={enquiry.id} />
                        <select name="status" defaultValue={enquiry.status} className="rounded-lg border border-slate-300 bg-white px-2 py-1.5 text-xs">
                          {Object.entries(LOAN_STATUS_LABELS).map(([value, label]) => (
                            <option key={value} value={value}>{label}</option>
                          ))}
                        </select>
                        <button type="submit" className="rounded-lg bg-slate-800 px-2 py-1.5 text-xs font-semibold text-white">Save</button>
                      </form>
                    </td>
                    <td className="px-4 py-3">
                      <a href={buildWhatsAppDeepLink(enquiry.mobile, buildLoanMessage(enquiry, user.name))} target="_blank" rel="noreferrer" className="rounded-lg border border-emerald-300 bg-emerald-50 px-3 py-1.5 text-xs font-semibold text-emerald-800">
                        WhatsApp Follow-up
                      </a>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </section>
    </section>
  );
}
