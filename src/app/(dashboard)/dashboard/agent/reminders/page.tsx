import { getCurrentUser } from '@/lib/auth';
import { getDueCertificateReminders, calculateCertificateReminderState } from '@/lib/cyber-agent';
import { ReminderItem } from '@/components/dashboard/agent/reminder-item';
import { buildBrandedMessage } from '@/lib/whatsapp';

function generateWhatsAppMessage(customerName: string, certificateName: string, expiryDate: Date, isExpired: boolean) {
  const dateStr = new Intl.DateTimeFormat('en-IN', { dateStyle: 'medium' }).format(expiryDate);
  if (isExpired) {
    return `Hello ${customerName}, your ${certificateName} certificate expired on ${dateStr}. Please contact us for renewal assistance.`;
  }
  return `Hello ${customerName}, your ${certificateName} certificate will expire on ${dateStr}. Please contact us for renewal assistance.`;
}

export default async function RemindersPage() {
  const user = await getCurrentUser();
  if (!user || user.role !== 'CYBER_AGENT') {
    return null;
  }

  const reminders = await getDueCertificateReminders(user.id);

  const expired = reminders.filter((r) => calculateCertificateReminderState(r.expiresAt, r.reminderDaysBefore).isExpired);
  const dueSoon = reminders.filter((r) => !calculateCertificateReminderState(r.expiresAt, r.reminderDaysBefore).isExpired);

  return (
    <section className="space-y-5">
      <header className="rounded-2xl border border-slate-200 bg-white p-5">
        <h3 className="text-lg font-semibold text-slate-900">Renewal Reminders</h3>
        <p className="mt-1 text-sm text-slate-600">Certificates that have expired or are due for renewal. Use WhatsApp or copy the message to contact customers.</p>
      </header>

      {reminders.length === 0 ? (
        <div className="rounded-2xl border border-slate-200 bg-white p-5 text-center text-slate-600">
          <p>No renewal reminders at this time.</p>
        </div>
      ) : (
        <>
          {expired.length > 0 && (
            <section className="rounded-2xl border border-rose-200 bg-white p-5">
              <h4 className="text-lg font-semibold text-slate-950">Expired ({expired.length})</h4>
              <div className="mt-4 space-y-3">
                {expired.map((r) => {
                  const state = calculateCertificateReminderState(r.expiresAt, r.reminderDaysBefore);
                    const custName = r.customerProfile?.name || r.customerName;
                    const custMobile = r.customerProfile?.mobile || r.customerMobile;
                    const message = buildBrandedMessage(
                      generateWhatsAppMessage(custName, r.serviceName || r.certificateType, r.expiresAt, state.isExpired),
                      user.name,
                    );

                  return (
                    <ReminderItem
                      key={r.id}
                      id={r.id}
                        customerId={r.customerProfile?.id || ''}
                        serviceName={r.serviceName || r.certificateType}
                        customerName={custName}
                        customerMobile={custMobile}
                      expiresAt={r.expiresAt}
                      message={message}
                      daysRemaining={state.daysRemaining}
                      applicationNo={r.application?.applicationNo}
                      isExpired={state.isExpired}
                    />
                  );
                })}
              </div>
            </section>
          )}

          {dueSoon.length > 0 && (
            <section className="rounded-2xl border border-amber-200 bg-white p-5">
              <h4 className="text-lg font-semibold text-slate-950">Due Soon ({dueSoon.length})</h4>
              <div className="mt-4 space-y-3">
                {dueSoon.map((r) => {
                  const state = calculateCertificateReminderState(r.expiresAt, r.reminderDaysBefore);
                    const custName = r.customerProfile?.name || r.customerName;
                    const custMobile = r.customerProfile?.mobile || r.customerMobile;
                    const message = buildBrandedMessage(
                      generateWhatsAppMessage(custName, r.serviceName || r.certificateType, r.expiresAt, state.isExpired),
                      user.name,
                    );

                  return (
                    <ReminderItem
                      key={r.id}
                      id={r.id}
                        customerId={r.customerProfile?.id || ''}
                        serviceName={r.serviceName || r.certificateType}
                        customerName={custName}
                        customerMobile={custMobile}
                      expiresAt={r.expiresAt}
                      message={message}
                      daysRemaining={state.daysRemaining}
                      applicationNo={r.application?.applicationNo}
                      isExpired={state.isExpired}
                    />
                  );
                })}
              </div>
            </section>
          )}
        </>
      )}
    </section>
  );
}
