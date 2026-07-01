'use client';

import { Check, Copy, MessageCircle, Trash2, XCircle } from 'lucide-react';
import { useTransition } from 'react';
import { buildBrandedMessage, buildWhatsAppDeepLink } from '@/lib/whatsapp';

type CustomerProfileMin = {
  id: string;
  name: string;
  mobile: string;
};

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
  customerProfile: CustomerProfileMin | null;
};

type FollowUpListProps = {
  records: AgentReminder[];
  onRefresh: () => void;
  senderName?: string | null;
};

async function updateReminderStatus(
  recordId: string,
  status: 'PENDING' | 'COMPLETED' | 'CANCELLED'
) {
  const response = await fetch(`/api/agent/reminders/${recordId}`, {
    method: 'PATCH',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ status }),
  });
  if (!response.ok) {
    throw new Error('Failed to update status');
  }
  return response.json();
}

async function deleteReminder(recordId: string) {
  const response = await fetch(`/api/agent/reminders/${recordId}`, {
    method: 'DELETE',
  });
  if (!response.ok) {
    throw new Error('Failed to delete reminder');
  }
  return response.json();
}

function getReminderLabel(type: string) {
  const map: Record<string, string> = {
    FORM_FOLLOW_UP: 'Form Follow-up',
    PAYMENT_FOLLOW_UP: 'Payment Follow-up',
    LOAN_FOLLOW_UP: 'Loan Follow-up',
    BIRTHDAY: 'Birthday',
    GENERAL_TASK: 'General Task',
  };
  return map[type] || type;
}

function getMessageText(record: AgentReminder, senderName?: string | null) {
  const name = record.customerProfile?.name || record.customerName || 'Customer';
  const text = `Hello ${name}, this is a quick reminder regarding: "${record.title}". Please contact us if you have any questions.`;
  return buildBrandedMessage(text, senderName);
}

function FollowUpItem({
  record,
  onRefresh,
  senderName,
}: {
  record: AgentReminder;
  onRefresh: () => void;
  senderName?: string | null;
}) {
  const [isPending, startTransition] = useTransition();

  const reminderDateStr = new Intl.DateTimeFormat('en-IN', {
    dateStyle: 'medium',
    timeStyle: 'short',
  }).format(new Date(record.reminderAt));

  const custName = record.customerProfile?.name || record.customerName;
  const custMobile = record.customerProfile?.mobile || record.mobile;
  const messageText = getMessageText(record, senderName);
  const waLink = custMobile ? buildWhatsAppDeepLink(custMobile, messageText) : null;

  const handleStatusChange = (newStatus: 'PENDING' | 'COMPLETED' | 'CANCELLED') => {
    startTransition(async () => {
      const result = await updateReminderStatus(record.id, newStatus);
      if (result.success) {
        onRefresh();
      }
    });
  };

  const handleDelete = () => {
    if (!confirm('Are you sure you want to delete this reminder?')) return;
    startTransition(async () => {
      const result = await deleteReminder(record.id);
      if (result.success) {
        onRefresh();
      }
    });
  };

  const handleCopyMessage = () => {
    navigator.clipboard.writeText(messageText);
    alert('Message copied to clipboard.');
  };

  const isPendingReminder = record.status === 'PENDING';
  const typeBadgeColor = {
    FORM_FOLLOW_UP: 'bg-blue-50 text-blue-700 border-blue-200',
    PAYMENT_FOLLOW_UP: 'bg-emerald-50 text-emerald-700 border-emerald-200',
    LOAN_FOLLOW_UP: 'bg-purple-50 text-purple-700 border-purple-200',
    BIRTHDAY: 'bg-pink-50 text-pink-700 border-pink-200',
    GENERAL_TASK: 'bg-slate-50 text-slate-700 border-slate-200',
  }[record.type] || 'bg-slate-50 text-slate-700 border-slate-200';

  return (
    <div className={`rounded-xl border p-4 bg-white shadow-sm border-slate-200 hover:border-slate-300 transition`}>
      <div className="flex flex-col md:flex-row md:items-start justify-between gap-4">
        <div className="flex-1 space-y-2">
          <div className="flex flex-wrap items-center gap-2">
            <span className={`inline-flex items-center rounded-full border px-2 py-0.5 text-xs font-semibold ${typeBadgeColor}`}>
              {getReminderLabel(record.type)}
            </span>
            <span className="text-xs text-slate-500 font-medium">{reminderDateStr}</span>
            {record.status !== 'PENDING' && (
              <span className={`inline-flex items-center rounded-full px-2 py-0.5 text-xs font-bold uppercase tracking-wider ${
                record.status === 'COMPLETED' ? 'bg-emerald-100 text-emerald-800' : 'bg-slate-100 text-slate-800'
              }`}>
                {record.status}
              </span>
            )}
          </div>

          <h4 className="font-semibold text-slate-900 text-base">{record.title}</h4>

          {custName && (
            <div className="text-sm font-medium text-slate-700">
              Contact: <span className="font-bold text-slate-900">{custName}</span>
              {custMobile && <span className="text-slate-500 ml-1">({custMobile})</span>}
            </div>
          )}

          {record.notes && (
            <p className="text-sm text-slate-600 bg-slate-50 p-2.5 rounded-lg border border-slate-100 italic">
              {record.notes}
            </p>
          )}
        </div>
      </div>

      <div className="mt-4 flex flex-wrap gap-2 pt-3 border-t border-slate-100">
        {custMobile && (
          <>
            <button
              onClick={handleCopyMessage}
              disabled={isPending}
              className="flex items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-xs font-semibold text-slate-700 transition hover:bg-slate-100 disabled:opacity-50 cursor-pointer"
            >
              <Copy className="h-3.5 w-3.5" />
              Copy Text
            </button>

            {waLink && (
              <a
                href={waLink}
                target="_blank"
                rel="noopener noreferrer"
                className="flex items-center gap-1.5 rounded-lg bg-green-600 px-3 py-1.5 text-xs font-semibold text-white transition hover:bg-green-700 cursor-pointer"
              >
                <MessageCircle className="h-3.5 w-3.5" />
                WhatsApp
              </a>
            )}
          </>
        )}

        {isPendingReminder && (
          <>
            <button
              onClick={() => handleStatusChange('COMPLETED')}
              disabled={isPending}
              className="flex items-center gap-1.5 rounded-lg bg-blue-600 px-3 py-1.5 text-xs font-semibold text-white transition hover:bg-blue-700 disabled:opacity-50 cursor-pointer"
            >
              <Check className="h-3.5 w-3.5" />
              Complete
            </button>

            <button
              onClick={() => handleStatusChange('CANCELLED')}
              disabled={isPending}
              className="flex items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-xs font-semibold text-slate-700 transition hover:bg-slate-100 disabled:opacity-50 cursor-pointer"
            >
              <XCircle className="h-3.5 w-3.5" />
              Cancel Reminder
            </button>
          </>
        )}

        <button
          onClick={handleDelete}
          disabled={isPending}
          className="flex items-center gap-1.5 rounded-lg border border-rose-300 bg-rose-50 px-3 py-1.5 text-xs font-semibold text-rose-700 transition hover:bg-rose-100 disabled:opacity-50 ml-auto cursor-pointer"
        >
          <Trash2 className="h-3.5 w-3.5" />
          Delete
        </button>
      </div>
    </div>
  );
}

