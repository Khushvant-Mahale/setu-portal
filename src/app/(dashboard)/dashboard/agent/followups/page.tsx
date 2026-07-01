'use client';

import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { FollowUpForm } from '@/components/dashboard/agent/followup-form';
import { FollowUpList } from '@/components/dashboard/agent/followup-list';

type AgentReminder = {
  id: string;
  title: string;
  type: string;
  reminderAt: string;
  reminderTime: string | null;
  customerName: string | null;
  mobile: string | null;
  notes: string | null;
  status: 'PENDING' | 'COMPLETED' | 'CANCELLED';
  customerProfile: {
    id: string;
    name: string;
    mobile: string;
  } | null;
};

export default function FollowUpsPage() {
  const [reminders, setReminders] = useState<AgentReminder[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [senderName, setSenderName] = useState<string | null>(null);
  const router = useRouter();

  const fetchReminders = async () => {
    try {
      const mePromise = fetch('/api/auth/me')
        .then(async (res) => (res.ok ? res.json() : null))
        .catch(() => null);

      const response = await fetch('/api/agent/reminders');
      if (response.ok) {
        const data = await response.json();
        setReminders(data.data || []);
      }
      
      const me = await mePromise;
      if (me?.user?.name) {
        setSenderName(me.user.name);
      }
    } catch (error) {
      console.error('Failed to fetch reminders:', error);
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    fetchReminders();
  }, []);

  const handleSuccess = () => {
    fetchReminders();
  };

  const handleRefresh = () => {
    router.refresh();
    fetchReminders();
  };

  return (
    <section className="space-y-5">
      <header className="rounded-2xl border border-blue-200/80 bg-gradient-to-r from-blue-50/90 via-indigo-50/50 to-white p-6 shadow-sm border-t-4 border-t-blue-600">
        <p className="text-xs font-bold uppercase tracking-[0.16em] text-blue-800">Office Desk</p>
        <h3 className="mt-2 text-2xl font-bold text-slate-950">Follow-up Reminders Desk</h3>
        <p className="mt-2 text-sm text-slate-700 font-medium max-w-2xl">
          Set general task, form follow-up, birthday, or payment follow-up reminders. Select customers directly to link their profile or enter custom contact details.
        </p>
      </header>

      <div className="grid gap-6 lg:grid-cols-[1fr_1.5fr] items-start">
        <FollowUpForm onSuccess={handleSuccess} />

        {isLoading ? (
          <div className="rounded-2xl border border-slate-200 bg-white p-5 text-center text-slate-600 shadow-sm">
            Loading reminders...
          </div>
        ) : (
          <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
            <FollowUpList records={reminders} onRefresh={handleRefresh} senderName={senderName} />
          </div>
        )}
      </div>
    </section>
  );
}
