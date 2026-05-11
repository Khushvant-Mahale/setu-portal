import { DocumentCategory, FieldType, type Prisma } from '@prisma/client';

type FieldValidation = {
  section?: string;
  readOnly?: boolean;
  autoCalculatedFrom?: string;
  exactDigits?: number;
  email?: boolean;
  dependency?: {
    fieldKey: string;
  };
  helperNote?: string;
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
  defaultValue?: string;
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

type DefaultServiceDefinition = {
  service: {
    code: string;
    name: string;
    description: string;
    isActive: boolean;
    turnaroundDays?: number;
  };
  fields: ServiceFieldDefinition[];
  documents: ServiceDocumentDefinition[];
};

const DEFAULT_ACCEPTED_TYPES = ['application/pdf', 'image/jpeg', 'image/png'];

function sectionValidation(section: string, extra: Omit<FieldValidation, 'section'> = {}): Prisma.InputJsonValue {
  return {
    section,
    ...extra,
  } as Prisma.InputJsonValue;
}

function baseRationFields(startOrder = 1): ServiceFieldDefinition[] {
  return [
    {
      label: 'Head of Family / Main Person Name',
      key: 'head_of_family_name',
      fieldType: 'TEXT',
      placeholder: 'Enter head of family name',
      isRequired: true,
      isActive: true,
      sortOrder: startOrder,
      validation: sectionValidation('Applicant Details'),
    },
    {
      label: 'Mobile Number',
      key: 'mobile_number',
      fieldType: 'NUMBER',
      isRequired: true,
      isActive: true,
      sortOrder: startOrder + 1,
      validation: sectionValidation('Applicant Details', { exactDigits: 10 }),
    },
    {
      label: 'Email Address',
      key: 'email_address',
      fieldType: 'EMAIL',
      isRequired: false,
      isActive: true,
      sortOrder: startOrder + 2,
      validation: sectionValidation('Applicant Details', { email: true }),
    },
    {
      label: 'Address',
      key: 'address',
      fieldType: 'TEXTAREA',
      placeholder: 'Enter complete residential address',
      isRequired: true,
      isActive: true,
      sortOrder: startOrder + 3,
      validation: sectionValidation('Applicant Details'),
    },
  ];
}

function locationFields(startOrder: number, section = 'Address Details'): ServiceFieldDefinition[] {
  return [
    {
      label: 'District',
      key: 'district',
      fieldType: 'SELECT',
      isRequired: true,
      isActive: true,
      sortOrder: startOrder,
      validation: sectionValidation(section, { helperNote: 'Districts are loaded from Maharashtra master data.' }),
    },
    {
      label: 'Taluka',
      key: 'taluka',
      fieldType: 'SELECT',
      isRequired: true,
      isActive: true,
      sortOrder: startOrder + 1,
      validation: sectionValidation(section, {
        dependency: { fieldKey: 'district' },
        helperNote: 'Select district first.',
      }),
    },
    {
      label: 'Village/Town',
      key: 'village_town',
      fieldType: 'SELECT',
      isRequired: true,
      isActive: true,
      sortOrder: startOrder + 2,
      validation: sectionValidation(section, {
        dependency: { fieldKey: 'taluka' },
        helperNote: 'Select taluka first.',
      }),
    },
    {
      label: 'Pincode',
      key: 'pincode',
      fieldType: 'NUMBER',
      isRequired: true,
      isActive: true,
      sortOrder: startOrder + 3,
      validation: sectionValidation(section, { exactDigits: 6 }),
    },
  ];
}

function memberFields(prefix: string, labelPrefix: string, startOrder: number, count: number, section: string): ServiceFieldDefinition[] {
  return Array.from({ length: count }, (_, index) => {
    const memberNo = index + 1;
    const baseOrder = startOrder + index * 2;
    return [
      {
        label: `${labelPrefix} ${memberNo} Full Name`,
        key: `${prefix}_${memberNo}_full_name`,
        fieldType: 'TEXT' as FieldType,
        placeholder: memberNo === 1 ? 'Enter first member name' : 'Optional additional member',
        isRequired: memberNo === 1,
        isActive: true,
        sortOrder: baseOrder,
        validation: sectionValidation(section),
      },
      {
        label: `${labelPrefix} ${memberNo} Relation`,
        key: `${prefix}_${memberNo}_relation`,
        fieldType: 'TEXT' as FieldType,
        placeholder: 'Example: Self, Wife, Son, Daughter',
        isRequired: false,
        isActive: true,
        sortOrder: baseOrder + 1,
        validation: sectionValidation(section),
      },
    ];
  }).flat();
}

function doc(name: string, key: string, sortOrder: number, options: Partial<ServiceDocumentDefinition> = {}): ServiceDocumentDefinition {
  return {
    name,
    key,
    category: options.category ?? 'REQUIRED',
    isRequired: options.isRequired ?? true,
    allowMultiple: options.allowMultiple ?? false,
    acceptedTypes: options.acceptedTypes ?? DEFAULT_ACCEPTED_TYPES,
    maxFiles: options.maxFiles,
    sortOrder,
  };
}

const incomeLikeFields: ServiceFieldDefinition[] = [
  {
    label: 'Full Name',
    key: 'full_name',
    fieldType: 'TEXT',
    placeholder: 'As per Aadhaar',
    isRequired: true,
    isActive: true,
    sortOrder: 1,
    validation: sectionValidation('Applicant Details'),
  },
  {
    label: 'Date of Birth',
    key: 'date_of_birth',
    fieldType: 'DATE',
    isRequired: true,
    isActive: true,
    sortOrder: 2,
    validation: sectionValidation('Applicant Details'),
  },
  {
    label: 'Age',
    key: 'age',
    fieldType: 'NUMBER',
    isRequired: false,
    isActive: true,
    sortOrder: 3,
    validation: sectionValidation('Applicant Details', {
      readOnly: true,
      autoCalculatedFrom: 'date_of_birth',
      helperNote: 'Age is calculated from date of birth.',
    }),
  },
  {
    label: 'Mobile Number',
    key: 'mobile_number',
    fieldType: 'NUMBER',
    isRequired: true,
    isActive: true,
    sortOrder: 4,
    validation: sectionValidation('Applicant Details', { exactDigits: 10 }),
  },
  {
    label: 'Email Address',
    key: 'email_address',
    fieldType: 'EMAIL',
    isRequired: false,
    isActive: true,
    sortOrder: 5,
    validation: sectionValidation('Applicant Details', { email: true }),
  },
  {
    label: 'Address',
    key: 'address',
    fieldType: 'TEXTAREA',
    isRequired: true,
    isActive: true,
    sortOrder: 6,
    validation: sectionValidation('Address Details'),
  },
  ...locationFields(7),
  {
    label: 'Reason for Certificate',
    key: 'reason_for_certificate',
    fieldType: 'SELECT',
    options: ['Government Scheme', 'Travel', 'Identity Proof', 'Medical', 'Other'],
    isRequired: true,
    isActive: true,
    sortOrder: 11,
    validation: sectionValidation('Purpose'),
  },
  {
    label: 'Annual Income',
    key: 'annual_income',
    fieldType: 'NUMBER',
    isRequired: false,
    isActive: true,
    sortOrder: 12,
    validation: sectionValidation('Income Details', {
      helperNote: 'Optional income information for schemes that require income verification.',
    }),
  },
];

export const EXPANDED_DEFAULT_SERVICES: DefaultServiceDefinition[] = [
  {
    service: {
      code: 'RATION_NEW',
      name: 'New Ration Card',
      description: 'Dynamic application form for new ration card requests.',
      isActive: true,
      turnaroundDays: 15,
    },
    fields: [...baseRationFields(), ...locationFields(5), ...memberFields('family_member', 'Family Member', 9, 6, 'Family Members')],
    documents: [
      doc('Head of Family Aadhaar Card', 'head_aadhaar_card', 1),
      doc('Family Member Aadhaar Cards', 'family_member_aadhaar_cards', 2, { allowMultiple: true, maxFiles: 10 }),
      doc('Address Proof', 'address_proof', 3),
      doc('Family Photo', 'family_photo', 4, { isRequired: false }),
    ],
  },
  {
    service: {
      code: 'RATION_DOWNLOAD',
      name: 'Ration Card Download',
      description: 'Simple request form for ration card download assistance.',
      isActive: true,
      turnaroundDays: 3,
    },
    fields: [
      {
        label: 'Ration Card Number',
        key: 'ration_card_number',
        fieldType: 'TEXT',
        placeholder: 'Enter ration card number',
        isRequired: true,
        isActive: true,
        sortOrder: 1,
        validation: sectionValidation('Download Details'),
      },
      {
        label: 'Mobile Number',
        key: 'mobile_number',
        fieldType: 'NUMBER',
        isRequired: true,
        isActive: true,
        sortOrder: 2,
        validation: sectionValidation('Download Details', { exactDigits: 10 }),
      },
      {
        label: 'Applicant Aadhaar Number',
        key: 'aadhaar_number',
        fieldType: 'NUMBER',
        placeholder: 'Optional Aadhaar number',
        isRequired: false,
        isActive: true,
        sortOrder: 3,
        validation: sectionValidation('Download Details', { exactDigits: 12 }),
      },
    ],
    documents: [doc('Aadhaar / Existing Ration Card Reference', 'aadhaar_or_ration_reference', 1, { isRequired: false })],
  },
  {
    service: {
      code: 'RATION_ADD_NAME',
      name: 'Add Name in Ration Card',
      description: 'Dynamic form for adding family members to an existing ration card.',
      isActive: true,
      turnaroundDays: 10,
    },
    fields: [
      ...baseRationFields(),
      {
        label: 'Existing Ration Card Number',
        key: 'ration_card_number',
        fieldType: 'TEXT',
        isRequired: true,
        isActive: true,
        sortOrder: 5,
        validation: sectionValidation('Ration Card Details'),
      },
      ...memberFields('new_member', 'New Member', 6, 5, 'Members to Add'),
    ],
    documents: [
      doc('Existing Ration Card', 'existing_ration_card', 1),
      doc('Aadhaar Cards of Members to Add', 'member_aadhaar_cards', 2, { allowMultiple: true, maxFiles: 8 }),
      doc('Birth / Relation Proof', 'relation_proof', 3, { isRequired: false, allowMultiple: true, maxFiles: 5 }),
    ],
  },
  {
    service: {
      code: 'RATION_REMOVE_NAME',
      name: 'Remove Name from Ration Card',
      description: 'Dynamic form for removing a member name from an existing ration card.',
      isActive: true,
      turnaroundDays: 10,
    },
    fields: [
      ...baseRationFields(),
      {
        label: 'Existing Ration Card Number',
        key: 'ration_card_number',
        fieldType: 'TEXT',
        isRequired: true,
        isActive: true,
        sortOrder: 5,
        validation: sectionValidation('Ration Card Details'),
      },
      {
        label: 'Person / Member Name to Remove',
        key: 'member_name_to_remove',
        fieldType: 'TEXT',
        isRequired: true,
        isActive: true,
        sortOrder: 6,
        validation: sectionValidation('Removal Details'),
      },
      {
        label: 'Reason for Removal',
        key: 'removal_reason',
        fieldType: 'TEXTAREA',
        placeholder: 'Example: marriage, shifted, duplicate entry',
        isRequired: false,
        isActive: true,
        sortOrder: 7,
        validation: sectionValidation('Removal Details'),
      },
    ],
    documents: [
      doc('Existing Ration Card', 'existing_ration_card', 1),
      doc('Aadhaar / Supporting Document of Member', 'member_supporting_document', 2),
    ],
  },
  {
    service: {
      code: 'SENIOR_CITIZEN_CARD',
      name: 'Senior Citizen Card',
      description: 'Senior Citizen Card application form using certificate-style applicant and income details.',
      isActive: true,
      turnaroundDays: 15,
    },
    fields: incomeLikeFields,
    documents: [
      doc('Aadhaar Card', 'aadhaar_card', 1),
      doc('Age Proof', 'age_proof', 2),
      doc('Address Proof', 'address_proof', 3),
      doc('Passport Size Photo', 'passport_photo', 4),
      doc('Income Proof', 'income_proof', 5, { isRequired: false }),
    ],
  },
  {
    service: {
      code: 'SHOP_ACT_LICENSE',
      name: 'Shop Act License',
      description: 'Shop Act License assistance form for business registration preparation.',
      isActive: true,
      turnaroundDays: 15,
    },
    fields: [
      {
        label: 'Shop Name',
        key: 'shop_name',
        fieldType: 'TEXT',
        isRequired: true,
        isActive: true,
        sortOrder: 1,
        validation: sectionValidation('Shop Details'),
      },
      {
        label: 'Owner Name',
        key: 'owner_name',
        fieldType: 'TEXT',
        isRequired: true,
        isActive: true,
        sortOrder: 2,
        validation: sectionValidation('Shop Details'),
      },
      {
        label: 'Email Address',
        key: 'email_address',
        fieldType: 'EMAIL',
        isRequired: true,
        isActive: true,
        sortOrder: 3,
        validation: sectionValidation('Contact Details', { email: true }),
      },
      {
        label: 'Mobile Number',
        key: 'mobile_number',
        fieldType: 'NUMBER',
        isRequired: true,
        isActive: true,
        sortOrder: 4,
        validation: sectionValidation('Contact Details', { exactDigits: 10 }),
      },
      {
        label: 'Business Address',
        key: 'business_address',
        fieldType: 'TEXTAREA',
        isRequired: true,
        isActive: true,
        sortOrder: 5,
        validation: sectionValidation('Address Details'),
      },
      {
        label: 'Home Address',
        key: 'home_address',
        fieldType: 'TEXTAREA',
        isRequired: true,
        isActive: true,
        sortOrder: 6,
        validation: sectionValidation('Address Details'),
      },
      {
        label: 'Aaple Sarkar User ID',
        key: 'aaple_sarkar_user_id',
        fieldType: 'TEXT',
        isRequired: false,
        isActive: true,
        sortOrder: 7,
        validation: sectionValidation('Portal Reference', {
          helperNote: 'Optional reference only. Do not enter passwords in this form.',
        }),
      },
      {
        label: 'Password Storage Safety Note',
        key: 'password_storage_note',
        fieldType: 'TEXTAREA',
        defaultValue: 'Aaple Sarkar passwords are not stored here because encrypted credential storage is not enabled.',
        isRequired: false,
        isActive: true,
        sortOrder: 8,
        validation: sectionValidation('Portal Reference', {
          readOnly: true,
          helperNote: 'Ask the customer to enter passwords directly on the official portal when required.',
        }),
      },
    ],
    documents: [
      doc('Shop Photos', 'shop_photos', 1, { allowMultiple: true, maxFiles: 5 }),
      doc('Aadhaar Card Photo', 'aadhaar_card_photo', 2),
      doc('Business Address Proof', 'business_address_proof', 3, { isRequired: false }),
      doc('Owner Photo', 'owner_photo', 4, { isRequired: false }),
    ],
  },
];
