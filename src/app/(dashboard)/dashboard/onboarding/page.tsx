import { redirect } from 'next/navigation';
import { getCurrentUser } from '@/lib/auth';
import { getActiveDistricts } from '@/lib/master-data';
import { ROLE_HOME_PATH } from '@/lib/rbac';
import { SubmitButton } from '@/components/dashboard/submit-button';
import { submitOnboarding } from './actions';

type OnboardingPageProps = {
  searchParams?: Promise<{
    error?: string;
  }>;
};

export default async function OnboardingPage({ searchParams }: OnboardingPageProps) {
  const user = await getCurrentUser();
  const resolvedSearchParams = await searchParams;

  if (!user || (user.role !== 'CYBER_AGENT' && user.role !== 'PROCESSOR')) {
    redirect('/login');
  }

  // Redirect if they are already verified/onboarded
  if (user.onboarded) {
    redirect(ROLE_HOME_PATH[user.role]);
  }

  const districts = await getActiveDistricts();
  const errorMessage = resolvedSearchParams?.error;

  return (
    <div className="flex min-h-[80vh] items-center justify-center py-10 px-4">
      <div className="w-full max-w-2xl rounded-3xl border border-slate-200 bg-white p-6 shadow-xl sm:p-8">
        <header className="text-center">
          <p className="text-xs font-bold uppercase tracking-[0.2em] text-blue-600">First-Time Sign-In Verification</p>
          <h2 className="mt-2 text-2xl font-bold text-slate-900 sm:text-3xl">Portal Onboarding</h2>
          <p className="mt-2 text-sm text-slate-600">
            Please verify your basic information and accept the portal terms to activate your workspace access.
          </p>
        </header>

        {errorMessage ? (
          <div className="mt-6 rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-800">
            {decodeURIComponent(errorMessage)}
          </div>
        ) : null}

        <form action={submitOnboarding} className="mt-8 space-y-6" encType="multipart/form-data">
          <div className="grid gap-6 sm:grid-cols-2">
            <label className="block text-xs font-semibold uppercase tracking-wider text-slate-700">
              <span className="mb-1 block">Full Name</span>
              <input
                name="name"
                type="text"
                defaultValue={user.name}
                required
                className="w-full rounded-xl border border-slate-300 bg-white px-4 py-3 text-sm font-medium text-slate-900 outline-none focus:border-blue-500 focus:ring-1 focus:ring-blue-500"
                placeholder="Enter your full name"
              />
            </label>

            <label className="block text-xs font-semibold uppercase tracking-wider text-slate-700">
              <span className="mb-1 block">Date of Birth</span>
              <input
                name="dob"
                type="date"
                required
                className="w-full rounded-xl border border-slate-300 bg-white px-4 py-3 text-sm font-medium text-slate-900 outline-none focus:border-blue-500 focus:ring-1 focus:ring-blue-500"
              />
            </label>

            <label className="block text-xs font-semibold uppercase tracking-wider text-slate-700">
              <span className="mb-1 block">District / जिल्हा</span>
              <select
                name="district"
                required
                className="w-full rounded-xl border border-slate-300 bg-white px-4 py-3 text-sm font-medium text-slate-900 outline-none focus:border-blue-500 focus:ring-1 focus:ring-blue-500"
              >
                <option value="">Select your operating district</option>
                {districts.map((d) => (
                  <option key={d.id} value={d.nameEn}>
                    {d.nameEn} {d.nameMr ? `/ ${d.nameMr}` : ''}
                  </option>
                ))}
              </select>
            </label>

            <label className="block text-xs font-semibold uppercase tracking-wider text-slate-700">
              <span className="mb-1 block">Profile Picture (Avatar)</span>
              <input
                name="avatar"
                type="file"
                accept="image/*"
                required
                className="w-full rounded-xl border border-slate-300 bg-white px-4 py-2.5 text-sm font-medium text-slate-900 outline-none file:mr-4 file:rounded-lg file:border-0 file:bg-blue-50 file:px-3 file:py-1.5 file:text-xs file:font-semibold file:text-blue-700 hover:file:bg-blue-100"
              />
              <span className="mt-1 block text-[11px] font-normal lowercase tracking-normal text-slate-500">
                JPEG, PNG, or WEBP. Max size 5MB.
              </span>
            </label>
          </div>

          <div className="rounded-2xl border border-slate-200 bg-slate-50 p-4">
            <h4 className="text-xs font-bold uppercase tracking-wider text-slate-800">Terms of Use & Code of Conduct</h4>
            <div className="mt-2 max-h-36 overflow-y-auto rounded-lg border border-slate-200 bg-white p-3 text-xs leading-5 text-slate-600">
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

          <SubmitButton
            idleLabel="Complete Onboarding & Verify Account"
            pendingLabel="Saving and verifying..."
            className="w-full rounded-2xl bg-blue-600 py-3.5 text-sm font-bold text-white shadow-md transition hover:bg-blue-700"
          />
        </form>
      </div>
    </div>
  );
}
