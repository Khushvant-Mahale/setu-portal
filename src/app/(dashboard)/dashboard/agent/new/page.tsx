import Link from 'next/link';
import { randomUUID } from 'node:crypto';
import { redirect } from 'next/navigation';
import { createCyberAgentApplication } from '@/app/(dashboard)/dashboard/agent/new/actions';
import { ApplicationFormShell } from '@/components/dashboard/application-form-shell';
import { ApplicationSubmitControls } from '@/components/dashboard/application-submit-controls';
import { DynamicServiceFields } from '@/components/dashboard/agent/dynamic-service-fields';
import { DocumentFileInput } from '@/components/dashboard/agent/document-file-input';
import { ServicePricingFields } from '@/components/dashboard/agent/service-pricing-fields';
import { ServiceSelector } from '@/components/dashboard/agent/service-selector';
import { getCurrentUser } from '@/lib/auth';
import { decimalToNumber, getAgentServices, getCyberAgentApplicationDetail } from '@/lib/cyber-agent';
import { getOrCreateAgentWallet, getDistrictAwareServiceFee } from '@/lib/agent-wallet';
import { getAllDistrictsForSelection } from '@/lib/master-data';
import { MAX_UPLOAD_SIZE_MB } from '@/lib/upload-constants';
import { prisma } from '@/lib/prisma';

type NewPageProps = {
  searchParams?: Promise<{
    serviceId?: string;
    error?: string;
    applicationNo?: string;
    customerId?: string;
  }>;
};

function formatActionError(value?: string) {
  if (!value) {
    return null;
  }

  try {
    return decodeURIComponent(value.replace(/\+/g, ' '));
  } catch {
    return value.replace(/\+/g, ' ');
  }
}

