'use client';

import { useEffect, useState, type FormEvent } from 'react';
import type { DocumentCategory, FieldType } from '@prisma/client';
import { SubmitButton } from '@/components/dashboard/submit-button';

type ServiceBuilderFormProps = {
  action: (formData: FormData) => void | Promise<void>;
  redirectTo?: string;
  mode?: 'create' | 'edit';
  initialService?: {
    id: string;
    code: string;
    name: string;
    description: string | null;
    turnaroundDays: number | null;
    regularServiceFee: string | null;
    fastServiceFee: string | null;
    isActive: boolean;
    fields: Array<{
      id: string;
      label: string;
      key: string;
      fieldType: FieldType;
      placeholder: string | null;
      helpText: string | null;
      isRequired: boolean;
      isActive: boolean;
      sortOrder: number;
      defaultValue: string | null;
      options: unknown;
      validation: unknown;
    }>;
    documents: Array<{
      id: string;
      name: string;
      key: string;
      category: DocumentCategory;
      isRequired: boolean;
      allowMultiple: boolean;
      acceptedTypes: string[];
      maxFiles: number | null;
      sortOrder: number;
    }>;
  };
};

type BuilderFieldType = FieldType;

type BuilderFieldRow = {
  id: string;
  existingId?: string;
  label: string;
  key: string;
  fieldType: BuilderFieldType;
  isRequired: boolean;
  section: string;
  placeholder: string;
  optionsText: string;
  sortOrder: number;
  helpText?: string;
  defaultValue?: string;
  existingOptions?: unknown;
  existingValidation?: Record<string, unknown>;
};

type BuilderDocumentRow = {
  id: string;
  existingId?: string;
  name: string;
  key: string;
  category: DocumentCategory;
  isRequired: boolean;
  acceptedTypesText: string;
  allowMultiple: boolean;
  maxFiles?: number;
  sortOrder: number;
};

const FIELD_TYPE_OPTIONS: BuilderFieldType[] = ['TEXT', 'TEXTAREA', 'NUMBER', 'DATE', 'SELECT', 'FILE', 'EMAIL', 'PHONE', 'RADIO', 'CHECKBOX'];
const DEFAULT_ACCEPTED_TYPES = 'application/pdf,image/jpeg,image/png';

function createRowId(prefix: string) {
  return `${prefix}_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`;
}

function normalizeFieldKey(value: string) {
  return value
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9_]+/g, '_')
    .replace(/^_+|_+$/g, '');
}

function parseCommaSeparatedList(value: string) {
  return value
    .split(',')
    .map((entry) => entry.trim())
    .filter(Boolean);
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return Boolean(value && typeof value === 'object' && !Array.isArray(value));
}

function getFieldSection(validation: unknown) {
  if (isRecord(validation) && typeof validation.section === 'string' && validation.section.trim()) {
    return validation.section.trim();
  }

  return 'Service Details';
}

function getOptionsText(options: unknown) {
  if (!Array.isArray(options)) {
    return '';
  }

  return options.map((entry) => String(entry)).join(',');
}

function createFieldRow(sortOrder: number): BuilderFieldRow {
  return {
    id: createRowId('field'),
    label: '',
    key: '',
    fieldType: 'TEXT',
    isRequired: true,
    section: 'Service Details',
    placeholder: '',
    optionsText: '',
    sortOrder,
  };
}

function createDocumentRow(sortOrder: number): BuilderDocumentRow {
  return {
    id: createRowId('document'),
    name: '',
    key: '',
    category: 'REQUIRED',
    isRequired: true,
    acceptedTypesText: DEFAULT_ACCEPTED_TYPES,
    allowMultiple: false,
    sortOrder,
  };
}

function createInitialFieldRows(initialService?: ServiceBuilderFormProps['initialService']): BuilderFieldRow[] {
  if (!initialService) {
    return [];
  }

  return initialService.fields.map((field) => ({
    id: createRowId('field'),
    existingId: field.id,
    label: field.label,
    key: field.key,
    fieldType: field.fieldType,
    isRequired: field.isRequired,
    section: getFieldSection(field.validation),
    placeholder: field.placeholder ?? '',
    optionsText: getOptionsText(field.options),
    sortOrder: field.sortOrder,
    helpText: field.helpText ?? undefined,
    defaultValue: field.defaultValue ?? undefined,
    existingOptions: field.options ?? undefined,
    existingValidation: isRecord(field.validation) ? field.validation : undefined,
  }));
}

