import { DocumentCategory, FieldType, type Prisma } from '@prisma/client';

type FieldValidation = {
  section?: string;
  readOnly?: boolean;
  autoCalculatedFrom?: string;
  exactDigits?: number;
  dependency?: {
    fieldKey: string;
  };
  table?: {
    group: string;
    row: string;
    column: string;
    kind: 'input' | 'computed';
  };
  compute?: {
    type: 'sum';
    sourceKeys: string[];
  } | {
    type: 'map';
    sourceKey: string;
    values: Record<string, string>;
    defaultValue?: string;
  };
  helperNote?: string;
};

type ServiceFieldDefinition = {
  label: string;
  key: string;
  fieldType: FieldType;
  placeholder?: string;
  helpText?: string;
  isRequired: boolean;
  isActive: boolean;
  sortOrder: number;
  options?: Prisma.InputJsonValue;
  validation?: Prisma.InputJsonValue;
};

type ServiceDocumentDefinition = {
  name: string;
  key: string;
  category: DocumentCategory;
  isRequired: boolean;
  allowMultiple: boolean;
  acceptedTypes: string[];
  maxFiles?: number;
  sortOrder: number;
};

function sectionValidation(section: string, extra: Omit<FieldValidation, 'section'> = {}): Prisma.InputJsonValue {
  return {
    section,
    ...extra,
  } as Prisma.InputJsonValue;
}

function incomeTableValidation(row: string, column: string, kind: 'input' | 'computed', extra: Omit<FieldValidation, 'section' | 'table'> = {}) {
  return sectionValidation('Income Details', {
    table: {
      group: 'ncl_income_details',
      row,
      column,
      kind,
    },
    ...extra,
  });
}

export const NON_CREAMY_LAYER_SERVICE = {
  code: 'NCL_CERT',
  name: 'Non-Creamy Layer Certificate',
  description: 'Non-Creamy Layer Certificate service form for citizen and assisted-service processing.',
  turnaroundDays: 15,
  isActive: true,
};

