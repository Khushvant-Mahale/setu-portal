import Link from 'next/link';
import { redirect } from 'next/navigation';
import { getCurrentUser } from '@/lib/auth';
import { prisma } from '@/lib/prisma';
import { CopyInviteLinkButton } from '@/components/dashboard/agent/copy-invite-link-button';

type Props = {
  params: Promise<{ applicationNo: string }>;
  searchParams: Promise<{ token?: string }>;
};

export default async function InviteSharePage({ params, searchParams }: Props) {
  const [{ applicationNo }, { token }] = await Promise.all([params, searchParams]);
  const user = await getCurrentUser();

  if (!user || user.role !== 'CYBER_AGENT') {
    redirect('/login');
  }

  if (!token) {
    redirect(`/dashboard/agent/applications/${applicationNo}`);
  }

  const appRecord = await prisma.application.findFirst({
    where: { applicationNo, submittedById: user.id },
    select: { id: true },
  });

  if (!appRecord) {
    redirect(`/dashboard/agent/applications/${applicationNo}`);
  }

  const invite = await prisma.applicationInvite.findFirst({
    where: {
      token,
      createdById: user.id,
      applicationId: appRecord.id,
    },
    include: {
      application: {
        select: {
          applicationNo: true,
          service: { select: { name: true } },
          applicant: { select: { name: true } },
        },
      },
    },
  });

  if (!invite) {
    redirect(`/dashboard/agent/applications/${applicationNo}`);
  }

  const baseUrl = process.env.NEXT_PUBLIC_BASE_URL ?? 'http://localhost:3000';
  const inviteUrl = `${baseUrl}/invite/${token}`;
  const whatsappText = encodeURIComponent(
    `Hi! An application has been prepared for you on the SETU Portal.\n\nService: ${invite.application.service.name}\nApplicant: ${invite.application.applicant.name}\n\nClick the link below to view and claim it:\n${inviteUrl}\n\nThis link expires in 7 days.`,
  );

  return (
    <section className="space-y-6">
      {/* Success banner */}
      <div className="rounded-2xl border border-green-300 bg-green-50 p-5">
        <div className="flex items-start gap-3">
          <span className="text-3xl">✅</span>
          <div>
            <p className="text-lg font-bold text-green-800">Application submitted with invite link!</p>
            <p className="mt-1 text-sm text-green-700">
              Share the link below with the person who will process this application. They will be
              prompted to log in or create an account when they open it.
            </p>
          </div>
        </div>
      </div>

      {/* Application summary */}
      <div className="rounded-2xl border border-slate-200 bg-white p-5">
        <p className="mb-3 text-xs uppercase tracking-[0.08em] text-slate-500">Application Details</p>
        <div className="grid grid-cols-1 gap-3 text-sm sm:grid-cols-2">
          <div>
            <p className="text-xs text-slate-500">Application No</p>
            <p className="font-mono font-semibold text-slate-900">{invite.application.applicationNo}</p>
          </div>
          <div>
            <p className="text-xs text-slate-500">Service</p>
            <p className="font-semibold text-slate-900">{invite.application.service.name}</p>
          </div>
          <div>
            <p className="text-xs text-slate-500">Applicant</p>
            <p className="font-semibold text-slate-900">{invite.application.applicant.name}</p>
          </div>
          <div>
            <p className="text-xs text-slate-500">Link Expires</p>
            <p className="font-semibold text-slate-900">
              {new Intl.DateTimeFormat('en-IN', { dateStyle: 'medium' }).format(invite.expiresAt)}
            </p>
          </div>
        </div>
      </div>

      {/* Invite link card */}
      <div className="space-y-4 rounded-2xl border border-indigo-300 bg-indigo-50 p-5">
        <p className="text-xs font-semibold uppercase tracking-[0.08em] text-indigo-700">🔗 Shareable Invite Link</p>
        <div className="flex items-center gap-2 rounded-xl border border-indigo-200 bg-white px-3 py-2">
          <span
            id="invite-link-text"
            className="flex-1 select-all break-all font-mono text-sm text-indigo-900"
          >
            {inviteUrl}
          </span>
          <CopyInviteLinkButton text={inviteUrl} />
        </div>

        {/* Share buttons */}
        <div className="flex flex-wrap gap-3">
          <a
            href={`https://wa.me/?text=${whatsappText}`}
            target="_blank"
            rel="noopener noreferrer"
            id="whatsapp-share-btn"
            className="flex items-center gap-2 rounded-xl bg-green-500 px-4 py-2.5 text-sm font-semibold text-white shadow-sm transition hover:bg-green-600"
          >
            <span>📱</span> Share on WhatsApp
          </a>
          <a
            href={`mailto:?subject=SETU Portal - Application Invite&body=${whatsappText}`}
            id="email-share-btn"
            className="flex items-center gap-2 rounded-xl border border-slate-300 bg-white px-4 py-2.5 text-sm font-semibold text-slate-700 transition hover:bg-slate-50"
          >
            <span>📧</span> Share via Email
          </a>
        </div>

        <p className="text-[11px] text-indigo-600 font-medium">
          💡 When the recipient opens the link, they can view application details and log in or register to claim and process it. This link expires in 7 days.
        </p>
      </div>

      {/* Nav actions */}
      <div className="flex gap-3">
        <Link
          href={`/dashboard/agent/applications/${applicationNo}`}
          className="rounded-xl border border-slate-300 bg-white px-4 py-2.5 text-sm font-semibold text-slate-700 transition hover:bg-slate-50"
        >
          View Application
        </Link>
        <Link
          href="/dashboard/agent/applications"
          className="rounded-xl bg-indigo-600 px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-indigo-700"
        >
          Back to Applications
        </Link>
      </div>
    </section>
  );
}
