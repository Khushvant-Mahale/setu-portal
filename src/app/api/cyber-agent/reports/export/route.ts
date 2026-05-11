import { NextResponse } from 'next/server';
import { getCurrentUser } from '@/lib/auth';
import { APPLICATION_DISPLAY_STATE_LABELS, type ApplicationDisplayState } from '@/lib/application-status';
import { getCyberAgentReportExportRows } from '@/lib/cyber-agent';

function csvCell(value: string | number | null | undefined) {
  const text = String(value ?? '');
  return `"${text.replace(/"/g, '""')}"`;
}

function getParam(url: URL, key: string) {
  const value = url.searchParams.get(key)?.trim();
  return value || undefined;
}

export async function GET(request: Request) {
  const user = await getCurrentUser();

  if (!user || user.role !== 'CYBER_AGENT') {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  const url = new URL(request.url);
  const rows = await getCyberAgentReportExportRows(user.id, {
    status: getParam(url, 'status'),
    serviceId: getParam(url, 'serviceId'),
    dateFrom: getParam(url, 'dateFrom'),
    dateTo: getParam(url, 'dateTo'),
  });

  const headers = [
    'Application No',
    'Customer Name',
    'Customer Mobile',
    'Service',
    'State',
    'Created At',
    'Completed At',
    'Amount Charged',
    'Amount Paid',
    'Pending Amount',
    'Payment Status',
  ];

  const csv = [
    headers.map(csvCell).join(','),
    ...rows.map((row) =>
      [
        row.applicationNo,
        row.customerName,
        row.customerMobile,
        row.service,
        APPLICATION_DISPLAY_STATE_LABELS[row.state as ApplicationDisplayState] ?? row.state,
        row.createdAt,
        row.completedAt,
        row.amountCharged,
        row.amountPaid,
        row.pendingAmount,
        row.paymentStatus,
      ]
        .map(csvCell)
        .join(','),
    ),
  ].join('\n');

  return new NextResponse(csv, {
    status: 200,
    headers: {
      'Content-Type': 'text/csv; charset=utf-8',
      'Content-Disposition': 'attachment; filename="agent-digital-register.csv"',
    },
  });
}
