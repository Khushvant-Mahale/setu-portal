'use client';

import Link from 'next/link';
import { useRouter, useSearchParams } from 'next/navigation';
import { FormEvent, useEffect, useState, Suspense } from 'react';
import { AuthField, AuthInput } from '@/components/auth/auth-field';
import { AuthFormMessage } from '@/components/auth/auth-form-message';
import { AuthShell } from '@/components/auth/auth-shell';

type SelectOption = {
  value: string;
  label: string;
};

const STRONG_PASSWORD_HINT = 'Use at least 8 characters with uppercase, lowercase, number, and special character.';

const passwordChecks = [
  { key: 'length', label: 'At least 8 characters', test: (value: string) => value.length >= 8 },
  { key: 'uppercase', label: 'One uppercase letter', test: (value: string) => /[A-Z]/.test(value) },
  { key: 'lowercase', label: 'One lowercase letter', test: (value: string) => /[a-z]/.test(value) },
  { key: 'number', label: 'One number', test: (value: string) => /\d/.test(value) },
  { key: 'special', label: 'One special character', test: (value: string) => /[^A-Za-z0-9]/.test(value) },
] as const;

function RegisterForm() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const redirectUrl = searchParams?.get('redirect') ?? '';

  // Personal Info
  const [name, setName] = useState('');
  const [dob, setDob] = useState('');
  const [phone, setPhone] = useState('');
  const [email, setEmail] = useState('');
  const [mahaOnlineId, setMahaOnlineId] = useState('');

  // Location Info
  const [district, setDistrict] = useState('');
  const [taluka, setTaluka] = useState('');
  const [villageTown, setVillageTown] = useState('');

  // Location Dropdown Data
  const [districtOptions, setDistrictOptions] = useState<SelectOption[]>([]);
  const [talukaOptions, setTalukaOptions] = useState<SelectOption[]>([]);
  const [villageOptions, setVillageOptions] = useState<SelectOption[]>([]);
  const [loadingDistricts, setLoadingDistricts] = useState(true);
  const [loadingTalukas, setLoadingTalukas] = useState(false);
  const [loadingVillages, setLoadingVillages] = useState(false);

  // Security & Terms
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [termsAccepted, setTermsAccepted] = useState(false);

  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);

  const showPasswordChecklist = password.length > 0;

  // Load Districts on mount
  useEffect(() => {
    fetch('/api/master/districts')
      .then((res) => res.json())
      .then((data) => {
        const dists = (data.districts ?? []).map((d: { nameEn: string; nameMr?: string }) => ({
          value: d.nameEn,
          label: d.nameMr ? `${d.nameEn} / ${d.nameMr}` : d.nameEn,
        }));
        setDistrictOptions(dists);
        if (dists.length > 0) {
          setDistrict(dists[0].value);
        }
      })
      .catch(() => setDistrictOptions([]))
      .finally(() => setLoadingDistricts(false));
  }, []);

  // Load Talukas when District changes
  useEffect(() => {
    if (!district) {
      setTalukaOptions([]);
      setTaluka('');
      return;
    }
    setLoadingTalukas(true);
    fetch(`/api/master/talukas?districtName=${encodeURIComponent(district)}`)
      .then((res) => res.json())
      .then((data) => {
        const tals = (data.talukas ?? []).map((t: { nameEn: string; nameMr?: string }) => ({
          value: t.nameEn,
          label: t.nameMr ? `${t.nameEn} / ${t.nameMr}` : t.nameEn,
        }));
        setTalukaOptions(tals);
        if (tals.length > 0) {
          setTaluka(tals[0].value);
        } else {
          setTaluka('');
        }
      })
      .catch(() => setTalukaOptions([]))
      .finally(() => setLoadingTalukas(false));
  }, [district]);

  // Load Villages when District or Taluka changes
  useEffect(() => {
    if (!district || !taluka) {
      setVillageOptions([]);
      setVillageTown('');
      return;
    }
    setLoadingVillages(true);
    fetch(`/api/master/villages?districtName=${encodeURIComponent(district)}&talukaName=${encodeURIComponent(taluka)}`)
      .then((res) => res.json())
      .then((data) => {
        const vils = (data.villages ?? []).map((v: { nameEn: string; nameMr?: string }) => ({
          value: v.nameEn,
          label: v.nameMr ? `${v.nameEn} / ${v.nameMr}` : v.nameEn,
        }));
        setVillageOptions(vils);
        if (vils.length > 0) {
          setVillageTown(vils[0].value);
        } else {
          setVillageTown('');
        }
      })
      .catch(() => setVillageOptions([]))
      .finally(() => setLoadingVillages(false));
  }, [district, taluka]);

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setError(null);
    setSuccess(null);

    if (phone.length !== 10) {
      setError('Enter a valid 10-digit mobile number.');
      return;
    }

    if (!district) {
      setError('Please select your operating district.');
      return;
    }

    if (!termsAccepted) {
      setError('Please accept the Terms of Use and Code of Conduct.');
      return;
    }

    if (password !== confirmPassword) {
      setError('Password and confirm password do not match.');
      return;
    }

    if (
      password.length < 8 ||
      !/[A-Z]/.test(password) ||
      !/[a-z]/.test(password) ||
      !/\d/.test(password) ||
      !/[^A-Za-z0-9]/.test(password)
    ) {
      setError(STRONG_PASSWORD_HINT);
      return;
    }

    setIsSubmitting(true);

    try {
      const response = await fetch('/api/auth/register', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          name,
          phone,
          email,
          dob,
          mahaOnlineId,
          district,
          taluka,
          villageTown,
          password,
          confirmPassword,
          termsAccepted,
          role: 'CYBER_AGENT',
        }),
      });

      const data = (await response.json()) as { error?: string; message?: string };

      if (!response.ok) {
        setError(data.error ?? 'Unable to complete registration.');
        return;
      }

      setSuccess(data.message ?? 'Registration successful. Redirecting to login...');

      const targetPath = redirectUrl ? `/login?redirect=${encodeURIComponent(redirectUrl)}` : '/login';
      setTimeout(() => {
        router.replace(targetPath);
      }, 900);
    } catch {
      setError('Unable to complete registration right now.');
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <AuthShell
      eyebrow="Setu Portal Registration"
      title="Create your service portal account"
      subtitle="Register with your personal & location details for instant access to Sender & Receiver desks."
      highlights={["Instant Activation", "District / Taluka / Village Routing", "Single Mobile Login", "Sender & Receiver Desks"]}
      footerLinkHref={redirectUrl ? `/login?redirect=${encodeURIComponent(redirectUrl)}` : '/login'}
      footerLinkLabel="Already have an account? Login here"
    >
      <div>
        <p className="text-xs font-semibold uppercase tracking-[0.18em] text-blue-700">Create Account</p>
        <h2 className="mt-2 text-3xl font-bold leading-tight text-slate-900">Join the portal</h2>
        <p className="mt-2 text-sm leading-6 text-slate-600">
          Sign up with your operating location to start sending, receiving, and processing applications.
        </p>
      </div>

      <form onSubmit={handleSubmit} className="mt-8 space-y-6">
        {/* ── SECTION 1: Personal Information ── */}
        <div className="space-y-4 rounded-2xl border border-slate-200 bg-slate-50/70 p-4">
          <p className="text-xs font-bold uppercase tracking-wider text-blue-900">1. Personal & Professional Details</p>

          <AuthField label="Full name">
            <AuthInput
              value={name}
              onChange={(event) => setName(event.target.value)}
              autoComplete="name"
              placeholder="Enter full name"
              required
            />
          </AuthField>

          <div className="grid gap-4 sm:grid-cols-2">
            <AuthField label="Mobile number" hint="Used for login and receiving updates.">
              <AuthInput
                type="tel"
                value={phone}
                onChange={(event) => setPhone(event.target.value.replace(/\D/g, '').slice(0, 10))}
                autoComplete="tel"
                inputMode="numeric"
                pattern="[0-9]{10}"
                minLength={10}
                maxLength={10}
                placeholder="9876543210"
                required
              />
            </AuthField>

            <AuthField label="Date of Birth" hint="Optional">
              <AuthInput
                type="date"
                value={dob}
                onChange={(event) => setDob(event.target.value)}
              />
            </AuthField>
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <AuthField label="Email address" hint="Optional, for notifications">
              <AuthInput
                type="email"
                value={email}
                onChange={(event) => setEmail(event.target.value)}
                autoComplete="email"
                placeholder="name@example.com"
              />
            </AuthField>

            <AuthField label="MahaOnline / CSC ID" hint="Optional">
              <AuthInput
                value={mahaOnlineId}
                onChange={(event) => setMahaOnlineId(event.target.value)}
                placeholder="MahaOnline or CSC ID"
              />
            </AuthField>
          </div>
        </div>

        {/* ── SECTION 2: Operating Location (District / Taluka / Village) ── */}
        <div className="space-y-4 rounded-2xl border border-indigo-200 bg-indigo-50/50 p-4">
          <div>
            <p className="text-xs font-bold uppercase tracking-wider text-indigo-900">2. Operating Location (For Pool Routing)</p>
            <p className="mt-0.5 text-[11px] text-slate-500">
              Select your operating district, taluka, and village. Applications routed via pool will match these locations.
            </p>
          </div>

          <div className="grid gap-4 sm:grid-cols-3">
            {/* District Dropdown */}
            <div>
              <label className="mb-1 block text-xs font-semibold text-slate-700">District / जिल्हा *</label>
              <select
                value={district}
                onChange={(e) => setDistrict(e.target.value)}
                disabled={loadingDistricts}
                className="w-full rounded-xl border border-slate-300 bg-white px-3 py-2.5 text-sm font-medium text-slate-900 outline-none focus:border-blue-500 focus:ring-1 focus:ring-blue-500 disabled:opacity-50"
                required
              >
                {loadingDistricts ? (
                  <option value="">Loading districts…</option>
                ) : (
                  districtOptions.map((d) => (
                    <option key={d.value} value={d.value}>
                      {d.label}
                    </option>
                  ))
                )}
              </select>
            </div>

            {/* Taluka Dropdown */}
            <div>
              <label className="mb-1 block text-xs font-semibold text-slate-700">Taluka / तालुका *</label>
              <select
                value={taluka}
                onChange={(e) => setTaluka(e.target.value)}
                disabled={loadingTalukas || talukaOptions.length === 0}
                className="w-full rounded-xl border border-slate-300 bg-white px-3 py-2.5 text-sm font-medium text-slate-900 outline-none focus:border-blue-500 focus:ring-1 focus:ring-blue-500 disabled:opacity-50"
                required
              >
                {loadingTalukas ? (
                  <option value="">Loading talukas…</option>
                ) : talukaOptions.length === 0 ? (
                  <option value="">No talukas found</option>
                ) : (
                  talukaOptions.map((t) => (
                    <option key={t.value} value={t.value}>
                      {t.label}
                    </option>
                  ))
                )}
              </select>
            </div>

            {/* Village / Town */}
            <div>
              <label className="mb-1 block text-xs font-semibold text-slate-700">Village or Town / गाव *</label>
              {villageOptions.length > 0 ? (
                <select
                  value={villageTown}
                  onChange={(e) => setVillageTown(e.target.value)}
                  disabled={loadingVillages}
                  className="w-full rounded-xl border border-slate-300 bg-white px-3 py-2.5 text-sm font-medium text-slate-900 outline-none focus:border-blue-500 focus:ring-1 focus:ring-blue-500 disabled:opacity-50"
                  required
                >
                  {loadingVillages ? (
                    <option value="">Loading villages…</option>
                  ) : (
                    villageOptions.map((v) => (
                      <option key={v.value} value={v.value}>
                        {v.label}
                      </option>
                    ))
                  )}
                </select>
              ) : (
                <input
                  type="text"
                  value={villageTown}
                  onChange={(e) => setVillageTown(e.target.value)}
                  placeholder="Enter village or town"
                  className="w-full rounded-xl border border-slate-300 bg-white px-3 py-2.5 text-sm font-medium text-slate-900 outline-none focus:border-blue-500"
                  required
                />
              )}
            </div>
          </div>
        </div>

        {/* ── SECTION 3: Credentials & Terms ── */}
        <div className="space-y-4 rounded-2xl border border-slate-200 bg-slate-50/70 p-4">
          <p className="text-xs font-bold uppercase tracking-wider text-blue-900">3. Password & Guidelines</p>

          <div className="grid gap-4 sm:grid-cols-2">
            <AuthField label="Password">
              <AuthInput
                type="password"
                value={password}
                onChange={(event) => setPassword(event.target.value)}
                autoComplete="new-password"
                minLength={8}
                placeholder="Create a strong password"
                required
              />
              {showPasswordChecklist ? (
                <div className="mt-3 rounded-xl border border-slate-200 bg-white px-4 py-3">
                  <div className="space-y-1.5 text-xs">
                    {passwordChecks.map((check) => {
                      const passed = check.test(password);
                      return (
                        <p key={check.key} className={passed ? 'text-emerald-700' : 'text-slate-500'}>
                          <span className="mr-2 inline-block w-4 font-semibold">{passed ? '✓' : '•'}</span>
                          {check.label}
                        </p>
                      );
                    })}
                  </div>
                </div>
              ) : null}
            </AuthField>

            <AuthField label="Confirm password">
              <AuthInput
                type="password"
                value={confirmPassword}
                onChange={(event) => setConfirmPassword(event.target.value)}
                autoComplete="new-password"
                placeholder="Re-enter password"
                required
              />
            </AuthField>
          </div>

          <label className="flex items-start gap-2.5 text-xs text-slate-800 pt-2">
            <input
              type="checkbox"
              checked={termsAccepted}
              onChange={(e) => setTermsAccepted(e.target.checked)}
              className="mt-0.5 rounded border-slate-300 text-blue-600 focus:ring-blue-500"
              required
            />
            <span className="font-medium leading-relaxed">
              I agree to follow the Terms of Use, Service Fee guidelines, and Code of Conduct.
            </span>
          </label>
        </div>

        {error && !error.toLowerCase().includes('mobile') && !error.toLowerCase().includes('email') && error !== STRONG_PASSWORD_HINT ? (
          <AuthFormMessage type="error" message={error} />
        ) : null}
        {success ? <AuthFormMessage type="success" message={success} /> : null}

        <button
          type="submit"
          disabled={isSubmitting}
          className="mt-1 w-full rounded-xl bg-gradient-to-r from-blue-700 to-blue-600 px-4 py-3.5 text-sm font-semibold text-white shadow-[0_10px_22px_rgba(37,99,235,0.35)] transition hover:from-blue-600 hover:to-blue-500 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-600 disabled:cursor-not-allowed disabled:opacity-70"
        >
          {isSubmitting ? 'Creating account...' : 'Create Account & Activate'}
        </button>
      </form>

      <div className="mt-5 flex flex-wrap gap-4 text-sm">
        <Link href={redirectUrl ? `/login?redirect=${encodeURIComponent(redirectUrl)}` : '/login'} className="font-semibold text-blue-700 underline-offset-4 hover:text-blue-800 hover:underline">
          Already have an account? Login here
        </Link>
        <Link href="/" className="font-semibold text-slate-600 underline-offset-4 hover:text-slate-800 hover:underline">
          Back to home
        </Link>
      </div>
    </AuthShell>
  );
}

export default function RegisterPage() {
  return (
    <Suspense fallback={
      <div className="flex min-h-screen items-center justify-center bg-slate-50">
        <div className="h-8 w-8 animate-spin rounded-full border-4 border-blue-600 border-t-transparent"></div>
      </div>
    }>
      <RegisterForm />
    </Suspense>
  );
}
