'use client';

import type { Route } from 'next';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { FormEvent, useState } from 'react';

export function LoginPanel() {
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
    <aside className="rounded-[2rem] border border-slate-200 bg-white p-6 text-slate-900 shadow-[0_24px_64px_rgba(8,22,64,0.3)] sm:p-8 xl:sticky xl:top-8">
      <p className="text-xs font-semibold uppercase tracking-[0.18em] text-blue-700">Citizen Login</p>
      <h3 className="mt-2 text-[2rem] font-bold leading-tight text-slate-900">Access Portal</h3>
      <p className="mt-2 text-sm leading-6 text-slate-600">Sign in using your registered mobile number to continue securely.</p>

      <form className="mt-6 space-y-4" onSubmit={handleSubmit}>
        <label className="block">
          <span className="text-[11px] font-semibold uppercase tracking-[0.08em] text-slate-500">Registered Mobile Number</span>
          <div className="mt-2 flex overflow-hidden rounded-xl border border-slate-200 bg-slate-50 transition focus-within:border-blue-400 focus-within:ring-2 focus-within:ring-blue-100">
            <span className="inline-flex items-center border-r border-slate-200 px-3 text-sm font-medium text-slate-500">+91</span>
            <input
              type="tel"
              placeholder="Enter mobile number"
              value={phone}
              inputMode="numeric"
              pattern="[0-9]{10}"
              minLength={10}
              maxLength={10}
              onChange={(event) => setPhone(event.target.value.replace(/\D/g, '').slice(0, 10))}
              className="w-full bg-transparent px-3 py-3 text-sm text-slate-900 outline-none"
              required
            />
          </div>
        </label>

        <label className="block">
          <span className="text-[11px] font-semibold uppercase tracking-[0.08em] text-slate-500">Password</span>
          <input
            type="password"
            placeholder="Enter password"
            value={password}
            onChange={(event) => setPassword(event.target.value)}
            className="mt-2 w-full rounded-xl border border-slate-200 bg-slate-50 px-4 py-3 text-sm text-slate-900 outline-none transition focus:border-blue-400 focus:ring-2 focus:ring-blue-100"
            required
          />
        </label>

        <div className="flex items-center justify-between gap-4 text-xs text-slate-500">
          <label className="inline-flex items-center gap-2">
            <input type="checkbox" className="h-4 w-4 rounded border-slate-300 text-blue-700 focus:ring-blue-200" />
            <span>Remember me</span>
          </label>
          <Link href="/login" className="font-semibold text-blue-700 hover:text-blue-800 hover:underline">
            Forgot password?
          </Link>
        </div>

        <button
          type="submit"
          disabled={isSubmitting}
          className="mt-2 w-full rounded-xl bg-gradient-to-r from-blue-700 to-blue-600 px-4 py-3 text-sm font-semibold text-white shadow-[0_10px_22px_rgba(37,99,235,0.35)] transition hover:from-blue-600 hover:to-blue-500 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-600 disabled:cursor-not-allowed disabled:opacity-70"
        >
          {isSubmitting ? 'Signing in...' : 'Continue'}
        </button>
        {error ? <p className="rounded-xl border border-red-200 bg-red-50 px-3 py-2 text-xs text-red-700">{error}</p> : null}
      </form>

      <div className="mt-6 border-t border-slate-200 pt-4 text-sm text-slate-600">
        <p className="mb-3 text-xs uppercase tracking-[0.12em] text-slate-500">Need account support?</p>
        <div className="flex flex-wrap gap-3 text-sm text-blue-700">
          <Link href="/register" className="font-semibold hover:text-blue-800 hover:underline">
          Register
          </Link>
          <Link href="/dashboard" className="font-semibold hover:text-blue-800 hover:underline">
            Help Center
          </Link>
        </div>
      </div>
    </aside>
  );
}
