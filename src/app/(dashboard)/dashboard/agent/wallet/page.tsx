import Link from 'next/link';
import { WalletCards, ArrowLeft } from 'lucide-react';

export default async function CyberAgentWalletPage() {
  return (
    <section className="mx-auto max-w-2xl py-12 text-center space-y-6">
      <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-2xl bg-amber-100 text-amber-700 shadow-sm">
        <WalletCards className="h-8 w-8" />
      </div>

      <div className="space-y-2">
        <h3 className="text-2xl font-bold text-slate-900">Wallet System Disabled</h3>
        <p className="text-sm text-slate-600 max-w-md mx-auto">
          The internal wallet recharge system is currently turned off in Setu Portal. Applications can be created and processed directly without wallet balance deductions.
        </p>
      </div>

      <div className="pt-4">
        <Link
          href="/dashboard/agent"
          className="inline-flex items-center gap-2 rounded-xl bg-blue-600 px-5 py-3 text-sm font-bold text-white shadow-sm hover:bg-blue-700 transition"
        >
          <ArrowLeft className="h-4 w-4" />
          <span>Return to Dashboard Overview</span>
        </Link>
      </div>
    </section>
  );
}
