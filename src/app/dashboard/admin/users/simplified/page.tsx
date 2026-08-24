import { redirect } from 'next/navigation';
import { getCurrentUser } from '@/lib/auth';
import { getAdminUsers } from '@/lib/admin';
import { SimplifiedUserList } from '@/components/dashboard/admin/simplified-user-list';

export const dynamic = 'force-dynamic';

export default async function SimplifiedUsersPage() {
  const user = await getCurrentUser();

  if (!user || user.role !== 'ADMIN') {
    redirect('/login');
  }

  // Fetch all internal users
  const users = await getAdminUsers({});

  return (
    <SimplifiedUserList
      initialUsers={users}
      adminName={user.name}
    />
  );
}
