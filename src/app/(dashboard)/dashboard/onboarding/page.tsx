import { redirect } from 'next/navigation';
import { getCurrentUser } from '@/lib/auth';
import { getActiveDistricts } from '@/lib/master-data';
import { ROLE_HOME_PATH } from '@/lib/rbac';
import { SubmitButton } from '@/components/dashboard/submit-button';
import { submitOnboarding } from './actions';
import { LocationSelector } from '@/components/dashboard/location-selector';

type OnboardingPageProps = {
  searchParams?: Promise<{
    error?: string;
    district?: string;
    taluka?: string;
  }>;
};

const ONBOARDING_DOCS = [
  { key: 'aadhaar', label: 'Aadhaar Card', hint: 'Front & back scan, clear and readable.' },
  { key: 'pan', label: 'PAN Card', hint: 'Clearly showing name and PAN number.' },
  { key: 'police_clearance', label: 'Police Clearance Certificate', hint: 'Issued within last 6 months.' },
  { key: 'company_agreement', label: 'Company Agreement / Stamp', hint: 'Signed agreement or authorization stamp.' },
  { key: 'affidavit', label: 'General Affidavit', hint: 'Notarized general affidavit.' },
] as const;

function SectionHeader({ step, title }: { step: string; title: string }) {
  return (
    <div className="flex items-center gap-3 border-b border-slate-200 pb-3">
      <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-blue-600 text-xs font-bold text-white">
        {step}
      </span>
      <h3 className="text-sm font-bold uppercase tracking-wider text-slate-700">{title}</h3>
    </div>
  );
}

