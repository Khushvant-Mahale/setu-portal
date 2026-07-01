import { redirect } from 'next/navigation';
import { getCurrentUser } from '@/lib/auth';
import { getActiveDistricts } from '@/lib/master-data';
import { SubmitButton } from '@/components/dashboard/submit-button';
import { updateProfile, applyUserProfileThemeAction } from './actions';
import { ROLE_LABELS } from '@/lib/portal-config';
import { getPresetThemes } from '@/lib/theme';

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

  const [districts, presets] = await Promise.all([
    getActiveDistricts(),
    getPresetThemes(),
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
          Manage your personal details, operating district settings, and profile verification photo.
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
        {/* Left Column: Avatar Display card */}
        <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm flex flex-col items-center justify-center text-center">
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
              <span>{user.id}</span>
            </div>
            <div className="flex justify-between">
              <span className="font-semibold">Mobile:</span>
              <span>+91 {user.phone ?? 'N/A'}</span>
            </div>
            <div className="flex justify-between">
              <span className="font-semibold">Email:</span>
              <span>{user.email}</span>
            </div>
            <div className="flex justify-between">
              <span className="font-semibold">District:</span>
              <span>{user.district ?? 'Not configured'}</span>
            </div>
          </div>
        </div>

        {/* Right Column: Update Details form */}
        <div className="lg:col-span-2 rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
          <h4 className="text-lg font-semibold text-slate-950">Update Basic Information</h4>
          <p className="mt-1 text-xs text-slate-500">
            Update your name, Date of Birth, district, or profile picture. Credentials like phone number and email are locked.
          </p>

          <form action={updateProfile} className="mt-6 space-y-5" encType="multipart/form-data">
            <div className="grid gap-5 sm:grid-cols-2">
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
                <span className="mb-1 block">District / जिल्हा</span>
                <select
                  name="district"
                  defaultValue={user.district ?? ''}
                  required
                  className="w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 text-sm font-medium text-slate-900 outline-none focus:border-blue-500 focus:ring-1 focus:ring-blue-500"
                >
                  <option value="">Select your district</option>
                  {districts.map((d) => (
                    <option key={d.id} value={d.nameEn}>
                      {d.nameEn} {d.nameMr ? `/ ${d.nameMr}` : ''}
                    </option>
                  ))}
                </select>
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
                  Optional. Leave blank to keep current photo. Max 5MB.
                </span>
              </label>

              <label className="block text-xs font-semibold uppercase tracking-wider text-slate-700">
                <span className="mb-1 block">Mobile Number</span>
                <input
                  type="text"
                  value={user.phone ?? ''}
                  readOnly
                  disabled
                  className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2.5 text-sm font-medium text-slate-600 outline-none"
                />
              </label>

              <label className="block text-xs font-semibold uppercase tracking-wider text-slate-700">
                <span className="mb-1 block">Email Address</span>
                <input
                  type="text"
                  value={user.email}
                  readOnly
                  disabled
                  className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2.5 text-sm font-medium text-slate-600 outline-none"
                />
              </label>
            </div>

            <div className="flex justify-end pt-3">
              <SubmitButton
                idleLabel="Save Profile Changes"
                pendingLabel="Saving..."
                className="rounded-xl bg-[#0b3b82] px-5 py-2.5 text-sm font-semibold text-white transition hover:bg-[#0a326f]"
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

        <form action={applyUserProfileThemeAction} className="mt-6">
          <div className="grid gap-3 sm:grid-cols-2 md:grid-cols-3 xl:grid-cols-4">
            {/* System Default Option */}
            <label className="relative rounded-xl border border-slate-200 bg-slate-50 p-4 hover:border-slate-300 transition cursor-pointer flex flex-col justify-between space-y-4">
              <div>
                <div className="flex items-start justify-between">
                  <span className="font-semibold text-sm text-slate-800">System Default</span>
                  <input
                    type="radio"
                    name="themeId"
                    value="system-default"
                    defaultChecked={!user.selectedThemeId}
                    className="mt-0.5 h-4 w-4 border-slate-300 text-blue-600 focus:ring-blue-500"
                  />
                </div>
                <p className="text-[10px] text-slate-500 mt-1 leading-normal font-medium">
                  Automatically syncs with the default portal theme set by the administrator.
                </p>
              </div>
              <div className="flex gap-1.5 mt-2">
                <div className="h-5 w-10 rounded border border-dashed border-slate-300 bg-white flex items-center justify-center text-[9px] text-slate-400 font-bold shrink-0">
                  Auto
                </div>
              </div>
            </label>

            {/* Presets List */}
            {presets.map((p) => {
              const isUserTheme = user.selectedThemeId === p.id;
              return (
                <label key={p.id} className={`relative rounded-xl border p-4 hover:border-slate-300 transition cursor-pointer flex flex-col justify-between space-y-4 ${isUserTheme ? 'border-blue-500 bg-blue-50/10' : 'border-slate-200 bg-white'}`}>
                  <div>
                    <div className="flex items-start justify-between gap-2">
                      <span className="font-semibold text-sm text-slate-800 truncate" title={p.name}>{p.name}</span>
                      <input
                        type="radio"
                        name="themeId"
                        value={p.id}
                        defaultChecked={isUserTheme}
                        className="mt-0.5 h-4 w-4 border-slate-300 text-blue-600 focus:ring-blue-500"
                      />
                    </div>
                  </div>
                  <div>
                    <div className="flex gap-1.5 mt-2">
                      <div className="h-5 w-10 rounded border border-slate-200 shrink-0" style={{ background: p.headerSidebarBg }} />
                      <div className="h-5 w-10 rounded border border-slate-200 shrink-0" style={{ background: p.bodyBg }} />
                    </div>
                  </div>
                </label>
              );
            })}
          </div>

          <div className="flex justify-end mt-5 border-t border-slate-100 pt-4">
            <SubmitButton
              idleLabel="Apply Selected Theme"
              pendingLabel="Applying Theme..."
              className="rounded-xl bg-[#0b3b82] px-5 py-2.5 text-sm font-semibold text-white transition hover:bg-[#0a326f]"
            />
          </div>
        </form>
      </div>
    </section>
  );
}
