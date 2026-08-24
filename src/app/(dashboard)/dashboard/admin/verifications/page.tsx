import Link from 'next/link';
import { redirect } from 'next/navigation';
import { getCurrentUser } from '@/lib/auth';
import { prisma } from '@/lib/prisma';
import { ApproveRejectButtons } from '@/components/dashboard/admin/approve-reject-buttons';

export const dynamic = 'force-dynamic';

async function getPendingVerifications() {
  return prisma.user.findMany({
    where: {
      onboardingStatus: 'PENDING_REVIEW',
    },
    select: {
      id: true,
      name: true,
      email: true,
      phone: true,
      role: true,
      district: true,
      taluka: true,
      villageTown: true,
      mahaOnlineId: true,
      cscId: true,
      createdAt: true,
      onboardingDocuments: {
        select: {
          id: true,
          documentType: true,
          fileName: true,
          fileUrl: true,
          mimeType: true,
          createdAt: true,
        },
        orderBy: { createdAt: 'asc' },
      },
    },
    orderBy: { createdAt: 'asc' },
  });
}

const DOC_LABELS: Record<string, string> = {
  AADHAAR_CARD: 'Aadhaar Card',
  PAN_CARD: 'PAN Card',
  POLICE_CLEARANCE: 'Police Clearance',
  COMPANY_AGREEMENT: 'Company Agreement',
  GENERAL_AFFIDAVIT: 'General Affidavit',
};

function formatDate(d: Date) {
  return new Intl.DateTimeFormat('en-IN', { dateStyle: 'medium', timeStyle: 'short' }).format(d);
}

