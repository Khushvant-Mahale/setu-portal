'use client';

import { Check, Copy, MessageCircle, Trash2 } from 'lucide-react';
import { useTransition } from 'react';
import { buildBrandedMessage, buildWhatsAppDeepLink } from '@/lib/whatsapp';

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

type CertificateFollowUpListProps = {
  records: CertificateRecord[];
  onRefresh: () => void;
  senderName?: string | null;
};

async function updateCertificateFollowUpStatus(
  recordId: string,
  status: 'PENDING' | 'SENT' | 'DISMISSED'
) {
  const response = await fetch(`/api/certificate-followups/${recordId}`, {
    method: 'PATCH',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ status }),
  });
  if (!response.ok) {
    throw new Error('Failed to update follow-up');
  }
  return response.json();
}

async function deleteCertificateFollowUp(recordId: string) {
  const response = await fetch(`/api/certificate-followups/${recordId}`, {
    method: 'DELETE',
  });
  if (!response.ok) {
    throw new Error('Failed to delete follow-up');
  }
  return response.json();
}

function getMessageText(record: CertificateRecord, senderName?: string | null) {
  const expiryDate = new Intl.DateTimeFormat('en-IN', { dateStyle: 'medium' }).format(
    new Date(record.expiresAt)
  );

  const isExpired = new Date(record.expiresAt) < new Date();

  if (isExpired) {
    return buildBrandedMessage(
      `Hello ${record.customerName}, your ${record.certificateType} expired on ${expiryDate}. Please contact us for renewal assistance.`,
      senderName,
    );
  } else {
    return buildBrandedMessage(
      `Hello ${record.customerName}, your ${record.certificateType} will expire on ${expiryDate}. Please contact us for renewal assistance.`,
      senderName,
    );
  }
}

function getWhatsAppUrl(record: CertificateRecord, senderName?: string | null) {
  const message = getMessageText(record, senderName);
  return buildWhatsAppDeepLink(record.customerMobile, message);
}

function getCategoryLabel(record: CertificateRecord): 'active' | 'upcoming' | 'completed' {
  const now = new Date();
  const expiryDate = new Date(record.expiresAt);
  const daysUntilExpiry = Math.ceil((expiryDate.getTime() - now.getTime()) / (1000 * 60 * 60 * 24));

  if (record.reminderStatus === 'PENDING' && (expiryDate < now || daysUntilExpiry <= record.reminderDaysBefore)) {
    return 'active';
  }

  if (record.reminderStatus === 'PENDING' && daysUntilExpiry > record.reminderDaysBefore) {
    return 'upcoming';
  }

  return 'completed';
}

