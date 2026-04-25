import Link from 'next/link';
import { redirect } from 'next/navigation';
import { DynamicServiceFields } from '@/components/dashboard/agent/dynamic-service-fields';
import { DocumentFileInput } from '@/components/dashboard/agent/document-file-input';
import { createUserApplication } from '@/app/(dashboard)/dashboard/user/new/actions';
import { getCurrentUser } from '@/lib/auth';
import { getUserApplicationDetail, getUserServices } from '@/lib/user';
import { MAX_UPLOAD_SIZE_MB } from '@/lib/upload-constants';

type NewPageProps = {
  searchParams?: Promise<{
    serviceId?: string;
    error?: string;
    applicationNo?: string;
  }>;
};

export default async function NewUserApplicationPage({ searchParams }: NewPageProps) {
  const resolvedSearchParams = await searchParams;
  const user = await getCurrentUser();

  if (!user || user.role !== 'USER') {
    redirect('/login');
  }

  const services = await getUserServices();
  const editingApplicationNo = resolvedSearchParams?.applicationNo;
  const editingApplication = editingApplicationNo ? await getUserApplicationDetail(user.id, editingApplicationNo) : null;
  const isEditingDraft = Boolean(editingApplication && editingApplication.currentStatus === 'DRAFT');
  const isEditingCorrection = Boolean(editingApplication && editingApplication.currentStatus === 'NEED_CORRECTION');
  const isEditableApplication = Boolean(editingApplication && (editingApplication.currentStatus === 'DRAFT' || editingApplication.currentStatus === 'NEED_CORRECTION'));

  const selectedServiceId = editingApplication?.serviceId ?? resolvedSearchParams?.serviceId ?? services[0]?.id;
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

  return (
    <section className="space-y-5">
      <header className="rounded-2xl border border-white/10 bg-white/5 p-5">
        <p className="text-xs uppercase tracking-[0.16em] text-emerald-300">Citizen Services</p>
        <h3 className="mt-2 text-2xl font-semibold text-white">New Application</h3>
        <p className="mt-2 text-sm text-slate-300">Choose a service, fill the dynamic form, upload documents, and save or submit.</p>
      </header>

      <form className="rounded-2xl border border-white/10 bg-white/5 p-4" method="get">
        <label className="text-xs text-slate-300">
          <span className="mb-1 block uppercase tracking-[0.08em]">Select service</span>
          <div className="flex flex-wrap gap-2">
            <select name="serviceId" defaultValue={selectedService?.id} className="min-w-[20rem] rounded-lg border border-white/15 bg-slate-900/70 px-3 py-2 text-sm text-white outline-none focus:border-emerald-300">
              {services.map((service) => (
                <option key={service.id} value={service.id}>
                  {service.name}
                </option>
              ))}
            </select>
            <button type="submit" className="rounded-lg bg-emerald-400 px-4 py-2 text-sm font-semibold text-slate-950 transition hover:bg-emerald-300">
              Load service form
            </button>
          </div>
        </label>
      </form>

      {resolvedSearchParams?.error ? (
        <p className="rounded-xl border border-red-300/70 bg-red-50 px-4 py-3 text-sm text-red-800">{resolvedSearchParams.error}</p>
      ) : null}

      {editingApplicationNo && !isEditableApplication ? (
        <p className="rounded-xl border border-amber-300/70 bg-amber-50 px-4 py-3 text-sm text-amber-800">
          This application cannot be edited because it is not in draft or correction status.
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

      {selectedService ? (
        <form action={createUserApplication} method="post" encType="multipart/form-data" className="space-y-5 rounded-2xl border border-white/10 bg-slate-900/70 p-5">
          <input type="hidden" name="serviceId" value={selectedService.id} />
          {isEditableApplication ? <input type="hidden" name="applicationNo" value={editingApplicationNo} /> : null}

          <section className="rounded-2xl border border-white/10 bg-white/5 p-4">
            <p className="text-sm font-semibold text-slate-100">Applicant</p>
            <dl className="mt-3 grid gap-3 md:grid-cols-2">
              <div className="rounded-xl border border-white/10 bg-slate-950/50 px-3 py-2">
                <dt className="text-[11px] uppercase tracking-[0.08em] text-slate-400">Name</dt>
                <dd className="mt-1 text-sm text-slate-100">{user.name}</dd>
              </div>
              <div className="rounded-xl border border-white/10 bg-slate-950/50 px-3 py-2">
                <dt className="text-[11px] uppercase tracking-[0.08em] text-slate-400">Mobile</dt>
                <dd className="mt-1 text-sm text-slate-100">{user.phone ?? 'Not available'}</dd>
              </div>
            </dl>
          </section>

          <DynamicServiceFields fields={selectedService.fields} initialValues={fieldValueMap} />

          <section className="rounded-2xl border border-dashed border-white/20 bg-white/5 p-4">
            <p className="text-sm font-semibold text-slate-100">Documents</p>
            {selectedService.documents.length === 0 ? (
              <p className="mt-1 text-sm text-slate-400">No document rules configured for this service.</p>
            ) : (
              <div className="mt-3 space-y-3">
                {selectedService.documents.map((document) => (
                  <label key={document.id} className="block rounded-xl border border-white/10 bg-slate-950/50 p-3 text-xs text-slate-300">
                    <span className="mb-1 block text-sm font-semibold text-slate-100">
                      {document.name}
                      {document.isRequired ? <span className="ml-1 text-red-300">*</span> : null}
                    </span>
                    <DocumentFileInput
                      name={`document_${document.id}`}
                      multiple={document.allowMultiple}
                      accept={document.acceptedTypes.join(',')}
                      className="w-full rounded-lg border border-white/15 bg-slate-950/70 px-3 py-2 text-sm text-slate-100 file:mr-3 file:rounded-md file:border-0 file:bg-emerald-400 file:px-3 file:py-1.5 file:text-xs file:font-semibold file:text-slate-950 hover:file:bg-emerald-300"
                      maxSizeMB={MAX_UPLOAD_SIZE_MB}
                    />
                    <p className="mt-1 text-[11px] text-slate-400">
                      Accepted: {document.acceptedTypes.join(', ')} | Max size: {MAX_UPLOAD_SIZE_MB}MB
                      {document.allowMultiple ? ' | Multiple files allowed' : ' | Single file'}
                      {document.maxFiles ? ` | Max files: ${document.maxFiles}` : ''}
                    </p>
                  </label>
                ))}
              </div>
            )}
            <p className="mt-3 text-xs text-slate-400">Document fields are loaded from the selected service configuration.</p>
          </section>

          <div className="flex flex-wrap gap-2">
            <button type="submit" name="submitMode" value="DRAFT" formNoValidate className="rounded-lg border border-white/15 px-4 py-2 text-sm font-semibold text-slate-100 transition hover:bg-white/10">
              {isEditingDraft ? 'Update Draft' : isEditingCorrection ? 'Save Correction Progress' : 'Save as Draft'}
            </button>
            <button type="submit" name="submitMode" value="SUBMIT" className="rounded-lg bg-emerald-400 px-4 py-2 text-sm font-semibold text-slate-950 transition hover:bg-emerald-300">
              {isEditingDraft ? 'Submit Draft' : isEditingCorrection ? 'Resubmit Application' : 'Submit Application'}
            </button>
            <Link href="/dashboard/user/applications" className="rounded-lg border border-white/15 px-4 py-2 text-sm font-semibold text-slate-100 transition hover:bg-white/10">
              Cancel
            </Link>
          </div>
        </form>
      ) : (
        <p className="rounded-xl border border-white/10 bg-white/5 px-4 py-3 text-sm text-slate-300">No active services found. Ask admin to configure a service first.</p>
      )}
    </section>
  );
}
