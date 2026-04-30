import { DocumentCategory, FieldType, type Prisma } from '@prisma/client';

type FieldValidation = {
  section?: string;
  readOnly?: boolean;
  exactDigits?: number;
  email?: boolean;
  dependency?: {
    fieldKey: string;
  };
  compute?: {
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

const DEFAULT_ACCEPTED_TYPES = ['application/pdf', 'image/jpeg', 'image/png'];

const HISTORICAL_CUTOFF_GUIDANCE = {
  SC: 'Evidence dated prior to 10th August 1950',
  ST: 'Use applicable pre-independence / old revenue record proof as per department requirement',
  OBC: 'Evidence dated prior to 13th October 1967',
  SBC: 'Evidence dated prior to 13th October 1967',
  VJNT: 'Evidence dated prior to 21st November 1961',
  'NT-A': 'Evidence dated prior to 21st November 1961',
  'NT-B': 'Evidence dated prior to 21st November 1961',
  'NT-C': 'Evidence dated prior to 21st November 1961',
  'NT-D': 'Evidence dated prior to 21st November 1961',
  'DT/NT': 'Evidence dated prior to 21st November 1961',
};

function sectionValidation(section: string, extra: Omit<FieldValidation, 'section'> = {}): Prisma.InputJsonValue {
  return {
    section,
    ...extra,
  } as Prisma.InputJsonValue;
}

export const CASTE_CERTIFICATE_SERVICE = {
  code: 'CASTE_CERT',
  name: 'Caste Certificate',
  description: 'Caste Certificate service form for citizen and assisted-service processing.',
  turnaroundDays: 15,
  isActive: true,
};

export const CASTE_CERTIFICATE_FIELDS: ServiceFieldDefinition[] = [
  {
    label: 'Full Name',
    key: 'full_name',
    fieldType: 'TEXT',
    placeholder: 'As per Aadhaar',
    isRequired: true,
    isActive: true,
    sortOrder: 1,
    validation: sectionValidation('Applicant & Identity'),
  },
  {
    label: "Father's Name",
    key: 'father_name',
    fieldType: 'TEXT',
    placeholder: 'Full legal name',
    isRequired: true,
    isActive: true,
    sortOrder: 2,
    validation: sectionValidation('Applicant & Identity'),
  },
  {
    label: 'Phone',
    key: 'phone',
    fieldType: 'NUMBER',
    isRequired: true,
    isActive: true,
    sortOrder: 3,
    validation: sectionValidation('Applicant & Identity', {
      exactDigits: 10,
    }),
  },
  {
    label: 'Email',
    key: 'email',
    fieldType: 'TEXT',
    isRequired: false,
    isActive: true,
    sortOrder: 4,
    validation: sectionValidation('Applicant & Identity', {
      email: true,
    }),
  },
  {
    label: 'Select Identity Proof 1',
    key: 'identity_proof_1',
    fieldType: 'SELECT',
    isRequired: true,
    isActive: true,
    sortOrder: 5,
    options: ['Aadhaar', 'Passport', 'PAN Card', 'Driving License', 'Voter ID'],
    validation: sectionValidation('Applicant & Identity'),
  },
  {
    label: 'Select Identity Proof 2',
    key: 'identity_proof_2',
    fieldType: 'SELECT',
    isRequired: true,
    isActive: true,
    sortOrder: 6,
    options: ['PAN Card', 'Passport', 'Aadhaar', 'Driving License', 'Voter ID'],
    validation: sectionValidation('Applicant & Identity'),
  },
  {
    label: 'Address / Building',
    key: 'address_building',
    fieldType: 'TEXT',
    isRequired: true,
    isActive: true,
    sortOrder: 7,
    validation: sectionValidation('Address Details'),
  },
  {
    label: 'Street / Locality',
    key: 'street_locality',
    fieldType: 'TEXT',
    isRequired: true,
    isActive: true,
    sortOrder: 8,
    validation: sectionValidation('Address Details'),
  },
  {
    label: 'District',
    key: 'district',
    fieldType: 'SELECT',
    isRequired: true,
    isActive: true,
    sortOrder: 9,
    validation: sectionValidation('Address Details', {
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
    validation: sectionValidation('Address Details', {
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
    validation: sectionValidation('Address Details', {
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
    validation: sectionValidation('Address Details', {
      exactDigits: 6,
    }),
  },
  {
    label: 'Category',
    key: 'caste_category',
    fieldType: 'SELECT',
    isRequired: true,
    isActive: true,
    sortOrder: 13,
    options: ['SC', 'ST', 'OBC', 'SBC', 'VJNT', 'NT-A', 'NT-B', 'NT-C', 'NT-D', 'DT/NT'],
    validation: sectionValidation('Caste & Category Details', {
      helperNote: 'Historical cutoff guidance appears below after selecting a category.',
    }),
  },
  {
    label: 'Caste Name',
    key: 'caste_name',
    fieldType: 'TEXT',
    placeholder: 'Enter caste name',
    isRequired: true,
    isActive: true,
    sortOrder: 14,
    validation: sectionValidation('Caste & Category Details'),
  },
  {
    label: 'Sub Caste',
    key: 'sub_caste',
    fieldType: 'TEXT',
    isRequired: false,
    isActive: true,
    sortOrder: 15,
    validation: sectionValidation('Caste & Category Details'),
  },
  {
    label: 'Religion',
    key: 'religion',
    fieldType: 'SELECT',
    isRequired: true,
    isActive: true,
    sortOrder: 16,
    options: ['Hindu', 'Muslim', 'Buddhist', 'Christian', 'Sikh', 'Jain', 'Other'],
    validation: sectionValidation('Caste & Category Details'),
  },
  {
    label: 'Historical Proof Cutoff Helper',
    key: 'historical_cutoff_helper',
    fieldType: 'TEXTAREA',
    isRequired: false,
    isActive: true,
    sortOrder: 17,
    validation: sectionValidation('Caste & Category Details', {
      readOnly: true,
      compute: {
        type: 'map',
        sourceKey: 'caste_category',
        values: HISTORICAL_CUTOFF_GUIDANCE,
        defaultValue: '',
      },
    }),
  },
  {
    label: "Grandfather's Name",
    key: 'grandfather_name',
    fieldType: 'TEXT',
    isRequired: false,
    isActive: true,
    sortOrder: 18,
    validation: sectionValidation('Lineage Details'),
  },
  {
    label: 'Native Village',
    key: 'native_village',
    fieldType: 'TEXT',
    isRequired: false,
    isActive: true,
    sortOrder: 19,
    validation: sectionValidation('Lineage Details'),
  },
  {
    label: 'Native Taluka',
    key: 'native_taluka',
    fieldType: 'TEXT',
    isRequired: false,
    isActive: true,
    sortOrder: 20,
    validation: sectionValidation('Lineage Details'),
  },
  {
    label: 'Native District',
    key: 'native_district',
    fieldType: 'TEXT',
    isRequired: false,
    isActive: true,
    sortOrder: 21,
    validation: sectionValidation('Lineage Details'),
  },
  {
    label: 'Caste Proof Type',
    key: 'caste_proof_type',
    fieldType: 'SELECT',
    isRequired: true,
    isActive: true,
    sortOrder: 22,
    options: [
      "Grandfather's School Leaving Certificate",
      "Grandfather's Caste Certificate",
      'Gav Namuna 14 (Village Register 14)',
      'Historical Proof before category cutoff date',
    ],
    validation: sectionValidation('Caste Proof Selection'),
  },
  {
    label: 'Residence Proof Type',
    key: 'residence_proof_type',
    fieldType: 'SELECT',
    isRequired: true,
    isActive: true,
    sortOrder: 23,
    options: ['7/12 Extract and 8A Extract', 'Voter Extract', 'Gav Namuna 14', 'Ration Card', 'Electricity Bill', 'Property Tax Receipt'],
    validation: sectionValidation('Caste Proof Selection'),
  },
  {
    label: 'Reason for Certificate',
    key: 'reason_for_certificate',
    fieldType: 'SELECT',
    isRequired: true,
    isActive: true,
    sortOrder: 24,
    options: ['Education', 'Scholarship', 'Job', 'Government Scheme', 'Admission', 'Other'],
    validation: sectionValidation('Purpose'),
  },
];

export const CASTE_CERTIFICATE_DOCUMENTS: ServiceDocumentDefinition[] = [
  {
    name: 'Identity Proof 1 Document',
    key: 'identity_proof_1_document',
    category: 'REQUIRED',
    isRequired: true,
    allowMultiple: false,
    acceptedTypes: DEFAULT_ACCEPTED_TYPES,
    sortOrder: 1,
  },
  {
    name: 'Identity Proof 2 Document',
    key: 'identity_proof_2_document',
    category: 'REQUIRED',
    isRequired: true,
    allowMultiple: false,
    acceptedTypes: DEFAULT_ACCEPTED_TYPES,
    sortOrder: 2,
  },
  {
    name: 'Applicant School Leaving Certificate',
    key: 'applicant_slc',
    category: 'REQUIRED',
    isRequired: true,
    allowMultiple: false,
    acceptedTypes: DEFAULT_ACCEPTED_TYPES,
    sortOrder: 3,
  },
  {
    name: "Father's School Leaving Certificate",
    key: 'father_slc',
    category: 'REQUIRED',
    isRequired: true,
    allowMultiple: false,
    acceptedTypes: DEFAULT_ACCEPTED_TYPES,
    sortOrder: 4,
  },
  {
    name: 'Caste Proof Document',
    key: 'caste_proof_document',
    category: 'REQUIRED',
    isRequired: true,
    allowMultiple: false,
    acceptedTypes: DEFAULT_ACCEPTED_TYPES,
    sortOrder: 5,
  },
  {
    name: 'Residence Proof Document',
    key: 'residence_proof_document',
    category: 'REQUIRED',
    isRequired: true,
    allowMultiple: true,
    acceptedTypes: DEFAULT_ACCEPTED_TYPES,
    sortOrder: 6,
  },
  {
    name: 'Affidavit of Claimant',
    key: 'affidavit_claimant',
    category: 'REQUIRED',
    isRequired: true,
    allowMultiple: false,
    acceptedTypes: DEFAULT_ACCEPTED_TYPES,
    sortOrder: 7,
  },
  {
    name: 'General Affidavit',
    key: 'general_affidavit',
    category: 'OPTIONAL',
    isRequired: false,
    allowMultiple: false,
    acceptedTypes: DEFAULT_ACCEPTED_TYPES,
    sortOrder: 8,
  },
];