function createInitialDocumentRows(initialService?: ServiceBuilderFormProps['initialService']): BuilderDocumentRow[] {
  if (!initialService) {
    return [];
  }

  return initialService.documents.map((document) => ({
    id: createRowId('document'),
    existingId: document.id,
    name: document.name,
    key: document.key,
    category: document.category,
    isRequired: document.isRequired,
    acceptedTypesText: document.acceptedTypes.join(',') || DEFAULT_ACCEPTED_TYPES,
    allowMultiple: document.allowMultiple,
    maxFiles: document.maxFiles ?? undefined,
    sortOrder: document.sortOrder,
  }));
}

function buildFieldsJson(rows: BuilderFieldRow[]) {
  return rows.map((row) => {
    const normalizedKey = normalizeFieldKey(row.key);
    const parsedOptions = row.fieldType === 'SELECT' || row.fieldType === 'RADIO' || row.fieldType === 'CHECKBOX' ? parseCommaSeparatedList(row.optionsText) : [];
    const section = row.section.trim() || 'Service Details';

    return {
      ...(row.existingId ? { id: row.existingId } : {}),
      label: row.label.trim(),
      key: normalizedKey,
      fieldType: row.fieldType,
      isRequired: row.isRequired,
      placeholder: row.placeholder.trim() || undefined,
      helpText: row.helpText,
      defaultValue: row.defaultValue,
      section,
      options: parsedOptions.length > 0 ? parsedOptions : row.existingOptions ?? [],
      sortOrder: row.sortOrder,
      validation: {
        ...(row.existingValidation ?? {}),
        section,
      },
    };
  });
}

function buildDocumentsJson(rows: BuilderDocumentRow[]) {
  return rows.map((row) => ({
    ...(row.existingId ? { id: row.existingId } : {}),
    name: row.name.trim(),
    key: normalizeFieldKey(row.key),
    category: row.isRequired ? row.category === 'FINAL_OUTPUT' ? 'FINAL_OUTPUT' : 'REQUIRED' : 'OPTIONAL',
    isRequired: row.isRequired,
    acceptedTypes: parseCommaSeparatedList(row.acceptedTypesText),
    allowMultiple: row.allowMultiple,
    maxFiles: row.maxFiles,
    sortOrder: row.sortOrder,
  }));
}

