import { getCurrentUser } from '@/lib/auth';
import { getAgentCustomerOptions } from '@/lib/cyber-agent';
import { NextResponse } from 'next/server';

export async function GET() {
  try {
    const user = await getCurrentUser();
    if (!user || user.role !== 'CYBER_AGENT') {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const customers = await getAgentCustomerOptions(user.id);
    return NextResponse.json({ success: true, data: customers });
  } catch (error) {
    console.error('Failed to fetch agent customers:', error);
    return NextResponse.json({ error: 'Failed to fetch customers' }, { status: 500 });
  }
}