export const NON_CREAMY_LAYER_FIELDS: ServiceFieldDefinition[] = [
  {
    label: 'Salutation',
    key: 'salutation',
    fieldType: 'SELECT',
    isRequired: true,
    isActive: true,
    sortOrder: 1,
    options: ['Mr.', 'Mrs.', 'Ms.', 'Shri.', 'Smt.'],
    validation: sectionValidation('Applicant Details'),
  },
  {
    label: 'Full Name (English)',
    key: 'full_name_english',
    fieldType: 'TEXT',
    placeholder: 'As per Aadhaar',
    isRequired: true,
    isActive: true,
    sortOrder: 2,
    validation: sectionValidation('Applicant Details'),
  },
  {
    label: 'Full Name (Marathi)',
    key: 'full_name_marathi',
    fieldType: 'TEXT',
    placeholder: 'Marathi transliterated name',
    isRequired: false,
    isActive: true,
    sortOrder: 3,
    validation: sectionValidation('Applicant Details'),
  },
  {
    label: "Father's Name (English)",
    key: 'father_name_english',
    fieldType: 'TEXT',
    placeholder: "Enter father's full name",
    isRequired: true,
    isActive: true,
    sortOrder: 4,
    validation: sectionValidation('Applicant Details'),
  },
  {
    label: "Father's Name (Marathi)",
    key: 'father_name_marathi',
    fieldType: 'TEXT',
    placeholder: "Marathi transliterated father's name",
    isRequired: false,
    isActive: true,
    sortOrder: 5,
    validation: sectionValidation('Applicant Details'),
  },
  {
    label: 'Date of Birth',
    key: 'date_of_birth',
    fieldType: 'DATE',
    isRequired: true,
    isActive: true,
    sortOrder: 6,
    validation: sectionValidation('Applicant Details'),
  },
  {
    label: 'Age',
    key: 'age',
    fieldType: 'NUMBER',
    isRequired: false,
    isActive: true,
    sortOrder: 7,
    validation: sectionValidation('Applicant Details', {
      readOnly: true,
      autoCalculatedFrom: 'date_of_birth',
    }),
  },
  {
    label: 'Gender',
    key: 'gender',
    fieldType: 'SELECT',
    isRequired: true,
    isActive: true,
    sortOrder: 8,
    options: ['Male', 'Female', 'Transgender'],
    validation: sectionValidation('Applicant Details'),
  },
  {
    label: 'Mobile No.',
    key: 'mobile_number',
    fieldType: 'NUMBER',
    isRequired: true,
    isActive: true,
    sortOrder: 9,
    validation: sectionValidation('Applicant Details', {
      exactDigits: 10,
    }),
  },
  {
    label: 'Email',
    key: 'email',
    fieldType: 'EMAIL',
    isRequired: false,
    isActive: true,
    sortOrder: 10,
    validation: sectionValidation('Applicant Details'),
  },
  {
    label: 'UID No.',
    key: 'uid_number',
    fieldType: 'NUMBER',
    placeholder: 'Aadhaar number',
    isRequired: true,
    isActive: true,
    sortOrder: 11,
    validation: sectionValidation('Applicant Details', {
      exactDigits: 12,
    }),
  },
  {
    label: 'Address / Building',
    key: 'address_building',
    fieldType: 'TEXT',
    placeholder: 'House / Flat / Building',
    isRequired: true,
    isActive: true,
    sortOrder: 12,
    validation: sectionValidation('Applicant Address & Occupation'),
  },
  {
    label: 'Street / Locality',
    key: 'street_locality',
    fieldType: 'TEXT',
    placeholder: 'Road / Area / Locality',
    isRequired: true,
    isActive: true,
    sortOrder: 13,
    validation: sectionValidation('Applicant Address & Occupation'),
  },
  {
    label: 'District',
    key: 'district',
    fieldType: 'SELECT',
    isRequired: true,
    isActive: true,
    sortOrder: 14,
    validation: sectionValidation('Applicant Address & Occupation', {
      helperNote: 'Districts are loaded from Maharashtra master data.',
    }),
  },
  {
    label: 'Taluka',
    key: 'taluka',
    fieldType: 'SELECT',
    isRequired: true,
    isActive: true,
    sortOrder: 15,
    validation: sectionValidation('Applicant Address & Occupation', {
      dependency: {
        fieldKey: 'district',
      },
      helperNote: 'Select district first to choose the correct taluka.',
    }),
  },
  {
    label: 'Village',
    key: 'village_town',
    fieldType: 'SELECT',
    isRequired: true,
    isActive: true,
    sortOrder: 16,
    validation: sectionValidation('Applicant Address & Occupation', {
      dependency: {
        fieldKey: 'taluka',
      },
      helperNote: 'Select taluka first to choose the correct village or town.',
    }),
  },
  {
    label: 'Pincode',
    key: 'pincode',
    fieldType: 'NUMBER',
    isRequired: true,
    isActive: true,
    sortOrder: 17,
    validation: sectionValidation('Applicant Address & Occupation', {
      exactDigits: 6,
    }),
  },
  {
    label: 'Current Occupation',
    key: 'current_occupation',
    fieldType: 'SELECT',
    isRequired: true,
    isActive: true,
    sortOrder: 18,
    options: ['Student', 'Farmer', 'Business', 'Private Service', 'Government Service'],
    validation: sectionValidation('Applicant Address & Occupation'),
  },
  {
    label: 'Caste',
    key: 'caste',
    fieldType: 'TEXT',
    placeholder: 'Enter caste',
    isRequired: true,
    isActive: true,
    sortOrder: 19,
    validation: sectionValidation('Caste & Category Details'),
  },
  {
    label: 'Category',
    key: 'category',
    fieldType: 'TEXT',
    placeholder: 'Enter category',
    isRequired: true,
    isActive: true,
    sortOrder: 20,
    validation: sectionValidation('Caste & Category Details'),
  },
  {
    label: 'Validity Duration',
    key: 'validity_duration',
    fieldType: 'SELECT',
    isRequired: true,
    isActive: true,
    sortOrder: 21,
    options: ['1 Year', '3 Years'],
    validation: sectionValidation('Caste & Category Details'),
  },
  {
    label: 'Certificate Number',
    key: 'caste_certificate_number',
    fieldType: 'TEXT',
    placeholder: 'Previous caste certificate number',
    isRequired: true,
    isActive: true,
    sortOrder: 22,
    validation: sectionValidation('Caste & Category Details'),
  },
  {
    label: 'Place of Issue',
    key: 'place_of_issue',
    fieldType: 'TEXT',
    placeholder: 'Example: Tehsil Office Nashik',
    isRequired: true,
    isActive: true,
    sortOrder: 23,
    validation: sectionValidation('Caste & Category Details'),
  },
  {
    label: 'Issued Date',
    key: 'issued_date',
    fieldType: 'DATE',
    isRequired: true,
    isActive: true,
    sortOrder: 24,
    validation: sectionValidation('Caste & Category Details'),
  },
  {
    label: 'Other Income 2023-2024',
    key: 'other_income_2023_2024',
    fieldType: 'NUMBER',
    isRequired: true,
    isActive: true,
    sortOrder: 25,
    validation: incomeTableValidation('Other', '2023-2024', 'input'),
  },
  {
    label: 'Other Income 2024-2025',
    key: 'other_income_2024_2025',
    fieldType: 'NUMBER',
    isRequired: true,
    isActive: true,
    sortOrder: 26,
    validation: incomeTableValidation('Other', '2024-2025', 'input'),
  },
  {
    label: 'Other Income 2025-2026',
    key: 'other_income_2025_2026',
    fieldType: 'NUMBER',
    isRequired: true,
    isActive: true,
    sortOrder: 27,
    validation: incomeTableValidation('Other', '2025-2026', 'input'),
  },
  {
    label: 'Total Income 2023-2024',
    key: 'total_income_2023_2024',
    fieldType: 'NUMBER',
    isRequired: false,
    isActive: true,
    sortOrder: 28,
    validation: incomeTableValidation('Total', '2023-2024', 'computed', {
      readOnly: true,
      compute: {
        type: 'sum',
        sourceKeys: ['other_income_2023_2024'],
      },
    }),
  },
  {
    label: 'Total Income 2024-2025',
    key: 'total_income_2024_2025',
    fieldType: 'NUMBER',
    isRequired: false,
    isActive: true,
    sortOrder: 29,
    validation: incomeTableValidation('Total', '2024-2025', 'computed', {
      readOnly: true,
      compute: {
        type: 'sum',
        sourceKeys: ['other_income_2024_2025'],
      },
    }),
  },
  {
    label: 'Total Income 2025-2026',
    key: 'total_income_2025_2026',
    fieldType: 'NUMBER',
    isRequired: false,
    isActive: true,
    sortOrder: 30,
    validation: incomeTableValidation('Total', '2025-2026', 'computed', {
      readOnly: true,
      compute: {
        type: 'sum',
        sourceKeys: ['other_income_2025_2026'],
      },
    }),
  },
];