export function ServiceBuilderForm({ action, redirectTo = '/dashboard/admin/services', mode = 'create', initialService }: ServiceBuilderFormProps) {
  const isEditMode = mode === 'edit';
  const [fieldRows, setFieldRows] = useState<BuilderFieldRow[]>(() => createInitialFieldRows(initialService));
  const [documentRows, setDocumentRows] = useState<BuilderDocumentRow[]>(() => createInitialDocumentRows(initialService));
  const [fieldsJson, setFieldsJson] = useState(() => JSON.stringify(buildFieldsJson(createInitialFieldRows(initialService)), null, 2));
  const [documentsJson, setDocumentsJson] = useState(() => JSON.stringify(buildDocumentsJson(createInitialDocumentRows(initialService)), null, 2));
  const [manualFieldsJsonOverride, setManualFieldsJsonOverride] = useState(false);
  const [manualDocumentsJsonOverride, setManualDocumentsJsonOverride] = useState(false);
  const [validationErrors, setValidationErrors] = useState<string[]>([]);
  const [advancedOpen, setAdvancedOpen] = useState(false);

  useEffect(() => {
    if (!manualFieldsJsonOverride) {
      setFieldsJson(JSON.stringify(buildFieldsJson(fieldRows), null, 2));
    }
  }, [fieldRows, manualFieldsJsonOverride]);

  useEffect(() => {
    if (!manualDocumentsJsonOverride) {
      setDocumentsJson(JSON.stringify(buildDocumentsJson(documentRows), null, 2));
    }
  }, [documentRows, manualDocumentsJsonOverride]);

  const addFieldRow = () => {
    setFieldRows((current) => [...current, createFieldRow(current.length + 1)]);
  };

  const addDocumentRow = () => {
    setDocumentRows((current) => [...current, createDocumentRow(current.length + 1)]);
  };

  const removeFieldRow = (id: string) => {
    setFieldRows((current) => current.filter((row) => row.id !== id));
  };

  const removeDocumentRow = (id: string) => {
    setDocumentRows((current) => current.filter((row) => row.id !== id || row.existingId));
  };

  const handleSubmit = (event: FormEvent<HTMLFormElement>) => {
    const errors: string[] = [];
    const formData = new FormData(event.currentTarget);
    const serviceCode = String(formData.get('code') ?? '').trim();
    const serviceName = String(formData.get('name') ?? '').trim();

    if (!serviceCode) {
      errors.push('Service code is required.');
    }

    if (!serviceName) {
      errors.push('Service name is required.');
    }

    if (!manualFieldsJsonOverride) {
      const seenFieldKeys = new Set<string>();

      fieldRows.forEach((row, index) => {
        const rowNumber = index + 1;
        const normalizedKey = normalizeFieldKey(row.key);
        const parsedOptions = parseCommaSeparatedList(row.optionsText);

        if (!row.label.trim() || !normalizedKey || !row.fieldType) {
          errors.push(`Field row ${rowNumber} requires label, key, and field type.`);
        }

        if (normalizedKey) {
          if (seenFieldKeys.has(normalizedKey)) {
            errors.push(`Duplicate field key found: ${normalizedKey}.`);
          }
          seenFieldKeys.add(normalizedKey);
        }

        if (row.fieldType === 'SELECT' && parsedOptions.length === 0 && row.existingOptions === undefined) {
          errors.push(`Select field "${row.label.trim() || `row ${rowNumber}`}" requires comma-separated options.`);
        }

        if (row.fieldType === 'FILE') {
          errors.push(`Field "${row.label.trim() || `row ${rowNumber}`}" uses FILE type. Use Document Rules for uploads in this phase.`);
        }
      });
    } else {
      try {
        const parsed = JSON.parse(fieldsJson);
        if (!Array.isArray(parsed)) {
          errors.push('Advanced Dynamic Fields JSON must be an array.');
        }
      } catch {
        errors.push('Advanced Dynamic Fields JSON is not valid JSON.');
      }
    }

    if (!manualDocumentsJsonOverride) {
      const seenDocumentKeys = new Set<string>();

      documentRows.forEach((row, index) => {
        const rowNumber = index + 1;
        const normalizedKey = normalizeFieldKey(row.key);

        if (!row.name.trim() || !normalizedKey) {
          errors.push(`Document row ${rowNumber} requires document name and key.`);
        }

        if (normalizedKey) {
          if (seenDocumentKeys.has(normalizedKey)) {
            errors.push(`Duplicate document key found: ${normalizedKey}.`);
          }
          seenDocumentKeys.add(normalizedKey);
        }
      });
    } else {
      try {
        const parsed = JSON.parse(documentsJson);
        if (!Array.isArray(parsed)) {
          errors.push('Advanced Document Rules JSON must be an array.');
        }
      } catch {
        errors.push('Advanced Document Rules JSON is not valid JSON.');
      }
    }

    if (errors.length > 0) {
      event.preventDefault();
      setAdvancedOpen(Boolean(manualFieldsJsonOverride || manualDocumentsJsonOverride));
      setValidationErrors(errors);
      return;
    }

    setValidationErrors([]);
  };

  return (
    <form action={action} onSubmit={handleSubmit} className="space-y-5">
      <input type="hidden" name="redirectTo" value={redirectTo} />
      {isEditMode && initialService ? <input type="hidden" name="serviceId" value={initialService.id} /> : null}

      {validationErrors.length > 0 ? (
        <div className="rounded-xl border border-rose-300 bg-rose-50 px-4 py-3 text-sm text-rose-700">
          <p className="font-semibold">Please fix the following before {isEditMode ? 'saving' : 'creating'} the service:</p>
          <ul className="mt-2 list-disc space-y-1 pl-5">
            {validationErrors.map((error) => (
              <li key={error}>{error}</li>
            ))}
          </ul>
        </div>
      ) : null}

      <section className="rounded-2xl border border-slate-200 bg-white p-4">
        <p className="text-xs font-semibold uppercase tracking-[0.16em] text-[#0b3b82]">Basic Service Info</p>
        <div className="mt-4 grid gap-3 md:grid-cols-2">
          <label className="text-xs font-semibold uppercase tracking-[0.08em] text-slate-700">
            Service code
            <input
              name="code"
              required
              readOnly={isEditMode}
              defaultValue={initialService?.code ?? ''}
              placeholder="INCOME_CERT"
              className="mt-1 w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm font-normal normal-case tracking-normal text-slate-950 outline-none placeholder:text-slate-400 read-only:bg-slate-100 read-only:text-slate-600 focus:border-[#0b3b82]"
            />
            {isEditMode ? <span className="mt-1 block text-[11px] normal-case tracking-normal text-slate-500">Service code is locked to preserve references.</span> : null}
          </label>

          <label className="text-xs font-semibold uppercase tracking-[0.08em] text-slate-700">
            Service name
            <input
              name="name"
              required
              defaultValue={initialService?.name ?? ''}
              placeholder="Income Certificate"
              className="mt-1 w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm font-normal normal-case tracking-normal text-slate-950 outline-none placeholder:text-slate-400 focus:border-[#0b3b82]"
            />
          </label>

          <label className="text-xs font-semibold uppercase tracking-[0.08em] text-slate-700 md:col-span-2">
            Description
            <textarea
              name="description"
              rows={3}
              defaultValue={initialService?.description ?? ''}
              placeholder="Purpose and processing notes"
              className="mt-1 w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm font-normal normal-case tracking-normal text-slate-950 outline-none placeholder:text-slate-400 focus:border-[#0b3b82]"
            />
          </label>

          <label className="text-xs font-semibold uppercase tracking-[0.08em] text-slate-700">
            Turnaround days
            <input
              name="turnaroundDays"
              type="number"
              min={0}
              defaultValue={initialService?.turnaroundDays ?? ''}
              placeholder="7"
              className="mt-1 w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm font-normal normal-case tracking-normal text-slate-950 outline-none placeholder:text-slate-400 focus:border-[#0b3b82]"
            />
          </label>

          <label className="text-xs font-semibold uppercase tracking-[0.08em] text-slate-700">
            Regular service fee
            <input
              name="regularServiceFee"
              type="number"
              min={0}
              step="0.01"
              required
              defaultValue={initialService?.regularServiceFee ?? '100.00'}
              placeholder="100.00"
              className="mt-1 w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm font-normal normal-case tracking-normal text-slate-950 outline-none placeholder:text-slate-400 focus:border-[#0b3b82]"
            />
          </label>

          <label className="text-xs font-semibold uppercase tracking-[0.08em] text-slate-700">
            Fast service fee
            <input
              name="fastServiceFee"
              type="number"
              min={0}
              step="0.01"
              required
              defaultValue={initialService?.fastServiceFee ?? '200.00'}
              placeholder="200.00"
              className="mt-1 w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm font-normal normal-case tracking-normal text-slate-950 outline-none placeholder:text-slate-400 focus:border-[#0b3b82]"
            />
          </label>

          {isEditMode ? (
            <label className="text-xs font-semibold uppercase tracking-[0.08em] text-slate-700">
              Active status
              <select
                name="isActive"
                defaultValue={initialService?.isActive ? 'true' : 'false'}
                className="mt-1 w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm font-normal normal-case tracking-normal text-slate-950 outline-none focus:border-[#0b3b82]"
              >
                <option value="true">Active</option>
                <option value="false">Inactive</option>
              </select>
            </label>
          ) : null}
        </div>
      </section>

      <section className="rounded-2xl border border-slate-200 bg-white p-4">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div>
            <p className="text-xs font-semibold uppercase tracking-[0.16em] text-[#0b3b82]">Visual Field Builder</p>
            <p className="mt-2 text-sm text-slate-700">Add or maintain metadata-driven form fields without editing JSON directly.</p>
          </div>
          <button type="button" onClick={addFieldRow} className="gov-primary-action rounded-lg px-3 py-2 text-sm font-semibold transition">
            Add Field
          </button>
        </div>

        <div className="mt-4 space-y-3">
          {fieldRows.length === 0 ? (
            <div className="rounded-xl border border-dashed border-slate-300 bg-slate-50 px-4 py-4 text-sm text-slate-600">
              No fields added yet. Use <span className="font-semibold text-slate-800">Add Field</span> to start building the service form.
            </div>
          ) : (
            fieldRows.map((row, index) => (
              <div key={row.id} className="rounded-xl border border-slate-200 bg-slate-50 p-4 shadow-sm">
                <div className="mb-3 flex items-center justify-between gap-3">
                  <div>
                    <p className="text-sm font-semibold text-slate-900">Field Row {index + 1}</p>
                    {row.existingId ? <p className="text-[11px] text-slate-500">Existing field. Removing it will mark it inactive, not delete historical values.</p> : null}
                  </div>
                  <button type="button" onClick={() => removeFieldRow(row.id)} className="rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-xs font-semibold text-slate-700 transition hover:bg-slate-50">
                    Remove Field
                  </button>
                </div>

                <div className="grid gap-3 md:grid-cols-2 xl:grid-cols-4">
                  <label className="text-xs font-semibold uppercase tracking-[0.08em] text-slate-600">
                    Label
                    <input
                      value={row.label}
                      onChange={(event) => {
                        const nextLabel = event.target.value;
                        setFieldRows((current) =>
                          current.map((entry) => {
                            if (entry.id !== row.id) {
                              return entry;
                            }

                            const previousAutoKey = normalizeFieldKey(entry.label);
                            const nextAutoKey = normalizeFieldKey(nextLabel);
                            const shouldSyncKey = !entry.key.trim() || normalizeFieldKey(entry.key) === previousAutoKey;

                            return {
                              ...entry,
                              label: nextLabel,
                              key: shouldSyncKey ? nextAutoKey : entry.key,
                            };
                          }),
                        );
                      }}
                      placeholder="Applicant Name"
                      className="mt-1 w-full rounded-lg border border-slate-300 bg-white/90 px-3 py-2 text-sm font-normal normal-case tracking-normal text-slate-900 outline-none placeholder:text-slate-400 focus:border-[#0b3b82]"
                    />
                  </label>

                  <label className="text-xs font-semibold uppercase tracking-[0.08em] text-slate-600">
                    Key
                    <input
                      value={row.key}
                      onChange={(event) => {
                        const nextKey = normalizeFieldKey(event.target.value);
                        setFieldRows((current) => current.map((entry) => (entry.id === row.id ? { ...entry, key: nextKey } : entry)));
                      }}
                      placeholder="applicant_name"
                      className="mt-1 w-full rounded-lg border border-slate-300 bg-white/90 px-3 py-2 text-sm font-normal normal-case tracking-normal text-slate-900 outline-none placeholder:text-slate-400 focus:border-[#0b3b82]"
                    />
                  </label>

                  <label className="text-xs font-semibold uppercase tracking-[0.08em] text-slate-600">
                    Field type
                    <select
                      value={row.fieldType}
                      onChange={(event) => {
                        const nextType = event.target.value as BuilderFieldType;
                        setFieldRows((current) =>
                          current.map((entry) =>
                            entry.id === row.id
                              ? {
                                  ...entry,
                                  fieldType: nextType,
                                  optionsText: nextType === 'SELECT' || nextType === 'RADIO' || nextType === 'CHECKBOX' ? entry.optionsText : '',
                                }
                              : entry,
                          ),
                        );
                      }}
                      className="mt-1 w-full rounded-lg border border-slate-300 bg-white/90 px-3 py-2 text-sm font-normal normal-case tracking-normal text-slate-900 outline-none focus:border-[#0b3b82]"
                    >
                      {FIELD_TYPE_OPTIONS.map((option) => (
                        <option key={option} value={option}>
                          {option}
                        </option>
                      ))}
                    </select>
                  </label>

                  <label className="text-xs font-semibold uppercase tracking-[0.08em] text-slate-600">
                    Required
                    <select
                      value={row.isRequired ? 'true' : 'false'}
                      onChange={(event) => {
                        setFieldRows((current) =>
                          current.map((entry) => (entry.id === row.id ? { ...entry, isRequired: event.target.value === 'true' } : entry)),
                        );
                      }}
                      className="mt-1 w-full rounded-lg border border-slate-300 bg-white/90 px-3 py-2 text-sm font-normal normal-case tracking-normal text-slate-900 outline-none focus:border-[#0b3b82]"
                    >
                      <option value="true">Required</option>
                      <option value="false">Optional</option>
                    </select>
                  </label>

                  <label className="text-xs font-semibold uppercase tracking-[0.08em] text-slate-600">
                    Section
                    <input
                      value={row.section}
                      onChange={(event) => {
                        setFieldRows((current) => current.map((entry) => (entry.id === row.id ? { ...entry, section: event.target.value } : entry)));
                      }}
                      placeholder="Applicant Details"
                      className="mt-1 w-full rounded-lg border border-slate-300 bg-white/90 px-3 py-2 text-sm font-normal normal-case tracking-normal text-slate-900 outline-none placeholder:text-slate-400 focus:border-[#0b3b82]"
                    />
                  </label>

                  <label className="text-xs font-semibold uppercase tracking-[0.08em] text-slate-600 xl:col-span-2">
                    Placeholder
                    <input
                      value={row.placeholder}
                      onChange={(event) => {
                        setFieldRows((current) => current.map((entry) => (entry.id === row.id ? { ...entry, placeholder: event.target.value } : entry)));
                      }}
                      placeholder="Enter applicant name"
                      className="mt-1 w-full rounded-lg border border-slate-300 bg-white/90 px-3 py-2 text-sm font-normal normal-case tracking-normal text-slate-900 outline-none placeholder:text-slate-400 focus:border-[#0b3b82]"
                    />
                  </label>

                  <label className="text-xs font-semibold uppercase tracking-[0.08em] text-slate-600">
                    Sort order
                    <input
                      type="number"
                      min={0}
                      value={row.sortOrder}
                      onChange={(event) => {
                        const nextOrder = Number(event.target.value);
                        setFieldRows((current) =>
                          current.map((entry) => (entry.id === row.id ? { ...entry, sortOrder: Number.isNaN(nextOrder) ? 0 : nextOrder } : entry)),
                        );
                      }}
                      className="mt-1 w-full rounded-lg border border-slate-300 bg-white/90 px-3 py-2 text-sm font-normal normal-case tracking-normal text-slate-900 outline-none focus:border-[#0b3b82]"
                    />
                  </label>

                  <label className="text-xs font-semibold uppercase tracking-[0.08em] text-slate-600 md:col-span-2 xl:col-span-4">
                    Options for Select fields
                    <input
                      value={row.optionsText}
                      onChange={(event) => {
                        setFieldRows((current) => current.map((entry) => (entry.id === row.id ? { ...entry, optionsText: event.target.value } : entry)));
                      }}
                      placeholder="Male,Female,Other"
                      disabled={row.fieldType !== 'SELECT' && row.fieldType !== 'RADIO' && row.fieldType !== 'CHECKBOX'}
                      className="mt-1 w-full rounded-lg border border-slate-300 bg-white/90 px-3 py-2 text-sm font-normal normal-case tracking-normal text-slate-900 outline-none placeholder:text-slate-400 disabled:cursor-not-allowed disabled:bg-slate-100 disabled:text-slate-400 focus:border-[#0b3b82]"
                    />
                    <span className="mt-1 block text-[11px] normal-case tracking-normal text-slate-500">
                      {row.existingOptions && !Array.isArray(row.existingOptions)
                        ? 'This field has advanced/dependent options. Leaving this empty preserves the existing advanced configuration.'
                        : row.fieldType === 'FILE'
                          ? 'Use Document Rules for file uploads in this phase. FILE field type is kept for metadata compatibility only.'
                          : 'Provide comma-separated options only when field type is SELECT, RADIO, or CHECKBOX.'}
                    </span>
                  </label>
                </div>
              </div>
            ))
          )}
        </div>
      </section>

      <section className="rounded-2xl border border-slate-200 bg-white p-4">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div>
            <p className="text-xs font-semibold uppercase tracking-[0.16em] text-[#0b3b82]">Visual Document Builder</p>
            <p className="mt-2 text-sm text-slate-700">Add or maintain required document rules that applicants must upload with the service.</p>
            {isEditMode ? <p className="mt-1 text-xs text-amber-700">Existing document rules are not deleted in this phase because the schema has no inactive flag for documents.</p> : null}
          </div>
          <button type="button" onClick={addDocumentRow} className="gov-primary-action rounded-lg px-3 py-2 text-sm font-semibold transition">
            Add Document
          </button>
        </div>

        <div className="mt-4 space-y-3">
          {documentRows.length === 0 ? (
            <div className="rounded-xl border border-dashed border-slate-300 bg-slate-50 px-4 py-4 text-sm text-slate-600">
              No document rules added yet. Use <span className="font-semibold text-slate-800">Add Document</span> to capture required uploads.
            </div>
          ) : (
            documentRows.map((row, index) => (
              <div key={row.id} className="rounded-xl border border-slate-200 bg-slate-50 p-4 shadow-sm">
                <div className="mb-3 flex items-center justify-between gap-3">
                  <div>
                    <p className="text-sm font-semibold text-slate-900">Document Row {index + 1}</p>
                    {row.existingId ? <p className="text-[11px] text-slate-500">Existing document rule. It can be edited, but not removed in this phase.</p> : null}
                  </div>
                  <button
                    type="button"
                    onClick={() => removeDocumentRow(row.id)}
                    disabled={Boolean(row.existingId)}
                    className="rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-xs font-semibold text-slate-700 transition hover:bg-slate-50 disabled:cursor-not-allowed disabled:bg-slate-100 disabled:text-slate-400"
                  >
                    Remove Document
                  </button>
                </div>

                <div className="grid gap-3 md:grid-cols-2 xl:grid-cols-4">
                  <label className="text-xs font-semibold uppercase tracking-[0.08em] text-slate-600">
                    Document name
                    <input
                      value={row.name}
                      onChange={(event) => {
                        const nextName = event.target.value;
                        setDocumentRows((current) =>
                          current.map((entry) => {
                            if (entry.id !== row.id) {
                              return entry;
                            }

                            const previousAutoKey = normalizeFieldKey(entry.name);
                            const nextAutoKey = normalizeFieldKey(nextName);
                            const shouldSyncKey = !entry.key.trim() || normalizeFieldKey(entry.key) === previousAutoKey;

                            return {
                              ...entry,
                              name: nextName,
                              key: shouldSyncKey ? nextAutoKey : entry.key,
                            };
                          }),
                        );
                      }}
                      placeholder="Aadhaar Card"
                      className="mt-1 w-full rounded-lg border border-slate-300 bg-white/90 px-3 py-2 text-sm font-normal normal-case tracking-normal text-slate-900 outline-none placeholder:text-slate-400 focus:border-[#0b3b82]"
                    />
                  </label>

                  <label className="text-xs font-semibold uppercase tracking-[0.08em] text-slate-600">
                    Key
                    <input
                      value={row.key}
                      onChange={(event) => {
                        const nextKey = normalizeFieldKey(event.target.value);
                        setDocumentRows((current) => current.map((entry) => (entry.id === row.id ? { ...entry, key: nextKey } : entry)));
                      }}
                      placeholder="aadhaar_card"
                      className="mt-1 w-full rounded-lg border border-slate-300 bg-white/90 px-3 py-2 text-sm font-normal normal-case tracking-normal text-slate-900 outline-none placeholder:text-slate-400 focus:border-[#0b3b82]"
                    />
                  </label>

                  <label className="text-xs font-semibold uppercase tracking-[0.08em] text-slate-600">
                    Required
                    <select
                      value={row.isRequired ? 'true' : 'false'}
                      onChange={(event) => {
                        setDocumentRows((current) =>
                          current.map((entry) => (entry.id === row.id ? { ...entry, isRequired: event.target.value === 'true' } : entry)),
                        );
                      }}
                      className="mt-1 w-full rounded-lg border border-slate-300 bg-white/90 px-3 py-2 text-sm font-normal normal-case tracking-normal text-slate-900 outline-none focus:border-[#0b3b82]"
                    >
                      <option value="true">Required</option>
                      <option value="false">Optional</option>
                    </select>
                  </label>

                  <label className="text-xs font-semibold uppercase tracking-[0.08em] text-slate-600">
                    Multiple files
                    <select
                      value={row.allowMultiple ? 'true' : 'false'}
                      onChange={(event) => {
                        setDocumentRows((current) =>
                          current.map((entry) => (entry.id === row.id ? { ...entry, allowMultiple: event.target.value === 'true' } : entry)),
                        );
                      }}
                      className="mt-1 w-full rounded-lg border border-slate-300 bg-white/90 px-3 py-2 text-sm font-normal normal-case tracking-normal text-slate-900 outline-none focus:border-[#0b3b82]"
                    >
                      <option value="false">Single file</option>
                      <option value="true">Multiple files</option>
                    </select>
                  </label>

                  <label className="text-xs font-semibold uppercase tracking-[0.08em] text-slate-600 md:col-span-2 xl:col-span-3">
                    Accepted types
                    <input
                      value={row.acceptedTypesText}
                      onChange={(event) => {
                        setDocumentRows((current) =>
                          current.map((entry) => (entry.id === row.id ? { ...entry, acceptedTypesText: event.target.value } : entry)),
                        );
                      }}
                      placeholder={DEFAULT_ACCEPTED_TYPES}
                      className="mt-1 w-full rounded-lg border border-slate-300 bg-white/90 px-3 py-2 text-sm font-normal normal-case tracking-normal text-slate-900 outline-none placeholder:text-slate-400 focus:border-[#0b3b82]"
                    />
                    <span className="mt-1 block text-[11px] normal-case tracking-normal text-slate-500">Example: application/pdf,image/jpeg,image/png</span>
                  </label>

                  <label className="text-xs font-semibold uppercase tracking-[0.08em] text-slate-600">
                    Sort order
                    <input
                      type="number"
                      min={0}
                      value={row.sortOrder}
                      onChange={(event) => {
                        const nextOrder = Number(event.target.value);
                        setDocumentRows((current) =>
                          current.map((entry) => (entry.id === row.id ? { ...entry, sortOrder: Number.isNaN(nextOrder) ? 0 : nextOrder } : entry)),
                        );
                      }}
                      className="mt-1 w-full rounded-lg border border-slate-300 bg-white/90 px-3 py-2 text-sm font-normal normal-case tracking-normal text-slate-900 outline-none focus:border-[#0b3b82]"
                    />
                  </label>
                </div>
              </div>
            ))
          )}
        </div>
      </section>

      <details
        open={advancedOpen}
        onToggle={(event) => {
          setAdvancedOpen(event.currentTarget.open);
        }}
        className="rounded-2xl border border-slate-200 bg-white p-4"
      >
        <summary className="cursor-pointer list-none text-sm font-semibold text-slate-900">
          <span className="inline-flex items-center gap-2">
            Advanced JSON Configuration
            <span className="rounded-full border border-slate-300 px-2 py-0.5 text-[11px] font-medium text-slate-600">Optional</span>
          </span>
        </summary>

        <div className="mt-4 space-y-4">
          <p className="text-sm text-slate-700">
            Visual form builder is the default experience. Use JSON only for advanced developer/admin setup or metadata fine-tuning.
          </p>

          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              onClick={() => {
                setManualFieldsJsonOverride(false);
                setFieldsJson(JSON.stringify(buildFieldsJson(fieldRows), null, 2));
              }}
              className="rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs font-semibold text-slate-700 transition hover:bg-slate-50"
            >
              Reset Fields JSON from Builder
            </button>
            <button
              type="button"
              onClick={() => {
                setManualDocumentsJsonOverride(false);
                setDocumentsJson(JSON.stringify(buildDocumentsJson(documentRows), null, 2));
              }}
              className="rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs font-semibold text-slate-700 transition hover:bg-slate-50"
            >
              Reset Documents JSON from Builder
            </button>
          </div>

          <label className="block text-xs font-semibold uppercase tracking-[0.08em] text-slate-700">
            Dynamic Fields JSON
            <textarea
              name="fieldsJson"
              rows={10}
              value={fieldsJson}
              onChange={(event) => {
                setManualFieldsJsonOverride(true);
                setFieldsJson(event.target.value);
              }}
              className="mt-1 w-full rounded-lg border border-slate-300 bg-slate-950 px-3 py-2 text-xs font-normal normal-case tracking-normal text-white outline-none focus:border-[#0b3b82]"
            />
          </label>

          <label className="block text-xs font-semibold uppercase tracking-[0.08em] text-slate-700">
            Document Rules JSON
            <textarea
              name="documentsJson"
              rows={8}
              value={documentsJson}
              onChange={(event) => {
                setManualDocumentsJsonOverride(true);
                setDocumentsJson(event.target.value);
              }}
              className="mt-1 w-full rounded-lg border border-slate-300 bg-slate-950 px-3 py-2 text-xs font-normal normal-case tracking-normal text-white outline-none focus:border-[#0b3b82]"
            />
          </label>
        </div>
      </details>

      <SubmitButton
        idleLabel={isEditMode ? 'Save Service Changes' : 'Create Active Service'}
        pendingLabel={isEditMode ? 'Saving Service...' : 'Creating Service...'}
        className="gov-primary-action rounded-xl px-4 py-2.5 text-sm font-semibold transition"
      />
    </form>
  );
}
