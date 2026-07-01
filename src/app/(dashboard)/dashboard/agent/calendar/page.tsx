import { redirect } from 'next/navigation';
import { createAgentReminder, updateAgentReminderStatus } from '@/app/(dashboard)/dashboard/agent/calendar/actions';
import { SubmitButton } from '@/components/dashboard/submit-button';
import { REMINDER_TYPE_LABELS, formatModuleDateTime, getAgentReminderDashboard } from '@/lib/agent-mvp-modules';
import { getCurrentUser } from '@/lib/auth';
import { getAgentCustomerOptions } from '@/lib/cyber-agent';
import { buildWhatsAppDeepLink } from '@/lib/whatsapp';

type CalendarPageProps = {
  searchParams?: Promise<{
    error?: string | string[];
  }>;
};

type ReminderRow = Awaited<ReturnType<typeof getAgentReminderDashboard>>['today'][number];

function firstValue(value?: string | string[]) {
  return Array.isArray(value) ? value[0] : value;
}

function todayValue() {
  return new Date().toISOString().slice(0, 10);
}

function buildReminderMessage(reminder: ReminderRow, senderName: string) {
  if (reminder.type === 'BIRTHDAY') {
    return `Happy Birthday ${reminder.customerName ?? ''}! Wishing you a healthy and successful year ahead.\n\n- ${senderName}`.trim();
  }

  return `Namaste ${reminder.customerName ?? 'Customer'}, reminder: ${reminder.title} on ${formatModuleDateTime(reminder.reminderAt)}.${reminder.notes ? `\nNote: ${reminder.notes}` : ''}\n\n- ${senderName}`;
}

function ReminderSection({ title, rows, emptyText, userName }: { title: string; rows: ReminderRow[]; emptyText: string; userName: string }) {
  return (
    <section className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
      <div className="border-b border-slate-200 px-5 py-4">
        <h4 className="text-lg font-semibold text-slate-950">{title}</h4>
      </div>
      <div className="divide-y divide-slate-100">
        {rows.length === 0 ? (
          <p className="p-5 text-sm text-slate-600">{emptyText}</p>
        ) : (
          rows.map((reminder) => (
            <article key={reminder.id} className="flex flex-wrap items-center justify-between gap-3 px-5 py-4 text-sm">
              <div>
                <p className="font-semibold text-slate-950">{reminder.title}</p>
                <p className="mt-1 text-xs text-slate-600">
                  {REMINDER_TYPE_LABELS[reminder.type]} | {formatModuleDateTime(reminder.reminderAt)}
                </p>
                {reminder.customerName || reminder.mobile ? (
                  <p className="mt-1 text-xs text-slate-500">{[reminder.customerName, reminder.mobile].filter(Boolean).join(' | ')}</p>
                ) : null}
                {reminder.notes ? <p className="mt-1 text-xs text-slate-500">{reminder.notes}</p> : null}
              </div>
              <div className="flex flex-wrap gap-2">
                {reminder.mobile ? (
                  <a href={buildWhatsAppDeepLink(reminder.mobile, buildReminderMessage(reminder, userName))} target="_blank" rel="noreferrer" className="rounded-lg border border-emerald-300 bg-emerald-50 px-3 py-1.5 text-xs font-semibold text-emerald-800">
                    WhatsApp
                  </a>
                ) : null}
                {reminder.status !== 'COMPLETED' ? (
                  <form action={updateAgentReminderStatus}>
                    <input type="hidden" name="reminderId" value={reminder.id} />
                    <input type="hidden" name="status" value="COMPLETED" />
                    <button type="submit" className="rounded-lg bg-[#0b3b82] px-3 py-1.5 text-xs font-semibold text-white">Mark Completed</button>
                  </form>
                ) : null}
              </div>
            </article>
          ))
        )}
      </div>
    </section>
  );
}