export const NON_CREAMY_LAYER_DOCUMENTS: ServiceDocumentDefinition[] = [
  {
    name: 'Caste Certificate',
    key: 'caste_certificate',
    category: 'REQUIRED',
    isRequired: true,
    allowMultiple: false,
    acceptedTypes: ['application/pdf', 'image/jpeg', 'image/png'],
    sortOrder: 1,
  },
  {
    name: 'Income Certificate / Income proof for last 3 years',
    key: 'income_certificate_last_3_years',
    category: 'REQUIRED',
    isRequired: true,
    allowMultiple: false,
    acceptedTypes: ['application/pdf', 'image/jpeg', 'image/png'],
    sortOrder: 2,
  },
  {
    name: 'Aadhaar Card',
    key: 'aadhaar_card',
    category: 'REQUIRED',
    isRequired: true,
    allowMultiple: false,
    acceptedTypes: ['application/pdf', 'image/jpeg', 'image/png'],
    sortOrder: 3,
  },
  {
    name: 'Ration Card',
    key: 'ration_card',
    category: 'REQUIRED',
    isRequired: true,
    allowMultiple: false,
    acceptedTypes: ['application/pdf', 'image/jpeg', 'image/png'],
    sortOrder: 4,
  },
  {
    name: 'School Leaving Certificate',
    key: 'school_leaving_certificate',
    category: 'REQUIRED',
    isRequired: true,
    allowMultiple: false,
    acceptedTypes: ['application/pdf', 'image/jpeg', 'image/png'],
    sortOrder: 5,
  },
];
