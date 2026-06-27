import { redirect } from 'next/navigation';
import { ServiceDirectoryView } from '@/components/dashboard/service-directory-view';
import { getCurrentUser } from '@/lib/auth';
import { getServiceDirectoryCategories } from '@/lib/service-directory';

export default async function UserServiceDirectoryPage() {
  const user = await getCurrentUser();
  if (!user || user.role !== 'USER') {
    redirect('/login');
  }

  const categories = await getServiceDirectoryCategories();

  return <ServiceDirectoryView categories={categories} role="user" />;
}