export default async function NewCyberAgentApplicationPage({ searchParams }: NewPageProps) {
  const resolvedSearchParams = await searchParams;
  const user = await getCurrentUser();

  if (!user || user.role !== 'CYBER_AGENT') {
    redirect('/login');
  }

  const [services, wallet, availableDistricts] = await Promise.all([
    getAgentServices(user.id),
    getOrCreateAgentWallet(user.id),
    getAllDistrictsForSelection(),
  ]);
  const editingApplicationNo = resolvedSearchParams?.applicationNo;
  const editingApplication = editingApplicationNo ? await getCyberAgentApplicationDetail(user.id, editingApplicationNo) : null;
  const isEditingDraft = Boolean(editingApplication && editingApplication.currentStatus === 'DRAFT');
  const isEditingCorrection = Boolean(editingApplication && editingApplication.currentStatus === 'NEED_CORRECTION');
  const isEditingSubmittedBeforeAssignment = Boolean(editingApplication && editingApplication.currentStatus === 'SUBMITTED' && editingApplication.assignments.length === 0);
  const isEditableApplication = Boolean(editingApplication && (editingApplication.currentStatus === 'DRAFT' || editingApplication.currentStatus === 'NEED_CORRECTION' || isEditingSubmittedBeforeAssignment));

  const customerId = resolvedSearchParams?.customerId;
  const customerProfile = customerId ? await prisma.customerProfile.findUnique({
    where: { id: customerId, agentId: user.id }
  }) : null;

  const selectedServiceId = editingApplication?.serviceId ?? resolvedSearchParams?.serviceId;
  const selectedService = selectedServiceId ? services.find((service) => service.id === selectedServiceId) : null;

  let regularFee = Number(selectedService?.regularServiceFee ?? 100);
  let fastFee = Number(selectedService?.fastServiceFee ?? 200);

  if (selectedService && user.district) {
    const [regularOverride, fastOverride] = await Promise.all([
      getDistrictAwareServiceFee(selectedService.id, user.district, 'REGULAR'),
      getDistrictAwareServiceFee(selectedService.id, user.district, 'FAST'),
    ]);
    regularFee = regularOverride.selectedFee;
    fastFee = fastOverride.selectedFee;
  }
  const fieldValueEntries =
    (editingApplication?.fieldValues ?? []).map((fieldValue) => {
      const value =
        fieldValue.valueText ??
        (fieldValue.valueNumber !== null ? String(fieldValue.valueNumber) : null) ??
        (fieldValue.valueBoolean !== null ? String(fieldValue.valueBoolean) : null) ??
        '';

      return [fieldValue.serviceFieldId, value];
    }) ?? [];

  const capturedFieldValueMap = Object.fromEntries(fieldValueEntries);
  const fieldValueMap = capturedFieldValueMap;

  const customerNameValue = editingApplication?.applicant.name ?? customerProfile?.name ?? '';
  const customerPhoneValue = editingApplication?.applicant.phone ?? customerProfile?.mobile ?? '';
  const defaultDistrictValue = editingApplication?.district ?? user.district ?? editingApplication?.customerProfile?.district ?? customerProfile?.district ?? availableDistricts[0] ?? 'Dhule';
  const errorMessage = formatActionError(resolvedSearchParams?.error);
  const existingDocumentRuleIds = new Set(
    (editingApplication?.documents ?? [])
      .map((document) => document.serviceDocumentRuleId)
      .filter((documentRuleId): documentRuleId is string => Boolean(documentRuleId)),
  );
  const draftApplicationNo = editingApplicationNo ?? `SETU-${Date.now()}-${randomUUID().slice(0, 8).toUpperCase()}`;

  return (
    <section className="space-y-5">


      {!selectedService && !editingApplicationNo ? (
        <>
          {services.length === 0 ? (
            <div className="rounded-2xl border border-amber-300/30 bg-amber-500/10 p-5 text-amber-100">
              <p className="text-sm font-semibold">No services have been assigned to your account yet.</p>
              <p className="mt-2 text-sm text-amber-50/90">Ask an administrator to enable access to one or more services before creating applications.</p>
            </div>
          ) : (
            <ServiceSelector services={services} />
          )}
        </>
      ) : (
        <>
          <form className="rounded-2xl border border-slate-200 bg-slate-50 p-4" method="get">
            <div className="grid gap-3 lg:grid-cols-[1fr_auto]">
              <label className="text-xs text-slate-700">
                <span className="mb-1 block uppercase tracking-[0.08em]">Select service</span>
                <select name="serviceId" defaultValue={selectedService?.id} className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 outline-none focus:border-blue-500 focus:ring-1 focus:ring-blue-500">
                  {services.map((service) => (
                    <option key={service.id} value={service.id}>
                      {service.name}
                    </option>
                  ))}
                </select>
              </label>
              <div className="flex items-end gap-2">
                <button type="submit" className="rounded-lg bg-blue-600 px-4 py-2 text-sm font-semibold text-white transition hover:bg-blue-700">
                  Load form
                </button>
                <Link href="/dashboard/agent/new" className="rounded-lg border border-slate-300 bg-white px-4 py-2 text-sm font-semibold text-slate-700 transition hover:bg-slate-100">
                  Clear
                </Link>
              </div>
            </div>
          </form>

          {errorMessage ? (
            <p className="rounded-xl border border-red-300 bg-red-50 px-4 py-3 text-sm text-red-800">{errorMessage}</p>
          ) : null}

          {editingApplicationNo && !isEditableApplication ? (
            <p className="rounded-xl border border-amber-300 bg-amber-50 px-4 py-3 text-sm text-amber-800">
              This application is locked. Assigned, under review, completed, rejected, or withdrawn applications cannot be edited directly.
            </p>
          ) : null}

          {isEditingCorrection && editingApplication?.correctionRemark ? (
            <section className="rounded-2xl border border-amber-300 bg-amber-50 p-4 text-amber-950">
              <p className="text-xs uppercase tracking-[0.12em] text-amber-700">Processor Query</p>
              <p className="mt-2 text-sm text-amber-900">{editingApplication.correctionRemark}</p>
              <p className="mt-2 text-xs text-amber-800">
                Application number: {editingApplication.applicationNo}
                {editingApplication.correctionRequestedAt ? ` | Requested on ${new Intl.DateTimeFormat('en-IN', { dateStyle: 'medium', timeStyle: 'short' }).format(editingApplication.correctionRequestedAt)}` : ''}
              </p>
            </section>
          ) : null}

          {selectedService && (!editingApplicationNo || isEditableApplication) ? (
            <ApplicationFormShell action={createCyberAgentApplication} className="space-y-5 rounded-2xl border border-slate-200 bg-white p-5">
              <input type="hidden" name="serviceId" value={selectedService.id} />
              <input type="hidden" name="customerProfileId" value={editingApplication?.customerProfileId ?? customerProfile?.id ?? ''} />
              <input type="hidden" name="applicationNo" value={draftApplicationNo} />

              <section className="grid gap-3 md:grid-cols-2">
                <label className="text-xs text-slate-700">
                  <span className="mb-1 block uppercase tracking-[0.08em]">Customer name</span>
                  <input
                    name="customerName"
                    required
                    defaultValue={customerNameValue}
                    className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 outline-none focus:border-blue-500 focus:ring-1 focus:ring-blue-500"
                    placeholder="Enter customer full name"
                  />
                </label>
                <label className="text-xs text-slate-700">
                  <span className="mb-1 block uppercase tracking-[0.08em]">Customer mobile</span>
                  <input
                    name="customerPhone"
                    required
                    minLength={10}
                    maxLength={10}
                    defaultValue={customerPhoneValue}
                    className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 outline-none focus:border-blue-500 focus:ring-1 focus:ring-blue-500"
                    placeholder="9876543210"
                  />
                </label>

                <label className="text-xs text-slate-700 md:col-span-2">
                  <span className="mb-1 block uppercase tracking-[0.08em] font-semibold text-blue-900">
                    Target Processing District / अर्ज प्रक्रिया जिल्हा <span className="text-red-600">*</span>
                  </span>
                  <select
                    name="processingDistrict"
                    required
                    defaultValue={defaultDistrictValue}
                    className="w-full rounded-lg border border-blue-300 bg-blue-50/60 px-3 py-2 text-sm text-slate-900 outline-none focus:border-blue-600 focus:ring-1 focus:ring-blue-600 font-medium"
                  >
                    {availableDistricts.map((dist) => (
                      <option key={dist} value={dist}>
                        {dist}
                      </option>
                    ))}
                  </select>
                  <p className="mt-1 text-[11px] text-slate-500">Applications will be assigned and routed exclusively to verified processors operating within this district.</p>
                </label>
              </section>

              <DynamicServiceFields fields={selectedService.fields} initialValues={fieldValueMap} />

              <section className="rounded-2xl border border-blue-200 bg-blue-50 p-4">
                <p className="text-sm font-semibold text-slate-900">Documents</p>
                {selectedService.documents.length === 0 ? (
                  <p className="mt-1 text-sm text-slate-600">No document rules configured for this service.</p>
                ) : (
                  <div className="mt-3 grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-3">
                    {selectedService.documents.map((document) => {
                      const formattedTypes = document.acceptedTypes
                        .map((t) => t.split('/')[1] || t)
                        .join(', ')
                        .toUpperCase();
                      return (
                        <label key={document.id} className="flex flex-col justify-between rounded-xl border border-blue-200 bg-white p-3 text-xs text-slate-700 shadow-sm">
                          <span className="mb-2 block text-sm font-semibold text-slate-900">
                            {document.name}
                            {document.isRequired ? <span className="ml-1 text-red-600 font-bold">*</span> : null}
                          </span>
                          <div className="space-y-1.5">
                            <DocumentFileInput
                              name={`document_${document.id}`}
                              multiple={document.allowMultiple}
                              accept={document.acceptedTypes.join(',')}
                              className="w-full rounded-lg border border-slate-300 bg-slate-50 px-2 py-1 text-xs text-slate-900 file:mr-2 file:rounded-md file:border-0 file:bg-blue-600 file:px-2.5 file:py-1 file:text-xs file:font-semibold file:text-white hover:file:bg-blue-700 cursor-pointer"
                              maxSizeMB={MAX_UPLOAD_SIZE_MB}
                              requiredForSubmit={document.isRequired && !existingDocumentRuleIds.has(document.id)}
                              documentLabel={document.name}
                            />
                            <p className="text-[10px] text-slate-500 font-medium leading-tight">
                              Formats: {formattedTypes} | Max: {MAX_UPLOAD_SIZE_MB}MB
                              {document.allowMultiple ? ' (Multi)' : ''}
                            </p>
                          </div>
                        </label>
                      );
                    })}
                  </div>
                )}
                <p className="mt-3 text-xs text-slate-600">Document fields are loaded from the selected service configuration.</p>
              </section>

              <ServicePricingFields
                regularServiceFee={regularFee}
                fastServiceFee={fastFee}
                walletBalance={decimalToNumber(wallet.balance)}
              />

              <ApplicationSubmitControls
                draftLabel={isEditingDraft ? 'Update Draft' : isEditingCorrection ? 'Save Correction Progress' : isEditingSubmittedBeforeAssignment ? 'Save Submitted Edit' : 'Save as Draft'}
                submitLabel={isEditingDraft ? 'Submit Draft' : isEditingCorrection ? 'Resubmit Application' : isEditingSubmittedBeforeAssignment ? 'Update Submitted Application' : 'Submit Application'}
                cancelHref="/dashboard/agent/applications"
                draftPendingLabel="Saving..."
                submitPendingLabel="Submitting..."
              />
            </ApplicationFormShell>
          ) : !selectedService && !editingApplicationNo ? null : !selectedService ? (
            <p className="rounded-xl border border-slate-200 bg-slate-50 px-4 py-3 text-sm text-slate-600">No active services found. Ask admin to configure a service first.</p>
          ) : null}
        </>
      )}
    </section>
  );
}