function CertificateFollowUpItem({
  record,
  category,
  onRefresh,
  senderName,
}: {
  record: CertificateRecord;
  category: 'active' | 'upcoming' | 'completed';
  onRefresh: () => void;
  senderName?: string | null;
}) {
  const [isPending, startTransition] = useTransition();
  const expiryDate = new Intl.DateTimeFormat('en-IN', { dateStyle: 'medium' }).format(
    new Date(record.expiresAt)
  );
  const messageText = getMessageText(record, senderName);
  const waLink = getWhatsAppUrl(record, senderName);

  const handleMarkSent = () => {
    startTransition(async () => {
      const result = await updateCertificateFollowUpStatus(record.id, 'SENT');
      if (result.success) {
        onRefresh();
      }
    });
  };

  const handleDismiss = () => {
    startTransition(async () => {
      const result = await updateCertificateFollowUpStatus(record.id, 'DISMISSED');
      if (result.success) {
        onRefresh();
      }
    });
  };

  const handleDelete = () => {
    startTransition(async () => {
      const result = await deleteCertificateFollowUp(record.id);
      if (result.success) {
        onRefresh();
      }
    });
  };

  const handleCopyMessage = () => {
    navigator.clipboard.writeText(messageText);
  };

  const isActive = category === 'active';

  return (
    <div className={`rounded-xl border p-4 ${isActive ? 'border-red-300 bg-red-50' : 'border-slate-200 bg-white'}`}>
      <div className="flex items-start justify-between gap-4">
        <div className="flex-1">
          <div className="mb-2 flex items-center gap-2">
            <span className="font-semibold text-slate-900">{record.customerName}</span>
            <span className="text-xs font-medium text-slate-500">{record.customerMobile}</span>
          </div>
          <div className="mb-3 space-y-1 text-sm">
            <div className="text-slate-700">
              <span className="font-medium">Certificate:</span> {record.certificateType}
            </div>
            <div className="text-slate-700">
              <span className="font-medium">Expires:</span> {expiryDate}
            </div>
            {record.note && (
              <div className="text-slate-600">
                <span className="font-medium">Note:</span> {record.note}
              </div>
            )}
          </div>
          <p className="rounded-lg bg-slate-100 p-2 text-xs text-slate-800">{messageText}</p>
        </div>
      </div>

      <div className="mt-3 flex flex-wrap gap-2">
        <button
          onClick={handleCopyMessage}
          disabled={isPending}
          className="flex items-center gap-1 rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-xs font-medium text-slate-700 transition hover:bg-slate-100 disabled:opacity-50"
        >
          <Copy className="h-3.5 w-3.5" />
          Copy Message
        </button>

        <a
          href={waLink}
          target="_blank"
          rel="noopener noreferrer"
          className="flex items-center gap-1 rounded-lg bg-green-600 px-3 py-1.5 text-xs font-medium text-white transition hover:bg-green-700"
        >
          <MessageCircle className="h-3.5 w-3.5" />
          WhatsApp
        </a>

        {category !== 'completed' && (
          <>
            <button
              onClick={handleMarkSent}
              disabled={isPending}
              className="flex items-center gap-1 rounded-lg bg-blue-600 px-3 py-1.5 text-xs font-medium text-white transition hover:bg-blue-700 disabled:opacity-50"
            >
              <Check className="h-3.5 w-3.5" />
              Mark Sent
            </button>

            <button
              onClick={handleDismiss}
              disabled={isPending}
              className="flex items-center gap-1 rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-xs font-medium text-slate-700 transition hover:bg-slate-100 disabled:opacity-50"
            >
              Dismiss
            </button>
          </>
        )}

        <button
          onClick={handleDelete}
          disabled={isPending}
          className="flex items-center gap-1 rounded-lg border border-red-300 bg-red-50 px-3 py-1.5 text-xs font-medium text-red-700 transition hover:bg-red-100 disabled:opacity-50"
        >
          <Trash2 className="h-3.5 w-3.5" />
          Delete
        </button>
      </div>
    </div>
  );
}

export function CertificateFollowUpList({ records, onRefresh, senderName }: CertificateFollowUpListProps) {
  const activeFollowUps = records.filter((r) => getCategoryLabel(r) === 'active');
  const upcomingFollowUps = records.filter((r) => getCategoryLabel(r) === 'upcoming');
  const completedFollowUps = records.filter((r) => getCategoryLabel(r) === 'completed');

  return (
    <div className="space-y-6">
      {/* Active Follow-ups */}
      {activeFollowUps.length > 0 && (
        <section>
          <h3 className="mb-3 text-sm font-semibold text-slate-900">
            Active Due Follow-ups ({activeFollowUps.length})
          </h3>
          <div className="space-y-3">
            {activeFollowUps.map((record) => (
              <CertificateFollowUpItem
                key={record.id}
                record={record}
                category="active"
                onRefresh={onRefresh}
                senderName={senderName}
              />
            ))}
          </div>
        </section>
      )}

      {/* Upcoming Certificates */}
      {upcomingFollowUps.length > 0 && (
        <section>
          <h3 className="mb-3 text-sm font-semibold text-slate-900">
            Upcoming Certificates ({upcomingFollowUps.length})
          </h3>
          <div className="space-y-3">
            {upcomingFollowUps.map((record) => (
              <CertificateFollowUpItem
                key={record.id}
                record={record}
                category="upcoming"
                onRefresh={onRefresh}
                senderName={senderName}
              />
            ))}
          </div>
        </section>
      )}

      {/* Completed/Sent/Dismissed */}
      {completedFollowUps.length > 0 && (
        <section>
          <h3 className="mb-3 text-sm font-semibold text-slate-900">
            Sent / Dismissed History ({completedFollowUps.length})
          </h3>
          <div className="space-y-3">
            {completedFollowUps.map((record) => (
              <CertificateFollowUpItem
                key={record.id}
                record={record}
                category="completed"
                onRefresh={onRefresh}
                senderName={senderName}
              />
            ))}
          </div>
        </section>
      )}

      {records.length === 0 && (
        <div className="rounded-xl border border-slate-200 bg-slate-50 p-8 text-center">
          <p className="text-sm text-slate-600">No certificate follow-ups yet. Create your first follow-up above.</p>
        </div>
      )}
    </div>
  );
}
