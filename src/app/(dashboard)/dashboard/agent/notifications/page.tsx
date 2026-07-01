import { redirect } from 'next/navigation';
import { getCurrentUser } from '@/lib/auth';
import { NotificationCenter } from '@/components/dashboard/agent/notification-center';

export const metadata = {
  title: 'Notification Center | Setu Portal',
  description: 'Manage and resolve all applications, expiry reminders, and follow-ups in one place.',
};

export default async function AgentNotificationsPage() {
  const user = await getCurrentUser();

  if (!user || user.role !== 'CYBER_AGENT') {
    redirect('/login');
  }

  return (
    <div className="space-y-6">
      {/* Premium Header */}
      <header className="rounded-2xl border border-blue-200/80 bg-gradient-to-r from-blue-50/90 via-indigo-50/50 to-white p-6 shadow-sm border-t-4 border-t-blue-600">
        <p className="text-xs font-bold uppercase tracking-[0.16em] text-blue-800">
          Action Center
        </p>
        <h3 className="mt-2 text-2xl font-bold text-slate-950">
          Unified Notification Center
        </h3>
        <p className="mt-2 text-sm text-slate-700 font-medium max-w-3xl leading-relaxed">
          Monitor your agent alerts in real time. Quickly resolve pending application corrections, view near-expiry certificates, track follow-up tasks, and view system announcements.
        </p>
      </header>

      {/* Notification Center Main Wrapper */}
      <NotificationCenter />
    </div>
  );
}