export default async function AdminVerificationsPage() {
  const user = await getCurrentUser();

  if (!user || user.role !== 'ADMIN') {
    redirect('/login');
  }

  const pending = await getPendingVerifications();

  return (
    <section className="space-y-6">
      {/* Header */}
      <header className="rounded-2xl border border-blue-200/80 bg-gradient-to-r from-blue-50/90 via-indigo-50/50 to-white p-6 shadow-sm border-t-4 border-t-blue-600">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <p className="text-xs font-bold uppercase tracking-[0.16em] text-blue-700">
              Admin Panel
            </p>
            <h3 className="mt-1 text-2xl font-bold text-slate-950">Agent Verification Requests</h3>
            <p className="mt-1 text-sm text-slate-600">
              Review submitted onboarding documents and approve or reject agent registrations.
            </p>
          </div>
          <div className="flex items-center gap-3">
            <div className="rounded-xl bg-amber-100 border border-amber-200 px-4 py-2.5 text-center">
              <p className="text-xs font-bold uppercase tracking-wider text-amber-700">Pending</p>
              <p className="text-2xl font-extrabold text-amber-800">{pending.length}</p>
            </div>
          </div>
        </div>
      </header>

      {pending.length === 0 ? (
        <div className="rounded-2xl border border-slate-200 bg-white p-12 text-center shadow-sm">
          <div className="mx-auto mb-4 flex h-14 w-14 items-center justify-center rounded-full bg-emerald-100">
            <svg className="h-7 w-7 text-emerald-600" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.5}>
              <path strokeLinecap="round" strokeLinejoin="round" d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z" />
            </svg>
          </div>
          <h4 className="text-lg font-bold text-slate-800">All Clear</h4>
          <p className="mt-1 text-sm text-slate-500">No pending verification requests at this time.</p>
        </div>
      ) : (
        <div className="space-y-6">
          {pending.map((agent) => (
            <div
              key={agent.id}
              className="rounded-2xl border border-slate-200 bg-white shadow-sm overflow-hidden"
            >
              {/* Agent Header */}
              <div className="border-b border-slate-100 bg-slate-50/60 px-6 py-4 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                <div className="flex items-center gap-4">
                  <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-blue-100 border border-blue-200">
                    <span className="text-base font-bold text-blue-700">
                      {agent.name.charAt(0).toUpperCase()}
                    </span>
                  </div>
                  <div>
                    <p className="font-bold text-slate-900">{agent.name}</p>
                    <p className="text-xs text-slate-500 font-medium">
                      {agent.phone} • {agent.email}
                    </p>
                    <p className="text-xs text-slate-400 font-medium mt-0.5">
                      Submitted: {formatDate(agent.createdAt)}
                    </p>
                  </div>
                </div>
                <ApproveRejectButtons userId={agent.id} agentName={agent.name} />
              </div>

              {/* Agent Details */}
              <div className="px-6 py-4 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
                <div>
                  <p className="text-[10px] font-bold uppercase tracking-wider text-slate-400">Role</p>
                  <p className="mt-0.5 text-sm font-semibold text-slate-700">
                    {agent.role.replace(/_/g, ' ')}
                  </p>
                </div>
                <div>
                  <p className="text-[10px] font-bold uppercase tracking-wider text-slate-400">Location</p>
                  <p className="mt-0.5 text-sm font-semibold text-slate-700">
                    {[agent.villageTown, agent.taluka, agent.district].filter(Boolean).join(', ') || 'Not set'}
                  </p>
                </div>
                <div>
                  <p className="text-[10px] font-bold uppercase tracking-wider text-slate-400">MahaOnline / CSC ID</p>
                  <p className="mt-0.5 text-sm font-semibold text-slate-700 font-mono">
                    {agent.mahaOnlineId || agent.cscId || '—'}
                  </p>
                </div>
                <div>
                  <p className="text-[10px] font-bold uppercase tracking-wider text-slate-400">Documents</p>
                  <p className="mt-0.5 text-sm font-semibold text-slate-700">
                    {agent.onboardingDocuments.length} / 5 uploaded
                  </p>
                </div>
              </div>

              {/* Documents */}
              {agent.onboardingDocuments.length > 0 && (
                <div className="border-t border-slate-100 px-6 py-4">
                  <p className="text-xs font-bold uppercase tracking-wider text-slate-500 mb-3">
                    Submitted Documents
                  </p>
                  <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-5">
                    {agent.onboardingDocuments.map((doc) => (
                      <Link
                        key={doc.id}
                        href={`/api/files/${doc.fileUrl}`}
                        target="_blank"
                        className="group flex items-center gap-2.5 rounded-xl border border-slate-200 bg-slate-50 p-3 hover:border-blue-300 hover:bg-blue-50 transition"
                      >
                        <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-white border border-slate-200 group-hover:border-blue-200">
                          {doc.mimeType === 'application/pdf' ? (
                            <svg className="h-4 w-4 text-rose-500" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.5}>
                              <path strokeLinecap="round" strokeLinejoin="round" d="M19.5 14.25v-2.625a3.375 3.375 0 00-3.375-3.375h-1.5A1.125 1.125 0 0113.5 7.125v-1.5a3.375 3.375 0 00-3.375-3.375H8.25m0 12.75h7.5m-7.5 3H12M10.5 2.25H5.625c-.621 0-1.125.504-1.125 1.125v17.25c0 .621.504 1.125 1.125 1.125h12.75c.621 0 1.125-.504 1.125-1.125V11.25a9 9 0 00-9-9z" />
                            </svg>
                          ) : (
                            <svg className="h-4 w-4 text-blue-500" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.5}>
                              <path strokeLinecap="round" strokeLinejoin="round" d="M2.25 15.75l5.159-5.159a2.25 2.25 0 013.182 0l5.159 5.159m-1.5-1.5l1.409-1.409a2.25 2.25 0 013.182 0l2.909 2.909m-18 3.75h16.5a1.5 1.5 0 001.5-1.5V6a1.5 1.5 0 00-1.5-1.5H3.75A1.5 1.5 0 002.25 6v12a1.5 1.5 0 001.5 1.5zm10.5-11.25h.008v.008h-.008V8.25zm.375 0a.375.375 0 11-.75 0 .375.375 0 01.75 0z" />
                            </svg>
                          )}
                        </div>
                        <div className="min-w-0">
                          <p className="text-[11px] font-bold text-slate-700 truncate">
                            {DOC_LABELS[doc.documentType] ?? doc.documentType}
                          </p>
                          <p className="text-[10px] text-blue-600 group-hover:underline">View →</p>
                        </div>
                      </Link>
                    ))}
                  </div>
                </div>
              )}
            </div>
          ))}
        </div>
      )}
    </section>
  );
}
