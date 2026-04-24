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

export const INCOME_CERTIFICATE_SERVICE = {
  code: 'INCOME_CERT',
  name: 'Income Certificate',
  description: 'Income Certificate service form for cyber agent processing.',
  isActive: true,
};

export const INCOME_CERTIFICATE_FIELDS: ServiceFieldDefinition[] = [
  {
    label: 'Certificate Duration',
    key: 'certificate_duration',
    fieldType: 'SELECT',
    isRequired: true,
    isActive: true,
    sortOrder: 1,
    options: ['1 Year', '3 Years'],
    validation: sectionValidation('Applicant & Certificate Type', {
      helperNote: 'Duration-based rule hook is ready for future policy logic.',
    }),
  },
  {
    label: 'Salutation',
    key: 'salutation',
    fieldType: 'SELECT',
    isRequired: true,
    isActive: true,
    sortOrder: 2,
    options: ['Mr.', 'Mrs.', 'Ms.', 'Shri.', 'Smt.'],
    validation: sectionValidation('Applicant & Certificate Type'),
  },
  {
    label: 'Full Name (English)',
    key: 'full_name_english',
    fieldType: 'TEXT',
    placeholder: 'As per Aadhaar / Documents',
    isRequired: true,
    isActive: true,
    sortOrder: 3,
    validation: sectionValidation('Applicant & Certificate Type'),
  },
  {
    label: 'Full Name (Marathi)',
    key: 'full_name_marathi',
    fieldType: 'TEXT',
    placeholder: 'Marathi transliterated input',
    helpText: 'Manual entry for now. Transliteration helper will be added in a future update.',
    isRequired: true,
    isActive: true,
    sortOrder: 4,
    validation: sectionValidation('Applicant & Certificate Type', {
      helperNote: 'Transliteration automation placeholder is intentionally scaffolded.',
    }),
  },
  {
    label: 'Gender',
    key: 'gender',
    fieldType: 'SELECT',
    isRequired: true,
    isActive: true,
    sortOrder: 5,
    options: ['Male', 'Female', 'Transgender'],
    validation: sectionValidation('Applicant & Certificate Type'),
  },
  {
    label: 'Date of Birth',
    key: 'date_of_birth',
    fieldType: 'DATE',
    isRequired: true,
    isActive: true,
    sortOrder: 6,
    validation: sectionValidation('Applicant & Certificate Type'),
  },
  {
    label: 'Age',
    key: 'age',
    fieldType: 'NUMBER',
    isRequired: false,
    isActive: true,
    sortOrder: 7,
    validation: sectionValidation('Applicant & Certificate Type', {
      readOnly: true,
      autoCalculatedFrom: 'date_of_birth',
    }),
  },
  {
    label: 'Mobile Number',
    key: 'mobile_number',
    fieldType: 'NUMBER',
    isRequired: true,
    isActive: true,
    sortOrder: 8,
    validation: sectionValidation('Applicant & Certificate Type', {
      exactDigits: 10,
    }),
  },
  {
    label: 'Address/Street',
    key: 'address_street',
    fieldType: 'TEXT',
    isRequired: true,
    isActive: true,
    sortOrder: 9,
    validation: sectionValidation('Address Details'),
  },
  {
    label: 'Section/Locality',
    key: 'section_locality',
    fieldType: 'TEXT',
    isRequired: true,
    isActive: true,
    sortOrder: 10,
    validation: sectionValidation('Address Details'),
  },
  {
    label: 'District',
    key: 'district',
    fieldType: 'SELECT',
    isRequired: true,
    isActive: true,
    sortOrder: 11,
    options: ['Nashik', 'Dhule'],
    validation: sectionValidation('Address Details', {
      helperNote: 'District list is configurable and can be replaced with master data.',
    }),
  },
  {
    label: 'Taluka',
    key: 'taluka',
    fieldType: 'SELECT',
    isRequired: true,
    isActive: true,
    sortOrder: 12,
    options: {
      byParent: {
        Nashik: ['Nashik', 'Dindori', 'Sinnar', 'Igatpuri'],
        Dhule: ['Dhule', 'Sakri', 'Shirpur'],
      },
    },
    validation: sectionValidation('Address Details', {
      dependency: {
        fieldKey: 'district',
      },
      helperNote: 'Taluka dependency scaffold is active and ready for master data swap.',
    }),
  },
  {
    label: 'Village/Town',
    key: 'village_town',
    fieldType: 'SELECT',
    isRequired: true,
    isActive: true,
    sortOrder: 13,
    options: {
      byParent: {
        Nashik: ['Nashik City', 'Panchavati', 'Makhmalabad'],
        Dindori: ['Dindori', 'Vani Kh.', 'Nigdol'],
        Sinnar: ['Sinnar', 'Malegaon MIDC', 'Pangri'],
        Igatpuri: ['Igatpuri', 'Ghoti', 'Tringalwadi'],
        Dhule: ['Dhule City', 'Deopur', 'Nakane'],
        Sakri: ['Sakri', 'Pimpalner', 'Nizampur'],
        Shirpur: ['Shirpur', 'Boradi', 'Thalner'],
      },
    },
    validation: sectionValidation('Address Details', {
      dependency: {
        fieldKey: 'taluka',
      },
      helperNote: 'Village dependency scaffold is active and ready for master data swap.',
    }),
  },
  {
    label: 'Pincode',
    key: 'pincode',
    fieldType: 'NUMBER',
    isRequired: true,
    isActive: true,
    sortOrder: 14,
    validation: sectionValidation('Address Details', {
      exactDigits: 6,
    }),
  },
  {
    label: 'Relation with Applicant',
    key: 'relation_with_applicant',
    fieldType: 'SELECT',
    isRequired: true,
    isActive: true,
    sortOrder: 15,
    options: ['Self', 'Son', 'Daughter', 'Wife', 'Husband'],
    validation: sectionValidation('Beneficiary & Reason'),
  },
  {
    label: 'Reason for Certificate',
    key: 'reason_for_certificate',
    fieldType: 'SELECT',
    isRequired: true,
    isActive: true,
    sortOrder: 16,
    options: ['Education', 'Scholarship', 'Bank Loan', 'Ration Card'],
    validation: sectionValidation('Beneficiary & Reason'),
  },
  {
    label: 'Income 2023-2024',
    key: 'income_2023_2024',
    fieldType: 'NUMBER',
    isRequired: true,
    isActive: true,
    sortOrder: 17,
    validation: sectionValidation('Income Sources Table', {
      table: {
        group: 'income_sources',
        row: 'Other Labor / Daily Wage',
        column: '2023-2024',
        kind: 'input',
      },
    }),
  },
  {
    label: 'Income 2024-2025',
    key: 'income_2024_2025',
    fieldType: 'NUMBER',
    isRequired: true,
    isActive: true,
    sortOrder: 18,
    validation: sectionValidation('Income Sources Table', {
      table: {
        group: 'income_sources',
        row: 'Other Labor / Daily Wage',
        column: '2024-2025',
        kind: 'input',
      },
    }),
  },
  {
    label: 'Income 2025-2026',
    key: 'income_2025_2026',
    fieldType: 'NUMBER',
    isRequired: true,
    isActive: true,
    sortOrder: 19,
    validation: sectionValidation('Income Sources Table', {
      table: {
        group: 'income_sources',
        row: 'Other Labor / Daily Wage',
        column: '2025-2026',
        kind: 'input',
      },
    }),
  },
  {
    label: 'Total 2023-2024',
    key: 'total_2023_2024',
    fieldType: 'NUMBER',
    isRequired: false,
    isActive: true,
    sortOrder: 20,
    validation: sectionValidation('Income Sources Table', {
      readOnly: true,
      table: {
        group: 'income_sources',
        row: 'Total Annual Income',
        column: '2023-2024',
        kind: 'computed',
      },
      compute: {
        type: 'sum',
        sourceKeys: ['income_2023_2024'],
      },
    }),
  },
  {
    label: 'Total 2024-2025',
    key: 'total_2024_2025',
    fieldType: 'NUMBER',
    isRequired: false,
    isActive: true,
    sortOrder: 21,
    validation: sectionValidation('Income Sources Table', {
      readOnly: true,
      table: {
        group: 'income_sources',
        row: 'Total Annual Income',
        column: '2024-2025',
        kind: 'computed',
      },
      compute: {
        type: 'sum',
        sourceKeys: ['income_2024_2025'],
      },
    }),
  },
  {
    label: 'Total 2025-2026',
    key: 'total_2025_2026',
    fieldType: 'NUMBER',
    isRequired: false,
    isActive: true,
    sortOrder: 22,
    validation: sectionValidation('Income Sources Table', {
      readOnly: true,
      table: {
        group: 'income_sources',
        row: 'Total Annual Income',
        column: '2025-2026',
        kind: 'computed',
      },
      compute: {
        type: 'sum',
        sourceKeys: ['income_2025_2026'],
      },
    }),
  },
];

export const INCOME_CERTIFICATE_DOCUMENTS: ServiceDocumentDefinition[] = [
  {
    name: 'Aadhaar Card',
    key: 'aadhaar_card',
    category: 'REQUIRED',
    isRequired: true,
    allowMultiple: false,
    acceptedTypes: ['application/pdf', 'image/jpeg', 'image/png'],
    sortOrder: 1,
  },
  {
    name: 'Address Proof',
    key: 'address_proof',
    category: 'REQUIRED',
    isRequired: true,
    allowMultiple: false,
    acceptedTypes: ['application/pdf', 'image/jpeg', 'image/png'],
    sortOrder: 2,
  },
  {
    name: 'Income Proof Document',
    key: 'income_proof_document',
    category: 'REQUIRED',
    isRequired: true,
    allowMultiple: true,
    acceptedTypes: ['application/pdf', 'image/jpeg', 'image/png'],
    maxFiles: 5,
    sortOrder: 3,
  },
];