export default async function OnboardingPage({ searchParams }: OnboardingPageProps) {
  const user = await getCurrentUser();
  const resolvedSearchParams = await searchParams;

  if (!user || (user.role !== 'CYBER_AGENT' && user.role !== 'PROCESSOR')) {
    redirect('/login');
  }

  // Already onboarded → go to dashboard
  if (user.onboarded) {
    redirect(ROLE_HOME_PATH[user.role]);
  }

  const districts = await getActiveDistricts();
  const errorMessage = resolvedSearchParams?.error;

  const status = user.onboardingStatus ?? 'NOT_STARTED';

  // ── PENDING REVIEW STATE ──────────────────────────────────────────────────
  if (status === 'PENDING_REVIEW') {
    return (
      <div className="flex min-h-[85vh] items-center justify-center py-10 px-4">
        <div className="w-full max-w-lg rounded-3xl border border-amber-200 bg-amber-50 p-8 shadow-xl text-center">
          <div className="mx-auto mb-4 flex h-16 w-16 items-center justify-center rounded-full bg-amber-100 border-2 border-amber-300">
            <svg className="h-8 w-8 text-amber-600" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.5}>
              <path strokeLinecap="round" strokeLinejoin="round" d="M12 6v6l4 2m6-2a10 10 0 11-20 0 10 10 0 0120 0z" />
            </svg>
          </div>
          <p className="text-xs font-bold uppercase tracking-[0.2em] text-amber-700">Verification In Progress</p>
          <h2 className="mt-2 text-2xl font-bold text-slate-900">Pending Admin Review</h2>
          <p className="mt-3 text-sm text-slate-600 leading-relaxed">
            Your onboarding request has been submitted successfully. An administrator will review your documents and profile information.
          </p>
          <div className="mt-6 rounded-xl border border-amber-200 bg-white p-4 text-left space-y-2">
            <p className="text-xs font-bold uppercase tracking-wider text-slate-500">What happens next?</p>
            <div className="flex items-start gap-2 text-sm text-slate-600">
              <span className="mt-0.5 text-amber-500">•</span>
              Admin will verify your submitted documents
            </div>
            <div className="flex items-start gap-2 text-sm text-slate-600">
              <span className="mt-0.5 text-amber-500">•</span>
              You will receive an in-app notification on approval
            </div>
            <div className="flex items-start gap-2 text-sm text-slate-600">
              <span className="mt-0.5 text-amber-500">•</span>
              After approval, log out and log back in to access the dashboard
            </div>
          </div>
          <p className="mt-5 text-xs text-slate-500">
            For urgent queries, contact your administrator directly.
          </p>
        </div>
      </div>
    );
  }

  // ── FORM (NEW or REJECTED) ─────────────────────────────────────────────────
  return (
    <div className="flex min-h-[80vh] items-start justify-center py-10 px-4">
      <div className="w-full max-w-3xl rounded-3xl border border-slate-200 bg-white shadow-xl overflow-hidden">
        {/* Header */}
        <div className="bg-gradient-to-r from-blue-700 to-indigo-700 px-8 py-7 text-white">
          <p className="text-xs font-bold uppercase tracking-[0.2em] text-blue-200">
            First-Time Sign-In Verification
          </p>
          <h2 className="mt-1 text-2xl font-bold">Portal Onboarding</h2>
          <p className="mt-1.5 text-sm text-blue-100">
            Complete your profile, upload required KYC documents, and submit for admin verification to activate your workspace.
          </p>
        </div>

        <div className="p-6 sm:p-8 space-y-8">
          {/* Rejection notice */}
          {status === 'REJECTED' && user.onboardingRejectionNote && (
            <div className="rounded-xl border border-rose-200 bg-rose-50 px-5 py-4">
              <p className="text-xs font-bold uppercase tracking-wider text-rose-700 mb-1">
                ✗ Previous Submission Rejected
              </p>
              <p className="text-sm text-rose-800">{user.onboardingRejectionNote}</p>
              <p className="mt-2 text-xs text-rose-600">
                Please correct the issues above and resubmit your application.
              </p>
            </div>
          )}

          {/* General error */}
          {errorMessage && (
            <div className="rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-800">
              {decodeURIComponent(errorMessage)}
            </div>
          )}

          <form action={submitOnboarding} className="space-y-8">

            {/* ─── SECTION 1: Personal Info ─── */}
            <section className="space-y-5">
              <SectionHeader step="1" title="Personal Information" />
              <div className="grid gap-5 sm:grid-cols-2">
                <label className="block text-xs font-semibold uppercase tracking-wider text-slate-600">
                  <span className="mb-1.5 block">Full Name <span className="text-rose-500">*</span></span>
                  <input
                    name="name"
                    type="text"
                    defaultValue={user.name}
                    required
                    className="w-full rounded-xl border border-slate-300 bg-white px-4 py-3 text-sm font-medium text-slate-900 outline-none focus:border-blue-500 focus:ring-1 focus:ring-blue-500"
                    placeholder="Enter your full name"
                  />
                </label>

                <label className="block text-xs font-semibold uppercase tracking-wider text-slate-600">
                  <span className="mb-1.5 block">Date of Birth <span className="text-rose-500">*</span></span>
                  <input
                    name="dob"
                    type="date"
                    required
                    className="w-full rounded-xl border border-slate-300 bg-white px-4 py-3 text-sm font-medium text-slate-900 outline-none focus:border-blue-500 focus:ring-1 focus:ring-blue-500"
                  />
                </label>

                <label className="block text-xs font-semibold uppercase tracking-wider text-slate-600">
                  <span className="mb-1.5 block">MahaOnline ID / CSC ID <span className="text-rose-500">*</span></span>
                  <input
                    name="mahaOnlineId"
                    type="text"
                    required
                    defaultValue={user.mahaOnlineId ?? ''}
                    className="w-full rounded-xl border border-slate-300 bg-white px-4 py-3 text-sm font-medium text-slate-900 outline-none focus:border-blue-500 focus:ring-1 focus:ring-blue-500"
                    placeholder="MahaOnline ID or CSC ID"
                  />
                  <span className="mt-1 block text-[11px] font-normal text-slate-500 lowercase tracking-normal">
                    Enter either your MahaOnline ID or CSC ID.
                  </span>
                </label>

                <label className="block text-xs font-semibold uppercase tracking-wider text-slate-600">
                  <span className="mb-1.5 block">Profile Picture <span className="text-rose-500">*</span></span>
                  <input
                    name="avatar"
                    type="file"
                    accept="image/*"
                    required
                    className="w-full rounded-xl border border-slate-300 bg-white px-4 py-2.5 text-sm font-medium text-slate-900 outline-none file:mr-4 file:rounded-lg file:border-0 file:bg-blue-50 file:px-3 file:py-1.5 file:text-xs file:font-semibold file:text-blue-700 hover:file:bg-blue-100"
                  />
                  <span className="mt-1 block text-[11px] font-normal text-slate-500 lowercase tracking-normal">JPEG, PNG, or WEBP. Max 5MB.</span>
                </label>
              </div>
            </section>

            {/* ─── SECTION 2: Location ─── */}
            <section className="space-y-5">
              <SectionHeader step="2" title="Operating Location" />
              <LocationSelector 
                districts={districts}
                defaultDistrict={user.district ?? ''}
                defaultTaluka={user.taluka ?? ''}
                defaultVillageTown={user.villageTown ?? ''}
              />
            </section>

            {/* ─── SECTION 3: KYC Documents ─── */}
            <section className="space-y-5">
              <SectionHeader step="3" title="KYC Document Upload" />
              <p className="text-xs text-slate-500">
                All 5 documents are required. Accepted formats: JPEG, PNG, or PDF. Max 5MB each.
              </p>
              <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
                {ONBOARDING_DOCS.map((doc) => (
                  <div key={doc.key} className="rounded-xl border border-slate-200 bg-slate-50/60 p-4">
                    <p className="text-xs font-bold uppercase tracking-wider text-slate-700">
                      {doc.label} <span className="text-rose-500">*</span>
                    </p>
                    <p className="mt-0.5 text-[11px] text-slate-500">{doc.hint}</p>
                    <input
                      name={doc.key}
                      type="file"
                      accept="image/jpeg,image/png,image/webp,application/pdf"
                      required
                      className="mt-2.5 block w-full rounded-lg border border-slate-200 bg-white px-2.5 py-2 text-xs text-slate-700 file:mr-3 file:rounded-lg file:border-0 file:bg-blue-50 file:px-2.5 file:py-1 file:text-xs file:font-semibold file:text-blue-700 hover:file:bg-blue-100"
                    />
                  </div>
                ))}
              </div>
            </section>

            {/* ─── SECTION 4: Terms ─── */}
            <section className="space-y-4">
              <SectionHeader step="4" title="Terms of Use & Code of Conduct" />
              <div className="rounded-xl border border-slate-200 bg-slate-50 p-4">
                <div className="max-h-36 overflow-y-auto rounded-lg border border-slate-200 bg-white p-3 text-xs leading-5 text-slate-600">
                  <p className="font-semibold text-slate-800">1. Verification of Citizen Submissions</p>
                  <p className="mt-1">
                    As a registered operator, you agree to scrutinize all uploaded document copies and applicant information for accuracy before final submission.
                  </p>
                  <p className="mt-3 font-semibold text-slate-800">2. Compliance with Pricing Rules</p>
                  <p className="mt-1">
                    You agree to comply with the official service charges and split distributions configured for each service. Charging citizen applicants excessive fees outside of the portal rules is strictly prohibited.
                  </p>
                  <p className="mt-3 font-semibold text-slate-800">3. Data Confidentiality & Security</p>
                  <p className="mt-1">
                    You will maintain absolute confidentiality of all applicant data, Aadhaar details, and private customer documents accessed during portal operations.
                  </p>
                  <p className="mt-3 font-semibold text-slate-800">4. Right of Revocation</p>
                  <p className="mt-1">
                    The portal administrator reserves the absolute right to freeze account access, withhold settlements, or blacklist operators violating these guidelines.
                  </p>
                </div>

                <label className="mt-4 flex items-start gap-2.5 text-xs text-slate-800">
                  <input
                    name="termsAccepted"
                    type="checkbox"
                    required
                    className="mt-0.5 rounded border-slate-300 text-blue-600 focus:ring-blue-500"
                  />
                  <span className="font-medium">
                    I have read and agree to follow the Terms of Use, Service Fee guidelines, and Code of Conduct.
                  </span>
                </label>
              </div>
            </section>

            <SubmitButton
              idleLabel="Submit for Admin Verification"
              pendingLabel="Uploading documents and submitting..."
              className="w-full rounded-2xl bg-blue-600 py-3.5 text-sm font-bold text-white shadow-md transition hover:bg-blue-700"
            />
          </form>
        </div>
      </div>
    </div>
  );
}
