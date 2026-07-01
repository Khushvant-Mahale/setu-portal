import { redirect } from 'next/navigation';
import { ReadyFormatsTool } from '@/components/dashboard/agent/ready-formats-tool';
import { getCurrentUser } from '@/lib/auth';
import { getActiveFormats } from '@/lib/formats';

export default async function ReadyFormatsPage() {
  const user = await getCurrentUser();
  if (!user || user.role !== 'CYBER_AGENT') {
    redirect('/login');
  }

  const formats = await getActiveFormats();

  // Convert Json fields to pure array of FormatField objects for props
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
      <ReadyFormatsTool formats={serializedFormats} />
    </div>
  );
}
