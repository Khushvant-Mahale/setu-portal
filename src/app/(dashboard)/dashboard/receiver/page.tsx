import { redirect } from 'next/navigation';

export default function ReceiverRedirectPage() {
  redirect('/dashboard/processor/unassigned');
}
