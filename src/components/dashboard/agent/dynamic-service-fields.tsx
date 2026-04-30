'use client';

import { useEffect, useMemo, useRef, useState } from 'react';
import type { FieldType } from '@prisma/client';
import {
  calculateAgeFromDate,
  calculateMappedValue,
  getUserFacingHelperText,
  groupFieldsBySection,
  parseFieldValidation,
  parseSelectOptions,
  sanitizeUserFacingCopy,
  toNumericValue,
} from '@/lib/dynamic-service';
import { getLocationFieldKind, type MasterLocationOption } from '@/lib/location-master';

type DynamicField = {
  id: string;
  label: string;
  key: string;
  fieldType: FieldType;
  placeholder: string | null;
  helpText: string | null;
  isRequired: boolean;
  sortOrder: number;
  options: unknown;
  validation: unknown;
  defaultValue: string | null;
};

type FieldValidation = {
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

type DynamicServiceFieldsProps = {
  fields: DynamicField[];
  initialValues: Record<string, string>;
};

type TableCell = {
  column: string;
  field: DynamicField;
  validation: FieldValidation;
};

type SelectOption = {
  value: string;
  label: string;
};

function toLocationOption(entry: MasterLocationOption): SelectOption {
  return {
    value: entry.nameEn,
    label: entry.nameMr ? `${entry.nameEn} / ${entry.nameMr}` : entry.nameEn,
  };
}

async function fetchLocationOptions(url: string, key: 'districts' | 'talukas' | 'villages') {
  const response = await fetch(url, {
    credentials: 'same-origin',
  });

  if (!response.ok) {
    return [] as SelectOption[];
  }

  const data = (await response.json()) as Record<string, MasterLocationOption[]>;
  return (data[key] ?? []).map(toLocationOption);
}

export function DynamicServiceFields({ fields, initialValues }: DynamicServiceFieldsProps) {
  const orderedFields = useMemo(() => [...fields].sort((a, b) => a.sortOrder - b.sortOrder), [fields]);
  const keyToIdMap = useMemo(() => {
    const map = new Map<string, string>();
    orderedFields.forEach((field) => {
      map.set(field.key, field.id);
    });
    return map;
  }, [orderedFields]);

  const initialState = useMemo(() => {
    const state: Record<string, string> = {};
    orderedFields.forEach((field) => {
      state[field.id] = initialValues[field.id] ?? field.defaultValue ?? '';
    });
    return state;
  }, [initialValues, orderedFields]);

  const [values, setValues] = useState<Record<string, string>>(initialState);
  const valuesRef = useRef(values);
  const [masterOptionsByField, setMasterOptionsByField] = useState<Record<string, SelectOption[]>>({});
  const [masterLoadingByField, setMasterLoadingByField] = useState<Record<string, boolean>>({});

  useEffect(() => {
    setValues(initialState);
  }, [initialState]);

  useEffect(() => {
    valuesRef.current = values;
  }, [values]);

  const dependencyChildrenMap = useMemo(() => {
    const map = new Map<string, string[]>();

    orderedFields.forEach((field) => {
      const validation = parseFieldValidation(field.validation);
      const parentKey = validation.dependency?.fieldKey;

      if (!parentKey) {
        return;
      }

      const parentId = keyToIdMap.get(parentKey);
      if (!parentId) {
        return;
      }

      const children = map.get(parentId) ?? [];
      children.push(field.id);
      map.set(parentId, children);
    });

    return map;
  }, [keyToIdMap, orderedFields]);

  const collectDependentFieldIds = useMemo(() => {
    return (fieldId: string) => {
      const collected = new Set<string>();
      const visit = (parentId: string) => {
        const childIds = dependencyChildrenMap.get(parentId) ?? [];
        childIds.forEach((childId) => {
          if (collected.has(childId)) {
            return;
          }

          collected.add(childId);
          visit(childId);
        });
      };

      visit(fieldId);
      return collected;
    };
  }, [dependencyChildrenMap]);

  const updateFieldValue = (fieldId: string, nextValue: string) => {
    const dependentIds = collectDependentFieldIds(fieldId);

    setValues((previous) => {
      const nextValues = {
        ...previous,
        [fieldId]: nextValue,
      };

      dependentIds.forEach((dependentId) => {
        nextValues[dependentId] = '';
      });

      return nextValues;
    });
  };

  const locationDependencySignature = useMemo(() => {
    return orderedFields
      .filter((field) => {
        const locationKind = getLocationFieldKind(field.key);
        return locationKind === 'taluka' || locationKind === 'village';
      })
      .map((field) => {
        const locationKind = getLocationFieldKind(field.key);
        const validation = parseFieldValidation(field.validation);
        const defaultParentKey = locationKind === 'taluka' ? 'district' : 'taluka';
        const parentFieldId = keyToIdMap.get(validation.dependency?.fieldKey ?? defaultParentKey);
        const districtFieldId = keyToIdMap.get('district') ?? keyToIdMap.get('district_id');
        return [
          field.id,
          parentFieldId ? values[parentFieldId] ?? '' : '',
          districtFieldId ? values[districtFieldId] ?? '' : '',
        ].join(':');
      })
      .join('|');
  }, [keyToIdMap, orderedFields, values]);

  useEffect(() => {
    const districtFields = orderedFields.filter((field) => getLocationFieldKind(field.key) === 'district');

    if (districtFields.length === 0) {
      return;
    }

    let cancelled = false;

    districtFields.forEach((field) => {
      setMasterLoadingByField((previous) => ({ ...previous, [field.id]: true }));
    });

    fetchLocationOptions('/api/master/districts', 'districts')
      .then((options) => {
        if (cancelled) {
          return;
        }

        setMasterOptionsByField((previous) => {
          const next = { ...previous };
          districtFields.forEach((field) => {
            next[field.id] = options;
          });
          return next;
        });
      })
      .finally(() => {
        if (cancelled) {
          return;
        }

        setMasterLoadingByField((previous) => {
          const next = { ...previous };
          districtFields.forEach((field) => {
            next[field.id] = false;
          });
          return next;
        });
      });

    return () => {
      cancelled = true;
    };
  }, [orderedFields]);

  useEffect(() => {
    let cancelled = false;

    orderedFields.forEach((field) => {
      const currentValues = valuesRef.current;
      const locationKind = getLocationFieldKind(field.key);
      if (locationKind !== 'taluka' && locationKind !== 'village') {
        return;
      }

      const validation = parseFieldValidation(field.validation);
      const defaultParentKey = locationKind === 'taluka' ? 'district' : 'taluka';
      const parentFieldId = keyToIdMap.get(validation.dependency?.fieldKey ?? defaultParentKey);
      const parentValue = parentFieldId ? currentValues[parentFieldId] ?? '' : '';

      if (!parentValue) {
        setMasterOptionsByField((previous) => ({ ...previous, [field.id]: [] }));
        return;
      }

      const districtFieldId = keyToIdMap.get('district') ?? keyToIdMap.get('district_id');
      const districtName = districtFieldId ? currentValues[districtFieldId] ?? '' : '';
      const params = new URLSearchParams();

      if (locationKind === 'taluka') {
        params.set('districtName', parentValue);
      } else {
        params.set('talukaName', parentValue);
        if (districtName) {
          params.set('districtName', districtName);
        }
      }

      setMasterLoadingByField((previous) => ({ ...previous, [field.id]: true }));

      fetchLocationOptions(`/api/master/${locationKind === 'taluka' ? 'talukas' : 'villages'}?${params.toString()}`, locationKind === 'taluka' ? 'talukas' : 'villages')
        .then((options) => {
          if (cancelled) {
            return;
          }

          setMasterOptionsByField((previous) => ({ ...previous, [field.id]: options }));
        })
        .finally(() => {
          if (cancelled) {
            return;
          }

          setMasterLoadingByField((previous) => ({ ...previous, [field.id]: false }));
        });
    });

    return () => {
      cancelled = true;
    };
  }, [keyToIdMap, locationDependencySignature, orderedFields]);

  useEffect(() => {
    let changed = false;
    const nextValues = { ...values };

    orderedFields.forEach((field) => {
      const validation = parseFieldValidation(field.validation);

      if (validation.autoCalculatedFrom) {
        const sourceFieldId = keyToIdMap.get(validation.autoCalculatedFrom);
        if (sourceFieldId) {
          const sourceValue = nextValues[sourceFieldId] ?? '';
          const computedAge = calculateAgeFromDate(sourceValue);
          if ((nextValues[field.id] ?? '') !== computedAge) {
            nextValues[field.id] = computedAge;
            changed = true;
          }
        }
      }

      if (validation.compute?.type === 'sum') {
        const sourceKeys = validation.compute.sourceKeys ?? [];
        const sumValue = sourceKeys
          .map((key) => keyToIdMap.get(key))
          .filter((id): id is string => Boolean(id))
          .reduce((sum, id) => sum + toNumericValue(nextValues[id] ?? ''), 0);

        const computed = String(sumValue);
        if ((nextValues[field.id] ?? '') !== computed) {
          nextValues[field.id] = computed;
          changed = true;
        }
      }

      if (validation.compute?.type === 'map') {
        const sourceFieldId = validation.compute.sourceKey ? keyToIdMap.get(validation.compute.sourceKey) : undefined;
        const sourceValue = sourceFieldId ? nextValues[sourceFieldId] ?? '' : '';
        const computed = calculateMappedValue(sourceValue, validation.compute.values, validation.compute.defaultValue);
        if ((nextValues[field.id] ?? '') !== computed) {
          nextValues[field.id] = computed;
          changed = true;
        }
      }

      const dependentFieldKey = validation.dependency?.fieldKey;
      if (dependentFieldKey) {
        const parentFieldId = keyToIdMap.get(dependentFieldKey);
        const parentValue = parentFieldId ? nextValues[parentFieldId] ?? '' : '';

        if (!parentValue && nextValues[field.id]) {
          nextValues[field.id] = '';
          changed = true;
        }

        if (parentValue) {
          const locationKind = getLocationFieldKind(field.key);
          const masterOptions = masterOptionsByField[field.id] ?? [];
          const availableOptions = locationKind && masterOptions.length > 0
            ? masterOptions.map((option) => option.value)
            : parseSelectOptions(field.options, parentValue);
          if (availableOptions.length > 0 && nextValues[field.id] && !availableOptions.includes(nextValues[field.id])) {
            nextValues[field.id] = '';
            changed = true;
          }
        }
      }
    });

    if (changed) {
      setValues(nextValues);
    }
  }, [keyToIdMap, masterOptionsByField, orderedFields, values]);

  const sections = useMemo(() => {
    return groupFieldsBySection(orderedFields);
  }, [orderedFields]);

  return (
    <section>
      <h4 className="text-sm font-semibold uppercase tracking-[0.12em] text-slate-300">Service fields</h4>
      <div className="mt-3 space-y-5">
        {orderedFields.length === 0 ? <p className="text-sm text-slate-400">No dynamic fields configured for this service yet.</p> : null}
        {sections.map(([sectionTitle, sectionFields]) => {
          const normalFields = sectionFields.filter((field) => !parseFieldValidation(field.validation).table?.group);
          const tableFields = sectionFields.filter((field) => Boolean(parseFieldValidation(field.validation).table?.group));

          const tableGroups = new Map<
            string,
            {
              columns: string[];
              rows: string[];
              cells: Map<string, Map<string, TableCell>>;
            }
          >();

          tableFields.forEach((field) => {
            const validation = parseFieldValidation(field.validation);
            const group = validation.table?.group ?? 'default_group';
            const row = validation.table?.row ?? field.label;
            const column = validation.table?.column ?? field.label;

            const current =
              tableGroups.get(group) ??
              ({
                columns: [],
                rows: [],
                cells: new Map<string, Map<string, TableCell>>(),
              } as {
                columns: string[];
                rows: string[];
                cells: Map<string, Map<string, TableCell>>;
              });

            if (!current.columns.includes(column)) {
              current.columns.push(column);
            }

            if (!current.rows.includes(row)) {
              current.rows.push(row);
            }

            const rowMap = current.cells.get(row) ?? new Map<string, TableCell>();
            rowMap.set(column, { column, field, validation });
            current.cells.set(row, rowMap);
            tableGroups.set(group, current);
          });

          return (
            <section key={sectionTitle} className="rounded-2xl border border-white/10 bg-white/5 p-4">
              <h5 className="text-sm font-semibold text-slate-100">{sectionTitle}</h5>

              {normalFields.length > 0 ? (
                <div className="mt-3 grid gap-3 md:grid-cols-2">
                  {normalFields.map((field) => {
                    const validation = parseFieldValidation(field.validation);
                    const dependentFieldKey = validation.dependency?.fieldKey;
                    const dependentFieldId = dependentFieldKey ? keyToIdMap.get(dependentFieldKey) : undefined;
                    const dependentParentValue = dependentFieldId ? values[dependentFieldId] ?? '' : '';
                    const isDependencyLocked = Boolean(dependentFieldId && !dependentParentValue);
                    const isReadOnly = Boolean(validation.readOnly);
                    const helperMessage =
                      isDependencyLocked && dependentFieldKey
                        ? `Select ${dependentFieldKey.replace(/_/g, ' ')} first.`
                        : getUserFacingHelperText(field.helpText, validation.helperNote);

                    if (field.fieldType === 'TEXTAREA') {
                      return (
                        <label key={field.id} className="text-xs text-slate-300 md:col-span-2">
                          <span className="mb-1 block uppercase tracking-[0.08em]">{field.label}</span>
                          <textarea
                            name={`field_${field.id}`}
                            required={field.isRequired}
                            value={values[field.id] ?? ''}
                            placeholder={sanitizeUserFacingCopy(field.placeholder) || undefined}
                            readOnly={isReadOnly}
                            className="w-full rounded-lg border border-white/15 bg-slate-950/70 px-3 py-2 text-sm text-white outline-none focus:border-sky-300"
                            rows={4}
                            onChange={(event) => {
                              const nextValue = event.target.value;
                              setValues((previous) => ({
                                ...previous,
                                [field.id]: nextValue,
                              }));
                            }}
                          />
                          {helperMessage ? <p className="mt-1 text-[11px] text-slate-400">{helperMessage}</p> : null}
                        </label>
                      );
                    }

                    if (field.fieldType === 'SELECT') {
                      const locationKind = getLocationFieldKind(field.key);
                      const masterOptions = masterOptionsByField[field.id] ?? [];
                      const fallbackOptions = parseSelectOptions(field.options, dependentParentValue).map((option) => ({
                        value: option,
                        label: option,
                      }));
                      const options = locationKind && masterOptions.length > 0 ? masterOptions : fallbackOptions;
                      const isMasterLoading = Boolean(masterLoadingByField[field.id]);
                      const isMasterLocked = Boolean(locationKind && isMasterLoading);

                      return (
                        <label key={field.id} className="text-xs text-slate-300">
                          <span className="mb-1 block uppercase tracking-[0.08em]">{field.label}</span>
                          <select
                            name={`field_${field.id}`}
                            value={values[field.id] ?? ''}
                            className="w-full rounded-lg border border-white/15 bg-slate-950/70 px-3 py-2 text-sm text-white outline-none focus:border-sky-300"
                            required={field.isRequired}
                            disabled={isDependencyLocked || isMasterLocked}
                            onChange={(event) => {
                              const nextValue = event.target.value;
                              updateFieldValue(field.id, nextValue);
                            }}
                          >
                            <option value="">{isMasterLoading ? 'Loading options...' : 'Select option'}</option>
                            {options.map((option) => (
                              <option key={option.value} value={option.value}>
                                {option.label}
                              </option>
                            ))}
                          </select>
                          {helperMessage ? <p className="mt-1 text-[11px] text-slate-400">{helperMessage}</p> : null}
                        </label>
                      );
                    }

                    if (field.fieldType === 'RADIO') {
                      const options = parseSelectOptions(field.options);
                      return (
                        <fieldset key={field.id} className="rounded-lg border border-white/15 bg-slate-950/40 px-3 py-2">
                          <legend className="px-1 text-xs uppercase tracking-[0.08em] text-slate-300">{field.label}</legend>
                          <div className="mt-2 flex flex-wrap gap-4">
                            {options.map((option) => (
                              <label key={option} className="inline-flex items-center gap-2 text-xs text-slate-200">
                                <input
                                  type="radio"
                                  name={`field_${field.id}`}
                                  value={option}
                                  checked={values[field.id] === option}
                                  required={field.isRequired}
                                  className="h-4 w-4 border-white/20 bg-slate-900"
                                  onChange={(event) => {
                                    const nextValue = event.target.value;
                                    updateFieldValue(field.id, nextValue);
                                  }}
                                />
                                <span>{option}</span>
                              </label>
                            ))}
                          </div>
                          {helperMessage ? <p className="mt-1 text-[11px] text-slate-400">{helperMessage}</p> : null}
                        </fieldset>
                      );
                    }

                    if (field.fieldType === 'CHECKBOX') {
                      return (
                        <label key={field.id} className="inline-flex items-center gap-2 rounded-lg border border-white/15 bg-slate-950/40 px-3 py-2 text-xs text-slate-200">
                          <input
                            type="checkbox"
                            name={`field_${field.id}`}
                            checked={values[field.id] === 'true'}
                            className="h-4 w-4 rounded border-white/20 bg-slate-900"
                            onChange={(event) => {
                              const nextValue = event.target.checked ? 'true' : 'false';
                              updateFieldValue(field.id, nextValue);
                            }}
                          />
                          <span>{field.label}</span>
                        </label>
                      );
                    }

                    const exactDigits = typeof validation.exactDigits === 'number' ? validation.exactDigits : undefined;
                    const usesExactDigitValidation = Boolean(exactDigits);
                    const inputType =
                      usesExactDigitValidation
                        ? 'text'
                        : field.fieldType === 'NUMBER'
                          ? 'number'
                          : field.fieldType === 'DATE'
                            ? 'date'
                            : validation.email || field.fieldType === 'EMAIL'
                              ? 'email'
                              : field.fieldType === 'PHONE'
                                ? 'tel'
                                : 'text';

                    return (
                      <label key={field.id} className="text-xs text-slate-300">
                        <span className="mb-1 block uppercase tracking-[0.08em]">{field.label}</span>
                        <input
                          name={`field_${field.id}`}
                          type={inputType}
                          required={field.isRequired}
                          value={values[field.id] ?? ''}
                          placeholder={sanitizeUserFacingCopy(field.placeholder) || undefined}
                          readOnly={isReadOnly}
                          minLength={exactDigits}
                          maxLength={exactDigits}
                          inputMode={usesExactDigitValidation || field.fieldType === 'NUMBER' ? 'numeric' : undefined}
                          pattern={usesExactDigitValidation ? `\\d{${exactDigits}}` : undefined}
                          className="w-full rounded-lg border border-white/15 bg-slate-950/70 px-3 py-2 text-sm text-white outline-none focus:border-sky-300"
                          onChange={(event) => {
                            const rawValue = event.target.value;

                            let nextValue = rawValue;
                            if (usesExactDigitValidation) {
                              nextValue = rawValue.replace(/\D/g, '').slice(0, exactDigits);
                            } else if (field.fieldType === 'NUMBER' && rawValue && !/^-?\d*(\.\d*)?$/.test(rawValue)) {
                              return;
                            }

                            updateFieldValue(field.id, nextValue);
                          }}
                        />
                        {helperMessage ? <p className="mt-1 text-[11px] text-slate-400">{helperMessage}</p> : null}
                      </label>
                    );
                  })}
                </div>
              ) : null}

              {Array.from(tableGroups.entries()).map(([groupKey, table]) => (
                <div key={groupKey} className="mt-4 overflow-x-auto rounded-xl border border-white/10">
                  <table className="min-w-full divide-y divide-white/10 text-sm text-slate-200">
                    <thead className="bg-white/5 text-xs uppercase tracking-[0.08em] text-slate-300">
                      <tr>
                        <th className="px-3 py-2 text-left">Income Source</th>
                        {table.columns.map((column) => (
                          <th key={column} className="px-3 py-2 text-left">
                            {column}
                          </th>
                        ))}
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-white/5">
                      {table.rows.map((row) => {
                        const rowCells = table.cells.get(row) ?? new Map<string, TableCell>();

                        return (
                          <tr key={row}>
                            <td className="px-3 py-2 font-medium text-slate-100">{row}</td>
                            {table.columns.map((column) => {
                              const cell = rowCells.get(column);

                              if (!cell) {
                                return <td key={`${row}_${column}`} className="px-3 py-2" />;
                              }

                              const isReadOnly = Boolean(cell.validation.readOnly) || cell.validation.table?.kind === 'computed';
                              const exactDigits = typeof cell.validation.exactDigits === 'number' ? cell.validation.exactDigits : undefined;

                              return (
                                <td key={`${row}_${column}`} className="px-3 py-2">
                                  <input
                                    name={`field_${cell.field.id}`}
                                    type={exactDigits ? 'text' : 'number'}
                                    required={cell.field.isRequired}
                                    value={values[cell.field.id] ?? ''}
                                    readOnly={isReadOnly}
                                    minLength={exactDigits}
                                    maxLength={exactDigits}
                                    inputMode="numeric"
                                    pattern={exactDigits ? `\\d{${exactDigits}}` : undefined}
                                    className="w-full rounded-lg border border-white/15 bg-slate-950/70 px-2.5 py-2 text-sm text-white outline-none focus:border-sky-300"
                                    onChange={(event) => {
                                      const rawValue = event.target.value;
                                      const nextValue = exactDigits
                                        ? rawValue.replace(/\D/g, '').slice(0, exactDigits)
                                        : rawValue;

                                      if (!exactDigits && nextValue && !/^-?\d*(\.\d*)?$/.test(nextValue)) {
                                        return;
                                      }

                                      setValues((previous) => ({
                                        ...previous,
                                        [cell.field.id]: nextValue,
                                      }));
                                    }}
                                  />
                                </td>
                              );
                            })}
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
              ))}
            </section>
          );
        })}

      </div>
    </section>
  );
}
