import Link from 'next/link';
import { redirect } from 'next/navigation';
import { uploadCustomerFolderDocument } from '@/app/(dashboard)/dashboard/agent/digilocker/actions';
import { DigiLockerTabbedView } from '@/components/dashboard/agent/digilocker-tabbed-view';
import { CUSTOMER_DOCUMENT_TYPES, formatModuleDateTime, getAgentDocumentFolder, getCustomerDocumentTypeLabel } from '@/lib/agent-mvp-modules';
import { getCurrentUser } from '@/lib/auth';

type DigiLockerPageProps = {
  searchParams?: Promise<{
    q?: string | string[];
    customerId?: string | string[];
    error?: string | string[];
  }>;
};

function firstValue(value?: string | string[]) {
  return Array.isArray(value) ? value[0] : value;
}

function formatFileSize(bytes: number) {
  if (bytes < 1024 * 1024) {
    return `${(bytes / 1024).toFixed(1)} KB`;
  }
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
}

export default async function AgentDigiLockerPage({ searchParams }: DigiLockerPageProps) {
  const user = await getCurrentUser();
  if (!user || user.role !== 'CYBER_AGENT') {
    redirect('/login');
  }

  const resolved = await searchParams;
  const q = firstValue(resolved?.q) ?? '';
  const customerId = firstValue(resolved?.customerId);
  const error = firstValue(resolved?.error);
  const { customers, selectedCustomer } = await getAgentDocumentFolder(user.id, q, customerId);

  return (
    <section className="space-y-5">
      <header className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div>
            <p className="text-xs font-semibold uppercase tracking-[0.16em] text-[#0b3b82]">DigiLocker Documents</p>
            <h3 className="mt-2 text-2xl font-semibold text-slate-950">Manual Secure Document Folder</h3>
            <p className="mt-2 max-w-3xl text-sm leading-6 text-slate-700">
              Search a customer and keep reusable documents in a protected manual folder. Real DigiLocker API integration is coming later.
            </p>
          </div>
          <Link href="/dashboard/agent/customers/new" className="rounded-xl border border-slate-300 bg-white px-4 py-2 text-sm font-semibold text-slate-800 transition hover:bg-slate-50">
            Add Customer
          </Link>
        </div>
      </header>

      <div className="grid gap-4 lg:grid-cols-[360px_1fr]">
        <aside className="space-y-4">
          <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
            <p className="text-xs font-semibold uppercase tracking-[0.14em] text-slate-500">Customer Search</p>
            <form className="mt-3 space-y-3">
              <input
                name="q"
                defaultValue={q}
                placeholder="Name or mobile number"
                className="w-full rounded-xl border border-slate-300 bg-white px-3 py-2.5 text-sm text-slate-900 outline-none focus:border-[#0b3b82] focus:ring-1 focus:ring-[#0b3b82]"
              />
              <button type="submit" className="w-full rounded-xl bg-[#0b3b82] px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-[#092f68]">
                Search Customer
              </button>
            </form>
          </section>

          <section className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
            <div className="border-b border-slate-200 px-5 py-4">
              <p className="text-xs font-semibold uppercase tracking-[0.14em] text-slate-500">Results</p>
            </div>
            <div className="max-h-[420px] divide-y divide-slate-100 overflow-y-auto">
              {customers.length === 0 ? (
                <p className="p-5 text-sm text-slate-600">No matching customers found.</p>
              ) : (
                customers.map((customer) => (
                  <Link
                    key={customer.id}
                    href={`/dashboard/agent/digilocker?customerId=${customer.id}${q ? `&q=${encodeURIComponent(q)}` : ''}`}
                    className={`block px-5 py-4 text-sm transition hover:bg-slate-50 ${selectedCustomer?.id === customer.id ? 'bg-blue-50' : 'bg-white'}`}
                  >
                    <span className="font-semibold text-slate-950">{customer.name}</span>
                    <span className="mt-1 block text-xs text-slate-600">{customer.mobile}</span>
                    <span className="mt-1 block text-xs text-slate-500">{[customer.villageTown, customer.taluka, customer.district].filter(Boolean).join(', ') || 'Location not recorded'}</span>
                  </Link>
                ))
              )}
            </div>
          </section>
        </aside>

        <main className="space-y-4">
          {error ? (
            <section className="rounded-2xl border border-rose-200 bg-rose-50 p-4 text-sm font-medium text-rose-800">{error}</section>
          ) : null}

          {!selectedCustomer ? (
            <section className="rounded-2xl border border-slate-200 bg-white p-8 text-center text-slate-600 shadow-sm">
              👈 Select a customer from the left list to open their secure document folder.
            </section>
          ) : (
            <DigiLockerTabbedView
              selectedCustomer={selectedCustomer}
              customerDocumentTypes={CUSTOMER_DOCUMENT_TYPES}
              uploadAction={uploadCustomerFolderDocument}
              formatFileSize={formatFileSize}
              formatDateTime={formatModuleDateTime}
              getTypeLabel={getCustomerDocumentTypeLabel}
            />
          )}
        </main>
      </div>
    </section>
  );
}
