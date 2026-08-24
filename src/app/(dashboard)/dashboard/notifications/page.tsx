import { redirect } from 'next/navigation';
import { getCurrentUser } from '@/lib/auth';
import { ColumnizedNotifications } from '@/components/dashboard/columnized-notifications';

export const metadata = {
  title: 'Unified Notification Center | Setu Portal',
  description: 'Manage and resolve all Sender and Receiver alerts in a columnized notification center.',
};

export default async function UnifiedNotificationsPage() {
  const user = await getCurrentUser();

  if (!user) {
    redirect('/login');
  }

  return (
    <div className="space-y-6">
      {/* Header Banner */}
      <header className="rounded-2xl border border-blue-200/80 bg-gradient-to-r from-blue-50/90 via-indigo-50/50 to-white p-6 shadow-sm border-t-4 border-t-blue-600">
        <p className="text-xs font-bold uppercase tracking-[0.16em] text-blue-800">
          Action Hub
        </p>
        <h3 className="mt-2 text-2xl font-bold text-slate-950">
          Unified Dual-Desk Notification Center
        </h3>
        <p className="mt-2 text-sm text-slate-700 font-medium max-w-3xl leading-relaxed">
          Side-by-side real-time alerts for your <strong>Sender Desk</strong> (customer submissions & corrections) and <strong>Receiver Desk</strong> (unassigned pool & assigned case verification).
        </p>
      </header>

      {/* Columnized Feed */}
      <ColumnizedNotifications />
    </div>
  );
}
