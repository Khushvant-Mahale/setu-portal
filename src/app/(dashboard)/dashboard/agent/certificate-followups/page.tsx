'use client';

import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { CertificateFollowUpForm } from '@/components/dashboard/agent/certificate-followup-form';
import { CertificateFollowUpList } from '@/components/dashboard/agent/certificate-followup-list';

type CertificateRecord = {
  id: string;
  certificateType: string;
  customerName: string;
  customerMobile: string;
  expiresAt: Date;
  reminderDaysBefore: number;
  reminderStatus: string;
  lastReminderAt: Date | null;
  note: string | null;
};

export default function CertificateFollowUpsPage() {
  const [followUps, setFollowUps] = useState<CertificateRecord[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [senderName, setSenderName] = useState<string | null>(null);
  const router = useRouter();

  const fetchFollowUps = async () => {
    try {
      const mePromise = fetch('/api/auth/me').then(async (res) => (res.ok ? res.json() : null)).catch(() => null);
      const response = await fetch('/api/certificate-followups');
      if (response.ok) {
        const data = await response.json();
        setFollowUps(data.data || []);
      }
      const me = await mePromise;
      if (me?.user?.name) {
        setSenderName(me.user.name);
      }
    } catch (error) {
      console.error('Failed to fetch follow-ups:', error);
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    fetchFollowUps();
  }, []);

  const handleSuccess = () => {
    fetchFollowUps();
  };

  const handleRefresh = () => {
    router.refresh();
    fetchFollowUps();
  };

  return (
    <section className="space-y-5">
      <header className="rounded-2xl border border-purple-200/80 bg-gradient-to-r from-purple-50/90 via-indigo-50/50 to-white p-6 shadow-sm border-t-4 border-t-purple-600">
        <p className="text-xs font-bold uppercase tracking-[0.16em] text-purple-800">Expiry Reminder Desk</p>
        <h3 className="mt-2 text-2xl font-bold text-slate-950">Certificate Expiry Reminders</h3>
        <p className="mt-2 text-sm text-slate-700 font-medium max-w-2xl">Track active due reminders, upcoming certificate renewals, and reminder history seamlessly.</p>
      </header>

      <CertificateFollowUpForm onSuccess={handleSuccess} />

      {isLoading ? (
        <div className="rounded-2xl border border-slate-200 bg-white p-5 text-center text-slate-600">Loading expiry reminders...</div>
      ) : (
        <div className="rounded-2xl border border-slate-200 bg-white p-5">
          <CertificateFollowUpList records={followUps} onRefresh={handleRefresh} senderName={senderName} />
        </div>
      )}
    </section>
  );
}
