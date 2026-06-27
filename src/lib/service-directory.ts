import type { Service } from '@prisma/client';
import { prisma } from '@/lib/prisma';

export type DirectoryServiceStatus = 'AVAILABLE' | 'COMING_SOON' | 'EXTERNAL';

export type DirectoryService = {
  name: string;
  status: DirectoryServiceStatus;
  description: string;
  requiredDocuments: string[];
  feeNote: string;
  processingTime: string;
  externalUrl?: string;
  internalServiceCode?: string;
};

export type DirectoryCategory = {
  name: string;
  description: string;
  services: DirectoryService[];
};

export type DirectoryServiceWithLink = DirectoryService & {
  linkedService?: Pick<Service, 'id' | 'code' | 'name'> | null;
};

export type DirectoryCategoryWithCounts = Omit<DirectoryCategory, 'services'> & {
  availableCount: number;
  comingSoonCount: number;
  externalCount: number;
  services: DirectoryServiceWithLink[];
};

export const SERVICE_DIRECTORY_CATEGORIES: DirectoryCategory[] = [
  {
    name: 'Certificates',
    description: 'Citizen certificate services and document-based applications.',
    services: [
      {
        name: 'Income Certificate',
        status: 'AVAILABLE',
        description: 'Apply for income certificate through the configured portal workflow.',
        requiredDocuments: ['Aadhaar Card', 'Address Proof', 'Income Proof'],
        feeNote: 'As configured in service pricing',
        processingTime: 'As per service turnaround',
        internalServiceCode: 'INCOME_CERT',
      },
      {
        name: 'Caste Certificate',
        status: 'AVAILABLE',
        description: 'Apply for caste certificate using the dynamic service form.',
        requiredDocuments: ['Identity Proof', 'Caste Proof', 'Residence Proof'],
        feeNote: 'As configured in service pricing',
        processingTime: 'Around 15 days',
        internalServiceCode: 'CASTE_CERT',
      },
      {
        name: 'Domicile Certificate',
        status: 'AVAILABLE',
        description: 'Apply for domicile certificate with address and residence proof.',
        requiredDocuments: ['Aadhaar Proof', 'Birth Proof', 'Residence Proof'],
        feeNote: 'As configured in service pricing',
        processingTime: 'Around 15 days',
        internalServiceCode: 'DOMICILE_CERT',
      },
      {
        name: 'Non-Creamy Layer Certificate',
        status: 'AVAILABLE',
        description: 'Apply for NCL certificate using caste, income and address details.',
        requiredDocuments: ['Caste Certificate', 'Income Proof', 'Aadhaar Card'],
        feeNote: 'As configured in service pricing',
        processingTime: 'Around 15 days',
        internalServiceCode: 'NCL_CERT',
      },
      {
        name: 'Birth Certificate',
        status: 'COMING_SOON',
        description: 'Birth certificate assistance will be added in a future phase.',
        requiredDocuments: ['Hospital record', 'Parent identity proof'],
        feeNote: 'Expected fee will be added',
        processingTime: 'Coming soon',
      },
      {
        name: 'Death Certificate',
        status: 'COMING_SOON',
        description: 'Death certificate assistance will be added in a future phase.',
        requiredDocuments: ['Medical certificate', 'Applicant identity proof'],
        feeNote: 'Expected fee will be added',
        processingTime: 'Coming soon',
      },
      {
        name: 'Marriage Certificate',
        status: 'COMING_SOON',
        description: 'Marriage certificate assistance will be added in a future phase.',
        requiredDocuments: ['Marriage proof', 'Identity proof', 'Photos'],
        feeNote: 'Expected fee will be added',
        processingTime: 'Coming soon',
      },
    ],
  },
  {
    name: 'Revenue Department',
    description: 'Revenue and local administration related service assistance.',
    services: [
      {
        name: 'Ration Card Services',
        status: 'COMING_SOON',
        description: 'New ration card, download, add/remove member workflows are planned.',
        requiredDocuments: ['Aadhaar Card', 'Address Proof', 'Family details'],
        feeNote: 'Expected fee will be added',
        processingTime: 'Coming soon',
      },
    ],
  },
  {
    name: 'Land Records',
    description: 'Land record extracts and property document assistance.',
    services: [
      { name: '7/12 Extract', status: 'COMING_SOON', description: 'Land record extract support planned.', requiredDocuments: ['Survey details'], feeNote: 'Expected fee will be added', processingTime: 'Coming soon' },
      { name: 'City Survey Extract', status: 'COMING_SOON', description: 'City survey extract support planned.', requiredDocuments: ['Property details'], feeNote: 'Expected fee will be added', processingTime: 'Coming soon' },
      { name: 'Property Card', status: 'COMING_SOON', description: 'Property card assistance planned.', requiredDocuments: ['Property details'], feeNote: 'Expected fee will be added', processingTime: 'Coming soon' },
    ],
  },
  {
    name: 'Transport',
    description: 'Transport department service assistance and external official links.',
    services: [
      { name: 'Driving Licence Services', status: 'EXTERNAL', description: 'Official link will be added later.', requiredDocuments: ['Identity Proof', 'Address Proof'], feeNote: 'Official fee applies', processingTime: 'As per official portal' },
      { name: 'Vehicle Registration Services', status: 'EXTERNAL', description: 'Official link will be added later.', requiredDocuments: ['Vehicle documents'], feeNote: 'Official fee applies', processingTime: 'As per official portal' },
      { name: 'Licence Renewal', status: 'EXTERNAL', description: 'Official link will be added later.', requiredDocuments: ['Existing licence', 'Identity proof'], feeNote: 'Official fee applies', processingTime: 'As per official portal' },
    ],
  },
  {
    name: 'Education',
    description: 'Student forms, scholarships and education document assistance.',
    services: [
      { name: 'Scholarship Application', status: 'COMING_SOON', description: 'Scholarship application assistance planned.', requiredDocuments: ['Student documents', 'Income proof'], feeNote: 'Expected fee will be added', processingTime: 'Coming soon' },
      { name: 'Student Certificate Services', status: 'COMING_SOON', description: 'Student certificate services planned.', requiredDocuments: ['School/college proof'], feeNote: 'Expected fee will be added', processingTime: 'Coming soon' },
      { name: 'Exam Form Assistance', status: 'COMING_SOON', description: 'Exam form assistance planned.', requiredDocuments: ['Photo', 'Signature', 'Education details'], feeNote: 'Expected fee will be added', processingTime: 'Coming soon' },
    ],
  },
  {
    name: 'Employment / Job Forms',
    description: 'Job application and competitive exam assistance.',
    services: [
      { name: 'Police Bharti Form', status: 'COMING_SOON', description: 'Police recruitment form assistance planned.', requiredDocuments: ['Photo', 'Signature', 'Education documents'], feeNote: 'Expected fee will be added', processingTime: 'Coming soon' },
      { name: 'MPSC/Competitive Exam Forms', status: 'COMING_SOON', description: 'Competitive exam form assistance planned.', requiredDocuments: ['Photo', 'Signature', 'Education documents'], feeNote: 'Expected fee will be added', processingTime: 'Coming soon' },
      { name: 'Job Application Assistance', status: 'COMING_SOON', description: 'General job application support planned.', requiredDocuments: ['Resume', 'Photo', 'Education details'], feeNote: 'Expected fee will be added', processingTime: 'Coming soon' },
    ],
  },
  {
    name: 'Health',
    description: 'Health identity and scheme registration support.',
    services: [
      { name: 'ABHA Card', status: 'EXTERNAL', description: 'Official link will be added later.', requiredDocuments: ['Aadhaar or mobile'], feeNote: 'Official fee if applicable', processingTime: 'As per official portal' },
      { name: 'Health Scheme Registration', status: 'COMING_SOON', description: 'Health scheme registration assistance planned.', requiredDocuments: ['Identity proof', 'Eligibility documents'], feeNote: 'Expected fee will be added', processingTime: 'Coming soon' },
    ],
  },
  {
    name: 'Agriculture',
    description: 'Farmer and agriculture scheme assistance.',
    services: [
      { name: 'Farmer Scheme Application', status: 'COMING_SOON', description: 'Farmer scheme assistance planned.', requiredDocuments: ['Aadhaar', 'Land details', 'Bank details'], feeNote: 'Expected fee will be added', processingTime: 'Coming soon' },
      { name: 'Crop Insurance Assistance', status: 'COMING_SOON', description: 'Crop insurance assistance planned.', requiredDocuments: ['Land details', 'Crop details'], feeNote: 'Expected fee will be added', processingTime: 'Coming soon' },
    ],
  },
  {
    name: 'Finance / Loan Facility',
    description: 'Loan enquiry tracking and financial assistance leads.',
    services: [
      { name: 'Small Loan Enquiry ₹10,000 to ₹50,000', status: 'AVAILABLE', description: 'Record small loan enquiries for follow-up. No finance API integration.', requiredDocuments: ['Identity proof', 'Income proof if available'], feeNote: 'Enquiry tracking only', processingTime: 'Manual follow-up', externalUrl: '/dashboard/agent/loans' },
      { name: 'Education Loan Assistance', status: 'COMING_SOON', description: 'Education loan assistance planned.', requiredDocuments: ['Admission proof', 'Income proof'], feeNote: 'Expected fee will be added', processingTime: 'Coming soon' },
      { name: 'Business Loan Assistance', status: 'COMING_SOON', description: 'Business loan assistance planned.', requiredDocuments: ['Business details', 'KYC documents'], feeNote: 'Expected fee will be added', processingTime: 'Coming soon' },
    ],
  },
  {
    name: 'Utility Bills',
    description: 'Utility bill and recharge support placeholders.',
    services: [
      { name: 'Electricity Bill', status: 'EXTERNAL', description: 'Official link will be added later.', requiredDocuments: ['Consumer number'], feeNote: 'Official amount applies', processingTime: 'As per official portal' },
      { name: 'Water Bill', status: 'EXTERNAL', description: 'Official link will be added later.', requiredDocuments: ['Consumer number'], feeNote: 'Official amount applies', processingTime: 'As per official portal' },
      { name: 'Mobile/DTH Recharge', status: 'COMING_SOON', description: 'Recharge support is not integrated now.', requiredDocuments: ['Mobile/DTH number'], feeNote: 'Coming soon', processingTime: 'Coming soon' },
    ],
  },
  {
    name: 'Documents / DigiLocker',
    description: 'Manual document folder and document preparation tools.',
    services: [
      { name: 'DigiLocker Documents', status: 'AVAILABLE', description: 'Manual secure document folder. Real DigiLocker API later.', requiredDocuments: ['Customer permission'], feeNote: 'Manual folder only', processingTime: 'Immediate manual upload', externalUrl: '/dashboard/agent/digilocker' },
      { name: 'Customer Document Folder', status: 'AVAILABLE', description: 'Store customer-shared reusable documents securely.', requiredDocuments: ['Customer permission'], feeNote: 'Manual folder only', processingTime: 'Immediate manual upload', externalUrl: '/dashboard/agent/digilocker' },
      { name: 'Photo/Signature Documents', status: 'AVAILABLE', description: 'Use utility tools to prepare photo/signature documents.', requiredDocuments: ['Photo or image file'], feeNote: 'Utility tool only', processingTime: 'Immediate', externalUrl: '/dashboard/agent/tools' },
    ],
  },
  {
    name: 'Tax Services',
    description: 'Tax and PAN related assistance placeholders.',
    services: [
      { name: 'PAN Services', status: 'EXTERNAL', description: 'Official link will be added later.', requiredDocuments: ['Identity proof', 'Address proof'], feeNote: 'Official fee applies', processingTime: 'As per official portal' },
      { name: 'Income Tax Filing', status: 'COMING_SOON', description: 'Income tax filing assistance planned.', requiredDocuments: ['PAN', 'Income details', 'Form 16 if available'], feeNote: 'Expected fee will be added', processingTime: 'Coming soon' },
    ],
  },
  {
    name: 'Other Online Services',
    description: 'Additional services can be enabled later through admin configuration.',
    services: [
      { name: 'Agreement Drafting', status: 'COMING_SOON', description: 'Agreement drafting assistance planned.', requiredDocuments: ['Party details', 'Property/details'], feeNote: 'Expected fee will be added', processingTime: 'Coming soon' },
      { name: 'Police Verification', status: 'COMING_SOON', description: 'Police verification assistance planned.', requiredDocuments: ['Identity proof', 'Address proof'], feeNote: 'Expected fee will be added', processingTime: 'Coming soon' },
    ],
  },
];

export async function getServiceDirectoryCategories() {
  const activeServices = await prisma.service.findMany({
    where: { isActive: true },
    select: { id: true, code: true, name: true },
  });
  const serviceByCode = new Map(activeServices.map((service) => [service.code, service]));

  return SERVICE_DIRECTORY_CATEGORIES.map((category) => {
    const services = category.services.map((service) => ({
      ...service,
      linkedService: service.internalServiceCode ? serviceByCode.get(service.internalServiceCode) ?? null : null,
    }));

    return {
      name: category.name,
      description: category.description,
      services,
      availableCount: services.filter((service) => service.status === 'AVAILABLE' && (service.linkedService || service.externalUrl)).length,
      comingSoonCount: services.filter((service) => service.status === 'COMING_SOON').length,
      externalCount: services.filter((service) => service.status === 'EXTERNAL').length,
    };
  });
}