export default async function AgentCalendarPage({ searchParams }: CalendarPageProps) {
  const user = await getCurrentUser();
  if (!user || user.role !== 'CYBER_AGENT') {
    redirect('/login');
  }

  const resolved = await searchParams;
  const error = firstValue(resolved?.error);
  const [dashboard, customers] = await Promise.all([
    getAgentReminderDashboard(user.id),
    getAgentCustomerOptions(user.id),
  ]);

  return (
    <section className="space-y-5">
      <header className="rounded-2xl border border-blue-200/80 bg-gradient-to-r from-blue-50/90 via-indigo-50/50 to-white p-6 shadow-sm border-t-4 border-t-blue-600">
        <p className="text-xs font-bold uppercase tracking-[0.16em] text-blue-800">Smart Calendar Desk</p>
        <h3 className="mt-2 text-2xl font-bold text-slate-950">Follow-up Reminders & Schedule</h3>
        <p className="mt-2 max-w-3xl text-sm leading-6 text-slate-700 font-medium">
          Manage customer birthdays, pending work, payment follow-ups, certificate expiry reminders, and tasks.
        </p>
      </header>

      <section className="rounded-2xl border border-emerald-200 bg-emerald-50 p-4 text-sm text-emerald-900">
        Available now: manual reminder tracking and WhatsApp copy/link. Auto WhatsApp/SMS integration is coming later.
      </section>

      {error ? <section className="rounded-2xl border border-rose-200 bg-rose-50 p-4 text-sm font-medium text-rose-800">{error}</section> : null}

      <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
        <p className="text-xs font-semibold uppercase tracking-[0.16em] text-[#0b3b82]">Add Reminder</p>
        <form action={createAgentReminder} className="mt-4 grid gap-4 md:grid-cols-2 xl:grid-cols-3">
          <label className="text-xs font-semibold uppercase tracking-[0.08em] text-slate-600">
            Title
            <input name="title" required placeholder="Example: Call customer for documents" className="mt-1.5 w-full rounded-xl border border-slate-300 bg-white px-3 py-2.5 text-sm text-slate-900" />
          </label>
          <label className="text-xs font-semibold uppercase tracking-[0.08em] text-slate-600">
            Link Customer
            <select name="customerProfileId" className="mt-1.5 w-full rounded-xl border border-slate-300 bg-white px-3 py-2.5 text-sm text-slate-900">
              <option value="">Not linked</option>
              {customers.map((customer) => (
                <option key={customer.id} value={customer.id}>
                  {customer.name} - {customer.mobile}
                </option>
              ))}
            </select>
          </label>
          <label className="text-xs font-semibold uppercase tracking-[0.08em] text-slate-600">
            Type
            <select name="type" required className="mt-1.5 w-full rounded-xl border border-slate-300 bg-white px-3 py-2.5 text-sm text-slate-900">
              {Object.entries(REMINDER_TYPE_LABELS).map(([value, label]) => (
                <option key={value} value={value}>{label}</option>
              ))}
            </select>
          </label>
          <label className="text-xs font-semibold uppercase tracking-[0.08em] text-slate-600">
            Customer Name
            <input name="customerName" className="mt-1.5 w-full rounded-xl border border-slate-300 bg-white px-3 py-2.5 text-sm text-slate-900" />
          </label>
          <label className="text-xs font-semibold uppercase tracking-[0.08em] text-slate-600">
            Mobile
            <input name="mobile" minLength={10} maxLength={10} inputMode="numeric" className="mt-1.5 w-full rounded-xl border border-slate-300 bg-white px-3 py-2.5 text-sm text-slate-900" />
          </label>
          <div className="grid gap-3 sm:grid-cols-2">
            <label className="text-xs font-semibold uppercase tracking-[0.08em] text-slate-600">
              Reminder Date
              <input name="reminderDate" type="date" defaultValue={todayValue()} required className="mt-1.5 w-full rounded-xl border border-slate-300 bg-white px-3 py-2.5 text-sm text-slate-900" />
            </label>
            <label className="text-xs font-semibold uppercase tracking-[0.08em] text-slate-600">
              Time
              <input name="reminderTime" type="time" className="mt-1.5 w-full rounded-xl border border-slate-300 bg-white px-3 py-2.5 text-sm text-slate-900" />
            </label>
          </div>
          <label className="text-xs font-semibold uppercase tracking-[0.08em] text-slate-600 md:col-span-2 xl:col-span-3">
            Notes
            <textarea name="notes" rows={3} className="mt-1.5 w-full rounded-xl border border-slate-300 bg-white px-3 py-2.5 text-sm text-slate-900" />
          </label>
          <div className="md:col-span-2 xl:col-span-3">
            <SubmitButton idleLabel="Save Reminder" pendingLabel="Saving..." className="rounded-xl bg-[#0b3b82] px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-[#092f68]" />
          </div>
        </form>
      </section>

      <div className="grid gap-5 xl:grid-cols-2">
        <ReminderSection title="Today" rows={dashboard.today} emptyText="No reminders due today." userName={user.name} />
        <ReminderSection title="Overdue" rows={dashboard.overdue} emptyText="No overdue reminders." userName={user.name} />
        <ReminderSection title="Upcoming" rows={dashboard.upcoming} emptyText="No upcoming reminders." userName={user.name} />
        <ReminderSection title="Completed" rows={dashboard.completed} emptyText="No completed reminders yet." userName={user.name} />
      </div>
    </section>
  );
}
