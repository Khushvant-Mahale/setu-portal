import { redirect } from 'next/navigation';
import { getCurrentUser } from '@/lib/auth';
import { getActiveDistricts } from '@/lib/master-data';
import { SubmitButton } from '@/components/dashboard/submit-button';
import { LocationSelector } from '@/components/dashboard/location-selector';
import { updateProfile, applyUserProfileThemeAction } from './actions';
import { ROLE_LABELS } from '@/lib/portal-config';
import { getPresetThemes, getSystemTheme } from '@/lib/theme';
import { ThemeSelectorClient } from '@/components/dashboard/profile/theme-selector-client';

type ProfilePageProps = {
  searchParams?: Promise<{
    status?: string;
    message?: string;
  }>;
};

export default async function ProfilePage({ searchParams }: ProfilePageProps) {
  const user = await getCurrentUser();
  const resolvedSearchParams = await searchParams;

  if (!user) {
    redirect('/login');
  }

  const [districts, presets, defaultTheme] = await Promise.all([
    getActiveDistricts(),
    getPresetThemes(),
    getSystemTheme(),
  ]);
  const isSuccess = resolvedSearchParams?.status === 'success';
  const hasMessage = Boolean(resolvedSearchParams?.message);

  const dobDate = user.dob ? new Date(user.dob) : null;
  const dobFormatted = dobDate 
    ? `${dobDate.getFullYear()}-${String(dobDate.getMonth() + 1).padStart(2, '0')}-${String(dobDate.getDate()).padStart(2, '0')}`
    : '';

  return (
    <section className="space-y-6">
      <header className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
        <p className="text-xs font-bold uppercase tracking-[0.16em] text-[#0b3b82]">Session Profile</p>
        <h3 className="mt-2 text-2xl font-semibold text-slate-950">My Account Profile</h3>
        <p className="mt-2 text-sm text-slate-700">
          Manage your personal details, operating location settings (District, Taluka, Village), and profile photo.
        </p>
      </header>

      {hasMessage ? (
        <div
          className={`rounded-xl border px-4 py-3 text-sm ${
            isSuccess ? 'border-emerald-300 bg-emerald-50 text-emerald-800' : 'border-rose-300 bg-rose-50 text-rose-800'
          }`}
        >
          {decodeURIComponent(resolvedSearchParams?.message ?? '')}
        </div>
      ) : null}

      <div className="grid gap-6 lg:grid-cols-3">
        {/* Left Column: Avatar & Summary Display card */}
        <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm flex flex-col items-center text-center">
          <p className="text-xs font-semibold uppercase tracking-wider text-slate-500 mb-4">Verification Photo</p>
          <div className="relative h-32 w-32 overflow-hidden rounded-full border-4 border-slate-100 shadow-md">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src="/api/users/avatar"
              alt={`${user.name}'s Avatar`}
              className="h-full w-full object-cover"
            />
          </div>
          <h4 className="mt-4 text-lg font-bold text-slate-950">{user.name}</h4>
          <span className="mt-1 rounded-full bg-blue-50 px-3 py-1 text-xs font-semibold text-blue-700">
            {ROLE_LABELS[user.role]}
          </span>

          <div className="mt-6 w-full space-y-2 border-t border-slate-100 pt-4 text-left text-xs leading-5 text-slate-600">
            <div className="flex justify-between">
              <span className="font-semibold">User ID:</span>
              <span className="font-mono text-slate-700">{user.id}</span>
            </div>
            <div className="flex justify-between">
              <span className="font-semibold">Mobile:</span>
              <span>+91 {user.phone ?? 'N/A'}</span>
            </div>
            <div className="flex justify-between">
              <span className="font-semibold">Email:</span>
              <span className="truncate max-w-[180px]">{user.email}</span>
            </div>
            <div className="flex justify-between">
              <span className="font-semibold">District:</span>
              <span className="font-medium text-slate-900">{user.district ?? 'Not configured'}</span>
            </div>
            <div className="flex justify-between">
              <span className="font-semibold">Taluka:</span>
              <span className="font-medium text-slate-900">{user.taluka ?? 'Not configured'}</span>
            </div>
            <div className="flex justify-between">
              <span className="font-semibold">Village / Town:</span>
              <span className="font-medium text-slate-900">{user.villageTown ?? 'Not configured'}</span>
            </div>
            <div className="flex justify-between">
              <span className="font-semibold">MahaOnline / CSC ID:</span>
              <span className="font-mono text-slate-900">{user.mahaOnlineId ?? 'Not configured'}</span>
            </div>
          </div>
        </div>

        {/* Right Column: Update Details form */}
        <div className="lg:col-span-2 rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
          <h4 className="text-lg font-semibold text-slate-950">Update Profile Information</h4>
          <p className="mt-1 text-xs text-slate-500">
            Update your personal info, operating location (District, Taluka, Village), and MahaOnline ID. Mobile & email are locked.
          </p>

          <form action={updateProfile} className="mt-6 space-y-6">

            {/* Basic Personal Info */}
            <div className="space-y-4 rounded-xl border border-slate-100 bg-slate-50/50 p-4">
              <p className="text-xs font-bold uppercase tracking-wider text-blue-900">Personal Details</p>
              <div className="grid gap-4 sm:grid-cols-2">
                <label className="block text-xs font-semibold uppercase tracking-wider text-slate-700">
                  <span className="mb-1 block">Full Name</span>
                  <input
                    name="name"
                    type="text"
                    defaultValue={user.name}
                    required
                    className="w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 text-sm font-medium text-slate-900 outline-none focus:border-blue-500 focus:ring-1 focus:ring-blue-500"
                  />
                </label>

                <label className="block text-xs font-semibold uppercase tracking-wider text-slate-700">
                  <span className="mb-1 block">Date of Birth</span>
                  <input
                    name="dob"
                    type="date"
                    defaultValue={dobFormatted}
                    required
                    className="w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 text-sm font-medium text-slate-900 outline-none focus:border-blue-500 focus:ring-1 focus:ring-blue-500"
                  />
                </label>

                <label className="block text-xs font-semibold uppercase tracking-wider text-slate-700">
                  <span className="mb-1 block">MahaOnline ID / CSC ID</span>
                  <input
                    name="mahaOnlineId"
                    type="text"
                    defaultValue={user.mahaOnlineId ?? ''}
                    placeholder="Enter MahaOnline ID or CSC ID"
                    className="w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 text-sm font-medium text-slate-900 outline-none focus:border-blue-500 focus:ring-1 focus:ring-blue-500"
                  />
                </label>

                <label className="block text-xs font-semibold uppercase tracking-wider text-slate-700">
                  <span className="mb-1 block">Upload New Avatar</span>
                  <input
                    name="avatar"
                    type="file"
                    accept="image/*"
                    className="w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2 text-sm font-medium text-slate-900 outline-none file:mr-4 file:rounded-lg file:border-0 file:bg-blue-50 file:px-3 file:py-1 file:text-xs file:font-semibold file:text-blue-700 hover:file:bg-blue-100"
                  />
                  <span className="mt-1 block text-[10px] font-normal lowercase tracking-normal text-slate-500">
                    Optional. Max 5MB.
                  </span>
                </label>
              </div>
            </div>

            {/* Operating Location (District / Taluka / Village) */}
            <div className="space-y-4 rounded-xl border border-indigo-100 bg-indigo-50/40 p-4">
              <div>
                <p className="text-xs font-bold uppercase tracking-wider text-indigo-900">Operating Location (For Pool Application Matching)</p>
                <p className="mt-0.5 text-[11px] text-slate-500">
                  Pool applications are matched to your active District, Taluka, and Village / Town.
                </p>
              </div>
              <LocationSelector
                districts={districts}
                defaultDistrict={user.district ?? ''}
                defaultTaluka={user.taluka ?? ''}
                defaultVillageTown={user.villageTown ?? ''}
              />
            </div>

            {/* Read-only credentials */}
            <div className="grid gap-4 sm:grid-cols-2 pt-1">
              <label className="block text-xs font-semibold uppercase tracking-wider text-slate-500">
                <span className="mb-1 block">Mobile Number (Locked)</span>
                <input
                  type="text"
                  value={user.phone ?? ''}
                  readOnly
                  disabled
                  className="w-full rounded-xl border border-slate-200 bg-slate-100 px-3.5 py-2.5 text-sm font-medium text-slate-500 outline-none cursor-not-allowed"
                />
              </label>

              <label className="block text-xs font-semibold uppercase tracking-wider text-slate-500">
                <span className="mb-1 block">Email Address (Locked)</span>
                <input
                  type="text"
                  value={user.email}
                  readOnly
                  disabled
                  className="w-full rounded-xl border border-slate-200 bg-slate-100 px-3.5 py-2.5 text-sm font-medium text-slate-500 outline-none cursor-not-allowed"
                />
              </label>
            </div>

            <div className="flex justify-end pt-2">
              <SubmitButton
                idleLabel="Save Profile Changes"
                pendingLabel="Saving..."
                className="rounded-xl bg-[#0b3b82] px-6 py-3 text-sm font-semibold text-white transition hover:bg-[#0a326f] shadow-md"
              />
            </div>
          </form>
        </div>
      </div>

      {/* Portal Theme Selection Section */}
      <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
        <p className="text-xs font-bold uppercase tracking-[0.16em] text-[#0b3b82]">Personalize My Theme</p>
        <h4 className="mt-2 text-xl font-semibold text-slate-950">Choose Portal Theme Preset</h4>
        <p className="mt-1 text-xs text-slate-600 font-medium">
          Select from the custom portal themes designed and uploaded by portal administrators, or fall back to the system default theme.
        </p>

        <ThemeSelectorClient
          presets={presets}
          defaultTheme={defaultTheme}
          currentThemeId={user.selectedThemeId}
          applyAction={applyUserProfileThemeAction}
        />
      </div>
    </section>
  );
}
