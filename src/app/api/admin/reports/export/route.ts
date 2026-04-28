import { NextRequest } from 'next/server';
import { getAdminReportExportRows } from '@/lib/admin';
import { getCurrentUser } from '@/lib/auth';

const CSV_HEADERS = [
  'Application No',
  'Applicant Name',
  'Applicant Mobile',
  'Submitted By',
  'Assigned Processor',
  'Service',
  'State',
  'Created At',
  'Submitted At',
  'Completed At',
];

function escapeCsvCell(value: string | number | null | undefined) {
  const normalizedValue = value === null || value === undefined ? '' : String(value);
  const escapedValue = normalizedValue.replace(/"/g, '""');

  return /[",\n\r]/.test(escapedValue) ? `"${escapedValue}"` : escapedValue;
}

export async function GET(request: NextRequest) {
  const user = await getCurrentUser();

  if (!user) {
    return new Response('Unauthorized', { status: 401 });
  }

  if (user.role !== 'ADMIN') {
    return new Response('Forbidden', { status: 403 });
  }

  const searchParams = request.nextUrl.searchParams;
  const rows = await getAdminReportExportRows({
    serviceId: searchParams.get('serviceId')?.trim() ?? '',
    submittedById: searchParams.get('submittedById')?.trim() ?? '',
    assignedProcessorId: searchParams.get('assignedProcessorId')?.trim() ?? '',
    displayState: searchParams.get('displayState')?.trim() ?? '',
    dateFrom: searchParams.get('dateFrom')?.trim() ?? '',
    dateTo: searchParams.get('dateTo')?.trim() ?? '',
  });

  const csvRows = [
    CSV_HEADERS.map(escapeCsvCell).join(','),
    ...rows.map((row) =>
      [
        row.applicationNo,
        row.applicantName,
        row.applicantMobile,
        row.submittedBy,
        row.assignedProcessor,
        row.service,
        row.state,
        row.createdAt,
        row.submittedAt,
        row.completedAt,
      ]
        .map(escapeCsvCell)
        .join(','),
    ),
  ];

  return new Response(csvRows.join('\n'), {
    headers: {
      'Content-Disposition': `attachment; filename="setu-admin-report-${new Date().toISOString().slice(0, 10)}.csv"`,
      'Content-Type': 'text/csv; charset=utf-8',
    },
  });
}