export function FollowUpList({ records, onRefresh, senderName }: FollowUpListProps) {
  const pending = records.filter((r) => r.status === 'PENDING');
  const completed = records.filter((r) => r.status === 'COMPLETED');
  const cancelled = records.filter((r) => r.status === 'CANCELLED');

  return (
    <div className="space-y-6">
      {pending.length > 0 && (
        <section>
          <h3 className="mb-3 text-sm font-bold text-slate-900 uppercase tracking-wide">
            Active Due Reminders ({pending.length})
          </h3>
          <div className="space-y-3">
            {pending.map((record) => (
              <FollowUpItem
                key={record.id}
                record={record}
                onRefresh={onRefresh}
                senderName={senderName}
              />
            ))}
          </div>
        </section>
      )}

      {completed.length > 0 && (
        <section>
          <h3 className="mb-3 text-sm font-bold text-slate-900 uppercase tracking-wide text-slate-500">
            Completed Reminders ({completed.length})
          </h3>
          <div className="space-y-3 opacity-80">
            {completed.map((record) => (
              <FollowUpItem
                key={record.id}
                record={record}
                onRefresh={onRefresh}
                senderName={senderName}
              />
            ))}
          </div>
        </section>
      )}

      {cancelled.length > 0 && (
        <section>
          <h3 className="mb-3 text-sm font-bold text-slate-900 uppercase tracking-wide text-slate-500">
            Cancelled Reminders ({cancelled.length})
          </h3>
          <div className="space-y-3 opacity-60">
            {cancelled.map((record) => (
              <FollowUpItem
                key={record.id}
                record={record}
                onRefresh={onRefresh}
                senderName={senderName}
              />
            ))}
          </div>
        </section>
      )}

      {records.length === 0 && (
        <div className="rounded-xl border border-slate-200 bg-slate-50 p-8 text-center">
          <p className="text-sm text-slate-600">No follow-up reminders saved. Create your first reminder above.</p>
        </div>
      )}
    </div>
  );
}
