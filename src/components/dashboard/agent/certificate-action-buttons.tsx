'use client';

import { markCertificateReminderSent, dismissCertificateReminder } from '@/app/(dashboard)/dashboard/agent/customers/actions';
import { buildWhatsAppDeepLink } from '@/lib/whatsapp';

type CertificateActionButtonsProps = {
  id: string;
  customerId: string;
  message: string;
  mobile: string;
  reminderStatus: string;
};

export function CertificateActionButtons({ id, customerId, message, mobile, reminderStatus }: CertificateActionButtonsProps) {
  const waLink = buildWhatsAppDeepLink(mobile, message);

  const handleCopyMessage = async () => {
    try {
      await navigator.clipboard.writeText(message);
      alert('Message copied to clipboard');
    } catch (err) {
      console.error('Failed to copy:', err);
    }
  };

  if (reminderStatus !== 'PENDING') {
    return null;
  }

  return (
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
  );
}
