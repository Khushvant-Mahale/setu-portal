'use client';

import { markCertificateReminderSent, dismissCertificateReminder } from '@/app/(dashboard)/dashboard/agent/customers/actions';
import Link from 'next/link';
import { buildWhatsAppDeepLink } from '@/lib/whatsapp';

type ReminderItemProps = {
  id: string;
  customerId: string;
  serviceName: string;
  customerName: string;
  customerMobile: string;
  expiresAt: Date;
  message: string;
  daysRemaining: number;
  applicationNo?: string;
  isExpired: boolean;
};

function getUrgencyLabel(daysRemaining: number) {
  if (daysRemaining < 0) return `Expired ${Math.abs(daysRemaining)} days ago`;
  if (daysRemaining === 0) return 'Expires today';
  if (daysRemaining <= 7) return `Due in ${daysRemaining} day${daysRemaining === 1 ? '' : 's'}`;
  return `Due in ${daysRemaining} days`;
}

function getUrgencyBadgeClass(daysRemaining: number) {
  if (daysRemaining < 0) return 'border-rose-300 bg-rose-50 text-rose-800';
  if (daysRemaining <= 7) return 'border-rose-300 bg-rose-50 text-rose-800';
  if (daysRemaining <= 30) return 'border-amber-300 bg-amber-50 text-amber-800';
  return 'border-slate-300 bg-slate-50 text-slate-800';
}

export function ReminderItem({
  id,
  customerId,
  serviceName,
  customerName,
  customerMobile,
  expiresAt,
  message,
  daysRemaining,
  applicationNo,
  isExpired,
}: ReminderItemProps) {
  const waLink = buildWhatsAppDeepLink(customerMobile, message);

  const handleCopyMessage = async () => {
    try {
      await navigator.clipboard.writeText(message);
      alert('Message copied to clipboard');
    } catch (err) {
      console.error('Failed to copy:', err);
    }
  };

  return (
    <div className={`rounded-lg border p-4 ${isExpired || daysRemaining <= 7 ? 'border-rose-300 bg-rose-50' : 'border-amber-300 bg-amber-50'}`}>
      <div className="flex items-start justify-between gap-4">
        <div className="flex-1">
          <p className="font-semibold text-slate-950">{serviceName}</p>
          <p className="text-sm text-slate-600">
            Customer: <Link href={`/dashboard/agent/customers/${customerId}`} className="font-medium text-blue-700 hover:underline">
              {customerName}
            </Link> • {customerMobile}
          </p>
          <p className="text-sm text-slate-600">Expires: {new Intl.DateTimeFormat('en-IN', { dateStyle: 'medium' }).format(expiresAt)}</p>
          {applicationNo && <p className="text-sm text-slate-600">Application: {applicationNo}</p>}
          <span className={`mt-2 inline-flex rounded-full border px-2.5 py-1 text-xs font-semibold ${getUrgencyBadgeClass(daysRemaining)}`}>
            {getUrgencyLabel(daysRemaining)}
          </span>
        </div>
        <div className="flex flex-col gap-2">
          <form action={markCertificateReminderSent} className="contents">
            <input type="hidden" name="id" value={id} />
            <input type="hidden" name="customerId" value={customerId} />
            <button type="submit" className="rounded-lg border border-emerald-300 bg-emerald-50 px-3 py-1.5 text-xs font-semibold text-emerald-800 transition hover:bg-emerald-100">
              Mark Sent
            </button>
          </form>
          <a
            href={waLink}
            target="_blank"
            rel="noopener noreferrer"
            className="rounded-lg border border-green-300 bg-green-50 px-3 py-1.5 text-xs font-semibold text-green-800 transition hover:bg-green-100 text-center"
          >
            WhatsApp
          </a>
          <button
            onClick={handleCopyMessage}
            className="rounded-lg border border-blue-300 bg-blue-50 px-3 py-1.5 text-xs font-semibold text-blue-800 transition hover:bg-blue-100"
          >
            Copy Message
          </button>
          <form action={dismissCertificateReminder} className="contents">
            <input type="hidden" name="id" value={id} />
            <input type="hidden" name="customerId" value={customerId} />
            <button type="submit" className="rounded-lg border border-slate-300 bg-slate-50 px-3 py-1.5 text-xs font-semibold text-slate-700 transition hover:bg-slate-100">
              Dismiss
            </button>
          </form>
        </div>
      </div>
    </div>
  );
}
