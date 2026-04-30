import type { FieldType } from '@prisma/client';

export type DynamicFieldValidation = {
  section?: string;
  readOnly?: boolean;
  autoCalculatedFrom?: string;
  exactDigits?: number;
  email?: boolean;
  dependency?: {
    fieldKey?: string;
  };
  table?: {
    group?: string;
    row?: string;
    column?: string;
    kind?: 'input' | 'computed';
  };
  compute?: {
    type?: 'sum';
    sourceKeys?: string[];
  } | {
    type?: 'map';
    sourceKey?: string;
    values?: Record<string, string>;
    defaultValue?: string;
  };
  helperNote?: string;
};

export type DynamicServiceFieldShape = {
  id: string;
  key: string;
  label: string;
  fieldType: FieldType;
  sortOrder: number;
  helpText?: string | null;
  validation?: unknown;
  options?: unknown;
};

const INTERNAL_NOTE_PATTERN = /(scaffold|placeholder|implementation note|internal hook|future logic)/i;

export function sanitizeUserFacingCopy(value: string | null | undefined) {
  const text = value?.trim() ?? '';
  if (!text) {
    return '';
  }

  if (INTERNAL_NOTE_PATTERN.test(text)) {
    return '';
  }

  return text;
}

export function parseFieldValidation(value: unknown): DynamicFieldValidation {
  if (!value || typeof value !== 'object' || Array.isArray(value)) {
    return {};
  }

  return value as DynamicFieldValidation;
}

export function getUserFacingHelperText(helpText: string | null | undefined, helperNote?: string) {
  const preferred = sanitizeUserFacingCopy(helpText) || sanitizeUserFacingCopy(helperNote);
  return preferred;
}

export function toNumericValue(value: string) {
  if (!value.trim()) {
    return 0;
  }

  const parsed = Number(value);
  if (Number.isNaN(parsed)) {
    return 0;
  }

  return parsed;
}

export function calculateAgeFromDate(dateValue: string) {
  if (!dateValue) {
    return '';
  }

  const date = new Date(dateValue);
  if (Number.isNaN(date.getTime())) {
    return '';
  }

  const today = new Date();
  let age = today.getFullYear() - date.getFullYear();
  const monthDiff = today.getMonth() - date.getMonth();
  const dayDiff = today.getDate() - date.getDate();

  if (monthDiff < 0 || (monthDiff === 0 && dayDiff < 0)) {
    age -= 1;
  }

  if (age < 0) {
    return '';
  }

  return String(age);
}

export function calculateMappedValue(sourceValue: string, values: Record<string, string> | undefined, defaultValue = '') {
  const normalizedSource = sourceValue.trim();

  if (!normalizedSource) {
    return '';
  }

  return values?.[normalizedSource] ?? defaultValue;
}

export function parseSelectOptions(options: unknown, parentValue?: string) {
  if (Array.isArray(options)) {
    return options.map((entry) => String(entry));
  }

  if (!options || typeof options !== 'object') {
    return [] as string[];
  }

  const record = options as {
    items?: unknown;
    byParent?: Record<string, unknown>;
  };

  if (record.byParent && parentValue) {
    const match = record.byParent[parentValue];
    if (Array.isArray(match)) {
      return match.map((entry) => String(entry));
    }
  }

  if (Array.isArray(record.items)) {
    return record.items.map((entry) => String(entry));
  }

  return [] as string[];
}

export function getFieldSection(validation: DynamicFieldValidation) {
  return validation.section?.trim() || 'Service Details';
}

export function groupFieldsBySection<T extends DynamicServiceFieldShape>(fields: T[]) {
  const orderedFields = [...fields].sort((a, b) => a.sortOrder - b.sortOrder);
  const map = new Map<string, T[]>();

  orderedFields.forEach((field) => {
    const section = getFieldSection(parseFieldValidation(field.validation));
    const existing = map.get(section) ?? [];
    existing.push(field);
    map.set(section, existing);
  });

  return Array.from(map.entries());
}

export function formatSubmittedFieldValue(entry: {
  valueText: string | null;
  valueNumber: number | null;
  valueBoolean: boolean | null;
}) {
  if (entry.valueText !== null) {
    return entry.valueText;
  }

  if (entry.valueNumber !== null) {
    return String(entry.valueNumber);
  }

  if (entry.valueBoolean !== null) {
    return entry.valueBoolean ? 'Yes' : 'No';
  }

  return '-';
}
