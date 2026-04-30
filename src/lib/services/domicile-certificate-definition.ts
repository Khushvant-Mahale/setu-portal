import { DocumentCategory, FieldType, type Prisma } from '@prisma/client';

type FieldValidation = {
  section?: string;
  exactDigits?: number;
  email?: boolean;
  dependency?: {
    fieldKey: string;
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

const DEFAULT_ACCEPTED_TYPES = ['application/pdf', 'image/jpeg', 'image/png'];

export const DOMICILE_CERTIFICATE_SERVICE = {
  code: 'DOMICILE_CERT',
  name: 'Domicile Certificate',
  description: 'Domicile Certificate service form for citizen and assisted-service processing.',
  turnaroundDays: 15,
  isActive: true,
};

export const DOMICILE_CERTIFICATE_FIELDS: ServiceFieldDefinition[] = [
  {
    label: 'Full Name',
    key: 'full_name',
    fieldType: 'TEXT',
    placeholder: 'As per Aadhaar',
    isRequired: true,
    isActive: true,
    sortOrder: 1,
    validation: sectionValidation('Applicant Information'),
  },
  {
    label: "Father's Name",
    key: 'father_name',
    fieldType: 'TEXT',
    placeholder: "Enter father's full name",
    isRequired: true,
    isActive: true,
    sortOrder: 2,
    validation: sectionValidation('Applicant Information'),
  },
  {
    label: 'Date of Birth',
    key: 'date_of_birth',
    fieldType: 'DATE',
    isRequired: true,
    isActive: true,
    sortOrder: 3,
    validation: sectionValidation('Applicant Information'),
  },
  {
    label: 'Place of Birth',
    key: 'place_of_birth',
    fieldType: 'TEXT',
    placeholder: 'City/Village and District',
    isRequired: true,
    isActive: true,
    sortOrder: 4,
    validation: sectionValidation('Applicant Information'),
  },
  {
    label: 'Email',
    key: 'email',
    fieldType: 'TEXT',
    isRequired: false,
    isActive: true,
    sortOrder: 5,
    validation: sectionValidation('Applicant Information', {
      email: true,
    }),
  },
  {
    label: 'Phone',
    key: 'phone',
    fieldType: 'NUMBER',
    isRequired: true,
    isActive: true,
    sortOrder: 6,
    validation: sectionValidation('Applicant Information', {
      exactDigits: 10,
    }),
  },
  {
    label: 'Address / Building',
    key: 'address_building',
    fieldType: 'TEXT',
    isRequired: true,
    isActive: true,
    sortOrder: 7,
    validation: sectionValidation('Current Address'),
  },
  {
    label: 'Street / Locality',
    key: 'street_locality',
    fieldType: 'TEXT',
    isRequired: true,
    isActive: true,
    sortOrder: 8,
    validation: sectionValidation('Current Address'),
  },
  {
    label: 'District',
    key: 'district',
    fieldType: 'SELECT',
    isRequired: true,
    isActive: true,
    sortOrder: 9,
    validation: sectionValidation('Current Address', {
      helperNote: 'Districts are loaded from Maharashtra master data.',
    }),
  },
  {
    label: 'Taluka',
    key: 'taluka',
    fieldType: 'SELECT',
    isRequired: true,
    isActive: true,
    sortOrder: 10,
    validation: sectionValidation('Current Address', {
      dependency: {
        fieldKey: 'district',
      },
      helperNote: 'Select district first to choose the correct taluka.',
    }),
  },
  {
    label: 'Village/Town',
    key: 'village_town',
    fieldType: 'SELECT',
    isRequired: true,
    isActive: true,
    sortOrder: 11,
    validation: sectionValidation('Current Address', {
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
    sortOrder: 12,
    validation: sectionValidation('Current Address', {
      exactDigits: 6,
    }),
  },
  {
    label: 'Aadhaar Card Selection',
    key: 'aadhaar_card_selection',
    fieldType: 'SELECT',
    isRequired: true,
    isActive: true,
    sortOrder: 13,
    options: ['Aadhaar Card', 'E-Aadhaar'],
    validation: sectionValidation('Proof Selection'),
  },
  {
    label: 'Birth Proof Selection',
    key: 'birth_proof_selection',
    fieldType: 'SELECT',
    isRequired: true,
    isActive: true,
    sortOrder: 14,
    options: ['Birth Certificate', 'School Leaving Certificate (LC/TC)', 'Bonafide Certificate', 'Passport'],
    validation: sectionValidation('Proof Selection'),
  },
  {
    label: 'Ten Years Residence Proof Selection',
    key: 'ten_year_residence_proof_selection',
    fieldType: 'SELECT',
    isRequired: true,
    isActive: true,
    sortOrder: 15,
    options: [
      'Old Ration Card',
      'Electricity Bills',
      'Voter List Extract',
      'Rent Agreement / Property Tax Receipts',
      'Service Certificate',
    ],
    validation: sectionValidation('Proof Selection'),
  },
  {
    label: 'Reason for Domicile Certificate',
    key: 'reason_for_certificate',
    fieldType: 'SELECT',
    isRequired: true,
    isActive: true,
    sortOrder: 16,
    options: ['Education', 'Scholarship', 'Job', 'Government Scheme', 'Admission', 'Other'],
    validation: sectionValidation('Purpose'),
  },
  {
    label: 'Declaration Accepted',
    key: 'declaration_accepted',
    fieldType: 'SELECT',
    isRequired: true,
    isActive: true,
    sortOrder: 17,
    options: ['Yes'],
    validation: sectionValidation('Purpose'),
  },
];

export const DOMICILE_CERTIFICATE_DOCUMENTS: ServiceDocumentDefinition[] = [
  {
    name: 'Aadhaar Proof',
    key: 'aadhaar_proof',
    category: 'REQUIRED',
    isRequired: true,
    allowMultiple: false,
    acceptedTypes: DEFAULT_ACCEPTED_TYPES,
    sortOrder: 1,
  },
  {
    name: 'Birth Proof Document',
    key: 'birth_proof_document',
    category: 'REQUIRED',
    isRequired: true,
    allowMultiple: false,
    acceptedTypes: DEFAULT_ACCEPTED_TYPES,
    sortOrder: 2,
  },
  {
    name: 'Ten Years Residence Proof',
    key: 'ten_year_residence_proof',
    category: 'REQUIRED',
    isRequired: true,
    allowMultiple: true,
    acceptedTypes: DEFAULT_ACCEPTED_TYPES,
    sortOrder: 3,
  },
  {
    name: 'Self Declaration',
    key: 'self_declaration',
    category: 'REQUIRED',
    isRequired: true,
    allowMultiple: false,
    acceptedTypes: DEFAULT_ACCEPTED_TYPES,
    sortOrder: 4,
  },
  {
    name: 'Voter ID',
    key: 'voter_id',
    category: 'OPTIONAL',
    isRequired: false,
    allowMultiple: false,
    acceptedTypes: DEFAULT_ACCEPTED_TYPES,
    sortOrder: 5,
  },
  {
    name: 'Affidavit of Domicile',
    key: 'affidavit_of_domicile',
    category: 'OPTIONAL',
    isRequired: false,
    allowMultiple: false,
    acceptedTypes: DEFAULT_ACCEPTED_TYPES,
    sortOrder: 6,
  },
];
