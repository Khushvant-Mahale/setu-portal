import { redirect } from 'next/navigation';

export default function SenderRedirectPage() {
  redirect('/dashboard/agent');
}
