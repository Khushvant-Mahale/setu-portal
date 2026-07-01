import { prisma } from '@/lib/prisma';

export type FormatField = {
  key: string;
  label: string;
  type: 'text' | 'number' | 'date';
  placeholder?: string;
  defaultValue?: string;
};

const DEFAULT_FORMATS = [
  {
    title: 'Self Declaration / स्वघोषणापत्र',
    description: 'Standard self-declaration form for citizen services, schemes, and certificates.',
    header: 'SELF DECLARATION / स्वयंघोषणापत्र',
    stampSpacing: 50,
    fields: [
      { key: 'fullName', label: 'Full Name / संपूर्ण नाव', type: 'text', placeholder: 'e.g. Ramesh Kumar Patil', defaultValue: 'Ramesh Kumar Patil' },
      { key: 'age', label: 'Age / वय', type: 'number', placeholder: 'e.g. 35', defaultValue: '35' },
      { key: 'relativeName', label: 'Father/Husband Name / वडील/पतीचे नाव', type: 'text', placeholder: 'e.g. Kumar Patil', defaultValue: 'Kumar Patil' },
      { key: 'address', label: 'Full Address / संपूर्ण पत्ता', type: 'text', placeholder: 'e.g. Plot 15, Shiv Nagar, Dhule', defaultValue: 'Plot 15, Shiv Nagar, Dhule' },
      { key: 'purpose', label: 'Purpose / कारणाचे नाव', type: 'text', placeholder: 'e.g. getting Income Certificate', defaultValue: 'getting Income Certificate' },
      { key: 'place', label: 'Place / ठिकाण', type: 'text', placeholder: 'e.g. Dhule', defaultValue: 'Dhule' },
      { key: 'date', label: 'Date / दिनांक', type: 'date', defaultValue: new Date().toISOString().split('T')[0] }
    ],
    templateText: 
      `I, {fullName}, Age {age} years, Son/Daughter/Wife of {relativeName}, residing at {address}, hereby declare that the facts stated in this application for {purpose} are true and correct to the best of my knowledge and belief. \n\nI am fully aware that if any information is found to be false or incorrect, I shall be liable for prosecution and punishment under the Indian Penal Code, 1860, and/or any other relevant laws applicable.`
  },
  {
    title: 'Educational Gap Certificate',
    description: 'Affidavit format for students having gaps in their academic education history.',
    header: 'AFFIDAVIT FOR EDUCATIONAL GAP',
    stampSpacing: 50,
    fields: [
      { key: 'fullName', label: 'Full Name / संपूर्ण नाव', type: 'text', placeholder: 'e.g. Sunita Suresh Patil', defaultValue: 'Sunita Suresh Patil' },
      { key: 'age', label: 'Age / वय', type: 'number', placeholder: 'e.g. 20', defaultValue: '20' },
      { key: 'relativeName', label: 'Father\'s Name / वडिलांचे नाव', type: 'text', placeholder: 'e.g. Suresh Patil', defaultValue: 'Suresh Patil' },
      { key: 'address', label: 'Full Address / पत्ता', type: 'text', placeholder: 'e.g. Flat 3, Raj Residency, Dhule', defaultValue: 'Flat 3, Raj Residency, Dhule' },
      { key: 'lastExam', label: 'Last Passed Exam / शेवटची परीक्षा', type: 'text', placeholder: 'e.g. H.S.C. (12th)', defaultValue: 'H.S.C. (12th)' },
      { key: 'passYear', label: 'Passing Year / उत्तीर्ण वर्ष', type: 'number', placeholder: 'e.g. 2024', defaultValue: '2024' },
      { key: 'instituteName', label: 'Last School/College / शाळा/कॉलेजचे नाव', type: 'text', placeholder: 'e.g. Model Junior College, Dhule', defaultValue: 'Model Junior College, Dhule' },
      { key: 'gapYears', label: 'Gap Years / गॅप वर्षे', type: 'number', placeholder: 'e.g. 1', defaultValue: '1' },
      { key: 'gapFrom', label: 'Gap Start Year / गॅप सुरू वर्ष', type: 'number', placeholder: 'e.g. 2024', defaultValue: '2024' },
      { key: 'gapTo', label: 'Gap End Year / गॅप संपलेले वर्ष', type: 'number', placeholder: 'e.g. 2025', defaultValue: '2025' },
      { key: 'reason', label: 'Reason for Gap / गॅपचे कारण', type: 'text', placeholder: 'e.g. medical treatment / preparation for competitive exams', defaultValue: 'preparation for competitive exams' },
      { key: 'purpose', label: 'Next Course Name / पुढील अभ्यासक्रम', type: 'text', placeholder: 'e.g. B.E. Computer Science', defaultValue: 'B.E. Computer Science' },
      { key: 'place', label: 'Place / ठिकाण', type: 'text', placeholder: 'e.g. Dhule', defaultValue: 'Dhule' },
      { key: 'date', label: 'Date / दिनांक', type: 'date', defaultValue: new Date().toISOString().split('T')[0] }
    ],
    templateText: 
      `I, {fullName}, Age {age} years, Son/Daughter of {relativeName}, residing at {address}, do hereby solemnly affirm and state on oath as under:\n\n` +
      `1. I have passed my {lastExam} examination in the year {passYear} from {instituteName}.\n\n` +
      `2. After passing the said examination, I did not join any school, college, or educational institution due to {reason}.\n\n` +
      `3. Consequently, there is a gap of {gapYears} year(s) in my education, i.e., from {gapFrom} to {gapTo}.\n\n` +
      `4. During this gap period, I was not involved in any illegal activities or criminal offenses, and I was not admitted to any other college or university.\n\n` +
      `5. This affidavit is made to be submitted to the admission committee to secure my admission in {purpose} course.`
  },
  {
    title: 'Income Affidavit / उत्पन्नाचे हमीपत्र',
    description: 'Declaration to certify annual family income from all sources.',
    header: 'DECLARATION OF INCOME',
    stampSpacing: 50,
    fields: [
      { key: 'fullName', label: 'Full Name / संपूर्ण नाव', type: 'text', placeholder: 'e.g. Ananda Sitaram Patil', defaultValue: 'Ananda Sitaram Patil' },
      { key: 'age', label: 'Age / वय', type: 'number', placeholder: 'e.g. 45', defaultValue: '45' },
      { key: 'relativeName', label: 'Father/Husband Name / वडील/पतीचे नाव', type: 'text', placeholder: 'e.g. Sitaram Patil', defaultValue: 'Sitaram Patil' },
      { key: 'address', label: 'Full Address / पत्ता', type: 'text', placeholder: 'e.g. At Post Borkund, Taluka Dhule', defaultValue: 'At Post Borkund, Taluka Dhule' },
      { key: 'incomeSource', label: 'Source of Income / उत्पन्नाचे साधन', type: 'text', placeholder: 'e.g. Agriculture and Labor', defaultValue: 'Agriculture and Labor' },
      { key: 'financialYear', label: 'Financial Year / आर्थिक वर्ष', type: 'text', placeholder: 'e.g. 2025-2026', defaultValue: '2025-2026' },
      { key: 'annualIncome', label: 'Annual Income (Rs.) / वार्षिक उत्पन्न (रुपये)', type: 'number', placeholder: 'e.g. 85000', defaultValue: '85000' },
      { key: 'annualIncomeWords', label: 'Income in Words / उत्पन्नाचे अक्षरी रूप', type: 'text', placeholder: 'e.g. Eighty-Five Thousand', defaultValue: 'Eighty-Five Thousand' },
      { key: 'purpose', label: 'Certificate / कारण', type: 'text', placeholder: 'e.g. securing Tahsildar Income Certificate', defaultValue: 'securing Tahsildar Income Certificate' },
      { key: 'place', label: 'Place / ठिकाण', type: 'text', placeholder: 'e.g. Dhule', defaultValue: 'Dhule' },
      { key: 'date', label: 'Date / दिनांक', type: 'date', defaultValue: new Date().toISOString().split('T')[0] }
    ],
    templateText: 
      `I, {fullName}, Age {age} years, Son/Daughter/Wife of {relativeName}, residing at {address}, do hereby declare on solemn affirmation as under:\n\n` +
      `1. I am the head of my family and my primary source of livelihood is {incomeSource}.\n\n` +
      `2. My family's total annual income from all sources (including agriculture, business, and labor) for the financial year {financialYear} is Rs. {annualIncome}/- (Rupees {annualIncomeWords} only).\n\n` +
      `3. The details of income provided above are true and correct, and no material facts have been concealed or misrepresented.\n\n` +
      `4. I am making this declaration to obtain the Income Certificate for {purpose}.`
  },
  {
    title: 'Address Proof Declaration',
    description: 'Self-declaration to assert permanent or temporary residential address.',
    header: 'SELF DECLARATION OF RESIDENCE',
    stampSpacing: 50,
    fields: [
      { key: 'fullName', label: 'Full Name / संपूर्ण नाव', type: 'text', placeholder: 'e.g. Rahul Devidas Patil', defaultValue: 'Rahul Devidas Patil' },
      { key: 'age', label: 'Age / वय', type: 'number', placeholder: 'e.g. 28', defaultValue: '28' },
      { key: 'relativeName', label: 'Father/Husband Name / वडील/पतीचे नाव', type: 'text', placeholder: 'e.g. Devidas Patil', defaultValue: 'Devidas Patil' },
      { key: 'address', label: 'Full Address / पत्ता', type: 'text', placeholder: 'e.g. Room 4, Ganeshmal, Dhule', defaultValue: 'Room 4, Ganeshmal, Dhule' },
      { key: 'livingYears', label: 'Years of Residence / निवासाची वर्षे', type: 'number', placeholder: 'e.g. 5', defaultValue: '5' },
      { key: 'purpose', label: 'Purpose / कारण', type: 'text', placeholder: 'e.g. issuing a new Ration Card', defaultValue: 'issuing a new Ration Card' },
      { key: 'place', label: 'Place / ठिकाण', type: 'text', placeholder: 'e.g. Dhule', defaultValue: 'Dhule' },
      { key: 'date', label: 'Date / दिनांक', type: 'date', defaultValue: new Date().toISOString().split('T')[0] }
    ],
    templateText: 
      `I, {fullName}, Age {age} years, Son/Daughter/Wife of {relativeName}, residing at {address}, do hereby solemnly declare that:\n\n` +
      `1. I am a permanent resident of the address mentioned above and have been living here for the past {livingYears} year(s).\n\n` +
      `2. The documents attached (Aadhaar Card, Voter ID, or Utility Bills) are valid, belong to me, and serve as proof of my residence.\n\n` +
      `3. This affidavit is executed for the purpose of submitting it as a valid address proof for {purpose}.`
  }
];

