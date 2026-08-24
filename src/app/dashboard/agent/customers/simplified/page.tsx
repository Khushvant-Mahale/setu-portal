import { redirect } from 'next/navigation';
import { getCurrentUser } from '@/lib/auth';
import { getAgentCustomers } from '@/lib/cyber-agent';
import { SimplifiedCustomerList } from '@/components/dashboard/agent/simplified-customer-list';

export const dynamic = 'force-dynamic';

export default async function SimplifiedCustomersPage() {
  const user = await getCurrentUser();

  if (!user || (user.role !== 'CYBER_AGENT' && user.role !== 'ADMIN')) {
    redirect('/login');
  }

  // Fetch all customers for this agent (or all if admin)
  const agentId = user.role === 'ADMIN' ? null : user.id;
  const data = await getAgentCustomers(agentId, {});

  return (
    <SimplifiedCustomerList
      initialCustomers={data.customers}
      agentName={user.name}
      agentPhone={user.role === 'ADMIN' ? null : (user.phone ?? null)}
    />
  );
}
