'use client';

import type { Route } from 'next';
import { useRouter } from 'next/navigation';
import { FormEvent, useState } from 'react';
import { AuthField, AuthInput } from '@/components/auth/auth-field';
import { AuthFooterLinks } from '@/components/auth/auth-footer-links';
import { AuthFormMessage } from '@/components/auth/auth-form-message';
import { AuthShell } from '@/components/auth/auth-shell';

export default function LoginPage() {
  const router = useRouter();
  const [phone, setPhone] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setError(null);

    if (phone.length !== 10) {
      setError('Enter a valid 10-digit mobile number.');
      return;
    }

    setIsSubmitting(true);

    try {
      const response = await fetch('/api/auth/login', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          phone,
          password,
        }),
      });

      const data = (await response.json()) as { error?: string; redirectTo?: string };

      if (!response.ok) {
        setError(data.error ?? 'Unable to log in. Please try again.');
        return;
      }

      const redirectTo = typeof data.redirectTo === 'string' && data.redirectTo.startsWith('/') ? data.redirectTo : '/dashboard';
      router.replace(redirectTo as Route);
      router.refresh();
    } catch {
      setError('Unable to log in right now. Please try again.');
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <AuthShell
      eyebrow="Setu Portal Access"
      title="Sign in to your service dashboard"
      subtitle="Use your registered mobile number to continue. The same branded visual language from the homepage carries into the secure portal access flow."
      highlights={["Fast service access", "Role-based routing", "Secure mobile login", "Unified portal styling"]}
      footerLinkHref="/register"
      footerLinkLabel="Need an account? Register here"
    >
      <div>
        <p className="text-xs font-semibold uppercase tracking-[0.18em] text-blue-700">Portal Login</p>
        <h2 className="mt-2 text-3xl font-bold leading-tight text-slate-900">Welcome back</h2>
        <p className="mt-2 text-sm leading-6 text-slate-600">Sign in to submit applications, upload documents, and continue your workflow.</p>
      </div>

      <form onSubmit={handleSubmit} className="mt-8 space-y-5">
        <AuthField label="Mobile number">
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

        <AuthField label="Password">
          <AuthInput
            type="password"
            value={password}
            onChange={(event) => setPassword(event.target.value)}
            autoComplete="current-password"
            placeholder="Enter password"
            required
          />
        </AuthField>

        <div className="flex items-center justify-between gap-4 text-xs text-slate-500">
          <label className="inline-flex items-center gap-2">
            <input type="checkbox" className="h-4 w-4 rounded border-slate-300 text-blue-700 focus:ring-blue-200" />
            <span>Remember me</span>
          </label>
          <span className="font-semibold text-blue-700">Forgot password?</span>
        </div>

        {error ? <AuthFormMessage type="error" message={error} /> : null}

        <button
          type="submit"
          disabled={isSubmitting}
          className="mt-1 w-full rounded-xl bg-gradient-to-r from-blue-700 to-blue-600 px-4 py-3 text-sm font-semibold text-white shadow-[0_10px_22px_rgba(37,99,235,0.35)] transition hover:from-blue-600 hover:to-blue-500 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-600 disabled:cursor-not-allowed disabled:opacity-70"
        >
          {isSubmitting ? 'Signing in...' : 'Continue'}
        </button>
      </form>

      <AuthFooterLinks primaryHref="/register" primaryLabel="Create account" secondaryHref="/" secondaryLabel="Back to home" />
    </AuthShell>
  );
}
