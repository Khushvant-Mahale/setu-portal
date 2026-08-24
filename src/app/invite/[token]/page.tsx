import Link from 'next/link';
import { prisma } from '@/lib/prisma';
import { getCurrentUser } from '@/lib/auth';
import { ClaimInviteButton } from './claim-button';

type Props = {
  params: Promise<{ token: string }>;
};

export default async function PublicInvitePage({ params }: Props) {
  const { token } = await params;
  const currentUser = await getCurrentUser();

  const invite = await prisma.applicationInvite.findUnique({
    where: { token },
    include: {
      application: {
        select: {
          applicationNo: true,
          currentStatus: true,
          district: true,
          routingMode: true,
          createdAt: true,
          service: { select: { name: true, description: true } },
          applicant: { select: { name: true } },
          submittedBy: { select: { name: true, district: true } },
        },
      },
    },
  });

  const isExpired = invite ? invite.expiresAt < new Date() : false;
  const isClaimed = invite ? invite.claimedById !== null : false;

  // Determine gating state
  const isLoggedIn = Boolean(currentUser);
  const canClaim = isLoggedIn && !isExpired && !isClaimed && invite !== null;

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-900 via-indigo-950 to-slate-900 px-4 py-10">
      <div className="mx-auto max-w-lg">

        {/* Header */}
        <div className="mb-6 text-center">
          <div className="mb-2 inline-block rounded-2xl bg-indigo-600/20 px-4 py-2 text-indigo-300 text-sm font-semibold tracking-wide border border-indigo-500/30">
            SETU Portal · Application Invite
          </div>
          <h1 className="mt-2 text-2xl font-bold text-white">You&rsquo;ve received an application</h1>
          <p className="mt-1 text-sm text-slate-400">Review the details below to claim and start processing.</p>
        </div>

        {/* Error states */}
        {!invite && (
          <div className="rounded-2xl border border-red-500/30 bg-red-900/20 p-6 text-center">
            <p className="text-4xl mb-3">🔍</p>
            <p className="font-semibold text-red-300">Invite not found</p>
            <p className="mt-1 text-sm text-red-400">This invite link is invalid or has been removed.</p>
          </div>
        )}

        {invite && isExpired && (
          <div className="rounded-2xl border border-amber-500/30 bg-amber-900/20 p-6 text-center">
            <p className="text-4xl mb-3">⏰</p>
            <p className="font-semibold text-amber-300">This invite has expired</p>
            <p className="mt-1 text-sm text-amber-400">
              This link was valid until{' '}
              {new Intl.DateTimeFormat('en-IN', { dateStyle: 'medium' }).format(invite.expiresAt)}.
              Contact the sender for a new link.
            </p>
          </div>
        )}

        {invite && !isExpired && isClaimed && (
          <div className="rounded-2xl border border-slate-500/30 bg-slate-800/40 p-6 text-center">
            <p className="text-4xl mb-3">✅</p>
            <p className="font-semibold text-slate-200">This application has already been claimed</p>
            <p className="mt-1 text-sm text-slate-400">
              Another operator has already claimed this application.
            </p>
          </div>
        )}

        {invite && !isExpired && !isClaimed && (
          <div className="space-y-5">
            {/* Application Card — Always clearly visible */}
            <div className="rounded-2xl border border-white/10 bg-white/5 backdrop-blur-sm p-6 space-y-4">
              <div>
                <p className="text-xs uppercase tracking-[0.08em] text-indigo-400 font-semibold mb-1">Service Requested</p>
                <p className="font-bold text-white text-xl">{invite.application.service.name}</p>
                {invite.application.service.description && (
                  <p className="mt-1 text-xs text-slate-400">{invite.application.service.description}</p>
                )}
              </div>

              <div className="grid grid-cols-2 gap-3 text-sm pt-1">
                <div className="rounded-xl bg-white/5 border border-white/10 p-3">
                  <p className="text-[10px] uppercase tracking-wide text-slate-400 mb-0.5">Applicant</p>
                  <p className="font-semibold text-white">{invite.application.applicant.name}</p>
                </div>
                <div className="rounded-xl bg-white/5 border border-white/10 p-3">
                  <p className="text-[10px] uppercase tracking-wide text-slate-400 mb-0.5">Target District</p>
                  <p className="font-semibold text-white">{invite.application.district ?? '—'}</p>
                </div>
                <div className="rounded-xl bg-white/5 border border-white/10 p-3">
                  <p className="text-[10px] uppercase tracking-wide text-slate-400 mb-0.5">Sent By</p>
                  <p className="font-semibold text-white">{invite.application.submittedBy?.name ?? '—'}</p>
                </div>
                <div className="rounded-xl bg-white/5 border border-white/10 p-3">
                  <p className="text-[10px] uppercase tracking-wide text-slate-400 mb-0.5">Submitted On</p>
                  <p className="font-semibold text-white">
                    {new Intl.DateTimeFormat('en-IN', { dateStyle: 'medium' }).format(invite.application.createdAt)}
                  </p>
                </div>
              </div>

              <div className="rounded-xl border border-amber-500/30 bg-amber-500/10 px-4 py-2.5 text-xs text-amber-300 flex items-center justify-between">
                <span>⏰ Link Expires:</span>
                <span className="font-semibold">
                  {new Intl.DateTimeFormat('en-IN', { dateStyle: 'long' }).format(invite.expiresAt)}
                </span>
              </div>
            </div>

            {/* Action Call Section Below Card */}
            {!isLoggedIn ? (
              <div className="rounded-2xl border border-indigo-500/30 bg-indigo-950/60 p-6 text-center space-y-4 shadow-xl">
                <div>
                  <p className="text-lg font-bold text-white">Log in or Register to Claim</p>
                  <p className="mt-1 text-xs text-slate-300">
                    To claim application <span className="font-mono text-indigo-300 font-semibold">{invite.application.applicationNo}</span> and start processing it, please log in or create an account below.
                  </p>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-2">
                  <Link
                    href={`/login?redirect=/invite/${token}`}
                    id="invite-login-btn"
                    className="flex items-center justify-center rounded-xl bg-indigo-600 px-5 py-3 text-sm font-bold text-white shadow-lg transition hover:bg-indigo-500"
                  >
                    Log In to Claim
                  </Link>
                  <Link
                    href={`/register?redirect=/invite/${token}`}
                    id="invite-register-btn"
                    className="flex items-center justify-center rounded-xl border border-white/20 bg-white/10 px-5 py-3 text-sm font-bold text-white transition hover:bg-white/20"
                  >
                    Create Account
                  </Link>
                </div>
              </div>
            ) : (
              canClaim && (
                <ClaimInviteButton token={token} applicationNo={invite.application.applicationNo} />
              )
            )}

            {isLoggedIn && (
              <p className="text-center text-xs text-slate-500">
                Logged in as <span className="text-slate-300 font-medium">{currentUser!.name}</span>
              </p>
            )}
          </div>
        )}
      </div>
    </div>
  );
}