async function seedFormatsIfEmpty() {
  const count = await prisma.documentFormat.count();
  if (count === 0) {
    for (const f of DEFAULT_FORMATS) {
      await prisma.documentFormat.create({
        data: {
          title: f.title,
          description: f.description,
          header: f.header,
          templateText: f.templateText,
          fields: f.fields,
          stampSpacing: f.stampSpacing,
          isActive: true
        }
      });
    }
  }
}

export async function getActiveFormats() {
  await seedFormatsIfEmpty();
  return prisma.documentFormat.findMany({
    where: { isActive: true },
    orderBy: { createdAt: 'asc' }
  });
}

export async function getAllFormats() {
  await seedFormatsIfEmpty();
  return prisma.documentFormat.findMany({
    orderBy: { createdAt: 'desc' }
  });
}

export async function createFormat(data: {
  title: string;
  description: string;
  header: string;
  templateText: string;
  fields: FormatField[];
  stampSpacing: number;
}) {
  return prisma.documentFormat.create({
    data: {
      title: data.title,
      description: data.description,
      header: data.header,
      templateText: data.templateText,
      fields: data.fields,
      stampSpacing: data.stampSpacing,
      isActive: true
    }
  });
}

export async function updateFormat(
  id: string,
  data: {
    title: string;
    description: string;
    header: string;
    templateText: string;
    fields: FormatField[];
    stampSpacing: number;
  }
) {
  return prisma.documentFormat.update({
    where: { id },
    data: {
      title: data.title,
      description: data.description,
      header: data.header,
      templateText: data.templateText,
      fields: data.fields,
      stampSpacing: data.stampSpacing
    }
  });
}

export async function deleteFormat(id: string) {
  return prisma.documentFormat.delete({
    where: { id }
  });
}

export async function toggleFormatActive(id: string, isActive: boolean) {
  return prisma.documentFormat.update({
    where: { id },
    data: { isActive }
  });
}
