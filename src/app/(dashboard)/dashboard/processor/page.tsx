import { redirect } from 'next/navigation';

export default function ProcessorDashboardPage() {
  redirect('/dashboard/processor/unassigned');
}