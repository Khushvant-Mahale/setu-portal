import { randomUUID } from 'node:crypto';
import { redirect } from 'next/navigation';
import { ApplicationFormShell } from '@/components/dashboard/application-form-shell';
import { ApplicationSubmitControls } from '@/components/dashboard/application-submit-controls';
import { DynamicServiceFields } from '@/components/dashboard/agent/dynamic-service-fields';
import { DocumentFileInput } from '@/components/dashboard/agent/document-file-input';
import { ServiceSelector } from '@/components/dashboard/agent/service-selector';
import { createUserApplication } from '@/app/(dashboard)/dashboard/user/new/actions';
import { getCurrentUser } from '@/lib/auth';
import { getUserApplicationDetail, getUserServices } from '@/lib/user';
import { getAllDistrictsForSelection } from '@/lib/master-data';
import { MAX_UPLOAD_SIZE_MB } from '@/lib/upload-constants';

type NewPageProps = {
  searchParams?: Promise<{
    serviceId?: string;
    error?: string;
    applicationNo?: string;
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

export default async function NewUserApplicationPage({ searchParams }: NewPageProps) {
  const resolvedSearchParams = await searchParams;
  const user = await getCurrentUser();

  if (!user || user.role !== 'USER') {
    redirect('/login');
  }

  const [services, availableDistricts] = await Promise.all([
    getUserServices(),
    getAllDistrictsForSelection(),
  ]);
  const editingApplicationNo = resolvedSearchParams?.applicationNo;
  const editingApplication = editingApplicationNo ? await getUserApplicationDetail(user.id, editingApplicationNo) : null;
  const isEditingDraft = Boolean(editingApplication && editingApplication.currentStatus === 'DRAFT');
  const isEditingCorrection = Boolean(editingApplication && editingApplication.currentStatus === 'NEED_CORRECTION');
  const isEditingSubmittedBeforeAssignment = Boolean(editingApplication && editingApplication.currentStatus === 'SUBMITTED' && editingApplication.assignments.length === 0);
  const isEditableApplication = Boolean(editingApplication && (editingApplication.currentStatus === 'DRAFT' || editingApplication.currentStatus === 'NEED_CORRECTION' || isEditingSubmittedBeforeAssignment));

  const selectedServiceId = editingApplication?.serviceId ?? resolvedSearchParams?.serviceId;
  const selectedService = services.find((service) => service.id === selectedServiceId);
  const fieldValueEntries =
    (editingApplication?.fieldValues ?? []).map((fieldValue) => {
      const value =
        fieldValue.valueText ??
        (fieldValue.valueNumber !== null ? String(fieldValue.valueNumber) : null) ??
        (fieldValue.valueBoolean !== null ? String(fieldValue.valueBoolean) : null) ??
        '';

      return [fieldValue.serviceFieldId, value];
    }) ?? [];

  const fieldValueMap = Object.fromEntries(fieldValueEntries);
  const defaultDistrictValue = editingApplication?.district ?? user.district ?? availableDistricts[0] ?? 'Dhule';
  const errorMessage = formatActionError(resolvedSearchParams?.error);
  const existingDocumentRuleIds = new Set(
    (editingApplication?.documents ?? [])
      .map((document) => document.serviceDocumentRuleId)
      .filter((documentRuleId): documentRuleId is string => Boolean(documentRuleId)),
  );
  const draftApplicationNo = editingApplicationNo ?? `SETU-${Date.now()}-${randomUUID().slice(0, 8).toUpperCase()}`;

  if (!selectedService && !editingApplicationNo) {
    return (
      <section className="space-y-5">
        <header className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
          <p className="text-xs uppercase tracking-[0.16em] text-emerald-700 font-bold">Citizen Services</p>
          <h3 className="mt-2 text-2xl font-semibold text-slate-950">New Application</h3>
          <p className="mt-2 text-sm text-slate-655">Choose an active service to begin your application.</p>
        </header>

        <ServiceSelector services={services} />
      </section>
    );
  }

  return (
    <section className="space-y-5">
      <header className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
        <p className="text-xs uppercase tracking-[0.16em] text-emerald-700 font-bold">Citizen Services</p>
        <h3 className="mt-2 text-2xl font-semibold text-slate-950">New Application</h3>
        <p className="mt-2 text-sm text-slate-600">Choose a service, fill the dynamic form, upload documents, and save or submit.</p>
      </header>

      <form className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm" method="get">
        <label className="text-xs text-slate-700 font-medium">
          <span className="mb-1 block uppercase tracking-[0.08em]">Select service</span>
          <div className="flex flex-wrap gap-2">
            <select name="serviceId" defaultValue={selectedService?.id} className="min-w-[20rem] rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 outline-none focus:border-[#0b3b82]">
              {services.map((service) => (
                <option key={service.id} value={service.id}>
                  {service.name}
                </option>
              ))}
            </select>
            <button type="submit" className="rounded-lg bg-emerald-500 px-4 py-2 text-sm font-semibold text-slate-950 transition hover:bg-emerald-400 shadow-sm">
              Load service form
            </button>
          </div>
        </label>
      </form>

      {errorMessage ? (
        <p className="rounded-xl border border-red-300/70 bg-red-50 px-4 py-3 text-sm text-red-800">{errorMessage}</p>
      ) : null}

      {editingApplicationNo && !isEditableApplication ? (
        <p className="rounded-xl border border-amber-300/70 bg-amber-50 px-4 py-3 text-sm text-amber-800">
          This application is locked. Assigned, under review, completed, rejected, or withdrawn applications cannot be edited directly.
        </p>
      ) : null}

      {isEditingCorrection && editingApplication?.correctionRemark ? (
        <section className="rounded-2xl border border-amber-300/70 bg-amber-50 p-4 text-amber-950">
          <p className="text-xs uppercase tracking-[0.12em] text-amber-700">Processor Query</p>
          <p className="mt-2 text-sm text-amber-900">{editingApplication.correctionRemark}</p>
          <p className="mt-2 text-xs text-amber-800">
            Application number: {editingApplication.applicationNo}
            {editingApplication.correctionRequestedAt ? ` | Requested on ${new Intl.DateTimeFormat('en-IN', { dateStyle: 'medium', timeStyle: 'short' }).format(editingApplication.correctionRequestedAt)}` : ''}
          </p>
        </section>
      ) : null}

      {selectedService && (!editingApplicationNo || isEditableApplication) ? (
        <ApplicationFormShell action={createUserApplication} className="space-y-5 rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
          <input type="hidden" name="serviceId" value={selectedService.id} />
          <input type="hidden" name="applicationNo" value={draftApplicationNo} />

          <section className="rounded-2xl border border-slate-200 bg-slate-50 p-4">
            <p className="text-sm font-semibold text-slate-900">Applicant Details & District Routing</p>
            <dl className="mt-3 grid gap-3 md:grid-cols-2">
              <div className="rounded-xl border border-slate-200 bg-white px-3 py-2">
                <dt className="text-[11px] uppercase tracking-[0.08em] text-slate-500">Name</dt>
                <dd className="mt-1 text-sm text-slate-900">{user.name}</dd>
              </div>
              <div className="rounded-xl border border-slate-200 bg-white px-3 py-2">
                <dt className="text-[11px] uppercase tracking-[0.08em] text-slate-500">Mobile</dt>
                <dd className="mt-1 text-sm text-slate-900">{user.phone ?? 'Not available'}</dd>
              </div>
              {!isEditingCorrection ? (
                <div className="md:col-span-2 rounded-xl border border-emerald-200 bg-emerald-50/50 p-3">
                  <label className="block text-xs font-semibold text-emerald-800 uppercase tracking-[0.08em]">
                    Target Processing District / अर्ज प्रक्रिया जिल्हा <span className="text-red-655">*</span>
                  </label>
                  <select
                    name="processingDistrict"
                    required
                    defaultValue={defaultDistrictValue}
                    className="mt-1.5 w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 outline-none focus:border-emerald-500 font-medium"
                  >
                    {availableDistricts.map((dist) => (
                      <option key={dist} value={dist}>
                        {dist}
                      </option>
                    ))}
                  </select>
                  <p className="mt-1 text-[11px] text-slate-500">Your application will be routed to verified processors assigned to this district.</p>
                </div>
              ) : null}
            </dl>
          </section>

          <DynamicServiceFields fields={selectedService.fields} initialValues={fieldValueMap} />

          <section className="rounded-2xl border border-dashed border-slate-300 bg-slate-50 p-4">
            <p className="text-sm font-semibold text-slate-900">Documents</p>
            {selectedService.documents.length === 0 ? (
              <p className="mt-1 text-sm text-slate-500">No document rules configured for this service.</p>
            ) : (
              <div className="mt-3 grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-3">
                {selectedService.documents.map((document) => {
                  const formattedTypes = document.acceptedTypes
                    .map((t) => t.split('/')[1] || t)
                    .join(', ')
                    .toUpperCase();
                  return (
                    <label key={document.id} className="flex flex-col justify-between rounded-xl border border-slate-200 bg-white p-3 text-xs text-slate-700 shadow-sm">
                      <span className="mb-2 block text-sm font-semibold text-slate-900">
                        {document.name}
                        {document.isRequired ? <span className="ml-1 text-red-655 font-bold">*</span> : null}
                      </span>
                      <div className="space-y-1.5">
                        <DocumentFileInput
                          name={`document_${document.id}`}
                          multiple={document.allowMultiple}
                          accept={document.acceptedTypes.join(',')}
                          className="w-full rounded-lg border border-slate-200 bg-slate-50 px-2 py-1 text-xs text-slate-700 file:mr-2 file:rounded-md file:border-0 file:bg-emerald-50 file:px-2.5 file:py-1 file:text-xs file:font-semibold file:text-emerald-800 hover:file:bg-emerald-100 cursor-pointer border border-slate-200"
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
            <p className="mt-3 text-xs text-slate-505">Document fields are loaded from the selected service configuration.</p>
          </section>

          <ApplicationSubmitControls
            draftLabel={isEditingDraft ? 'Update Draft' : isEditingCorrection ? 'Save Correction Progress' : isEditingSubmittedBeforeAssignment ? 'Save Submitted Edit' : 'Save as Draft'}
            submitLabel={isEditingDraft ? 'Submit Draft' : isEditingCorrection ? 'Resubmit Application' : isEditingSubmittedBeforeAssignment ? 'Update Submitted Application' : 'Submit Application'}
            cancelHref="/dashboard/user/applications"
            draftPendingLabel="Saving..."
            submitPendingLabel="Submitting..."
          />
        </ApplicationFormShell>
      ) : !selectedService ? (
        <p className="rounded-xl border border-slate-200 bg-white px-4 py-3 text-sm text-slate-700 shadow-sm">No active services found. Ask admin to configure a service first.</p>
      ) : null}
    </section>
  );
}
