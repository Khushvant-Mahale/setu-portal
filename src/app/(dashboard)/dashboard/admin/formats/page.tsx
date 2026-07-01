import { redirect } from 'next/navigation';
import { getAllFormats } from '@/lib/formats';
import { getCurrentUser } from '@/lib/auth';
import { AdminFormatsView } from '@/components/dashboard/admin/admin-formats-view';

export default async function AdminFormatsPage() {
  const user = await getCurrentUser();
  if (!user || user.role !== 'ADMIN') {
    redirect('/login');
  }

  const formats = await getAllFormats();

  const serializedFormats = formats.map(fmt => ({
    id: fmt.id,
    title: fmt.title,
    description: fmt.description,
    header: fmt.header,
    templateText: fmt.templateText,
    fields: typeof fmt.fields === 'string' ? JSON.parse(fmt.fields) : fmt.fields,
    stampSpacing: fmt.stampSpacing,
    isActive: fmt.isActive
  }));

  return (
    <div className="space-y-4">
      <AdminFormatsView formats={serializedFormats} />
    </div>
  );
}
