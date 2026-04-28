'use client';

import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { FormEvent, useState } from 'react';
import { AuthField, AuthInput, AuthSelect } from '@/components/auth/auth-field';
import { AuthFormMessage } from '@/components/auth/auth-form-message';
import { AuthShell } from '@/components/auth/auth-shell';

type RegisterRole = 'USER' | 'CYBER_AGENT';
const STRONG_PASSWORD_HINT = 'Use at least 8 characters with uppercase, lowercase, number, and special character.';

const passwordChecks = [
  { key: 'length', label: 'At least 8 characters', test: (value: string) => value.length >= 8 },
  { key: 'uppercase', label: 'One uppercase letter', test: (value: string) => /[A-Z]/.test(value) },
  { key: 'lowercase', label: 'One lowercase letter', test: (value: string) => /[a-z]/.test(value) },
  { key: 'number', label: 'One number', test: (value: string) => /\d/.test(value) },
  { key: 'special', label: 'One special character', test: (value: string) => /[^A-Za-z0-9]/.test(value) },
] as const;

export default function RegisterPage() {
  const router = useRouter();
  const [name, setName] = useState('');
  const [phone, setPhone] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [role, setRole] = useState<RegisterRole>('USER');
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const showPasswordChecklist = password.length > 0;

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setError(null);
    setSuccess(null);

    if (phone.length !== 10) {
      setError('Enter a valid 10-digit mobile number.');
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
          password,
          confirmPassword,
          role,
        }),
      });

      const data = (await response.json()) as { error?: string; message?: string };

      if (!response.ok) {
        setError(data.error ?? 'Unable to complete registration.');
        return;
      }

      setSuccess(data.message ?? 'Registration successful. Redirecting to login...');

      setTimeout(() => {
        router.replace('/login');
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
      subtitle="Register with a mobile number to access citizen and assisted service workflows using the same branded portal experience as the homepage."
      highlights={["Citizen onboarding", "Cyber agent access", "Single mobile login", "Consistent portal styling"]}
      footerLinkHref="/login"
      footerLinkLabel="Already have an account? Login here"
    >
      <div>
        <p className="text-xs font-semibold uppercase tracking-[0.18em] text-blue-700">Create Account</p>
        <h2 className="mt-2 text-3xl font-bold leading-tight text-slate-900">Join the portal</h2>
        <p className="mt-2 text-sm leading-6 text-slate-600">
          Citizens can register for self-service access. Cyber agents can register for assisted application workflows.
        </p>
      </div>

      <form onSubmit={handleSubmit} className="mt-8 space-y-5">
        <AuthField label="Full name">
          <AuthInput
            value={name}
            onChange={(event) => setName(event.target.value)}
            autoComplete="name"
            placeholder="Enter full name"
            required
          />
        </AuthField>

        <AuthField label="Mobile number" hint="Use the same mobile number for future login." error={error && error.toLowerCase().includes('mobile') ? error : undefined}>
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

        <AuthField label="Account type" hint="Citizen accounts are for self-service. Cyber agent accounts are for assisted submissions.">
          <AuthSelect value={role} onChange={(event) => setRole(event.target.value as RegisterRole)}>
            <option value="USER">Citizen</option>
            <option value="CYBER_AGENT">Cyber Agent</option>
          </AuthSelect>
        </AuthField>

        <div className="grid gap-5 sm:grid-cols-2">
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
              <div className="mt-3 rounded-xl border border-slate-200 bg-slate-50 px-4 py-3">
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

        {error && !error.toLowerCase().includes('mobile') && error !== STRONG_PASSWORD_HINT ? <AuthFormMessage type="error" message={error} /> : null}
        {success ? <AuthFormMessage type="success" message={success} /> : null}

        <button
          type="submit"
          disabled={isSubmitting}
          className="mt-1 w-full rounded-xl bg-gradient-to-r from-blue-700 to-blue-600 px-4 py-3 text-sm font-semibold text-white shadow-[0_10px_22px_rgba(37,99,235,0.35)] transition hover:from-blue-600 hover:to-blue-500 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-600 disabled:cursor-not-allowed disabled:opacity-70"
        >
          {isSubmitting ? 'Creating account...' : 'Register'}
        </button>
      </form>

      <div className="mt-5 flex flex-wrap gap-4 text-sm">
        <Link href="/login" className="font-semibold text-blue-700 underline-offset-4 hover:text-blue-800 hover:underline">
          Already have an account?
        </Link>
        <Link href="/" className="font-semibold text-slate-600 underline-offset-4 hover:text-slate-800 hover:underline">
          Back to home
        </Link>
      </div>
    </AuthShell>
  );
}
