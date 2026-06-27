import { NextResponse } from 'next/server';
import { getCurrentUser } from '@/lib/auth';
import { createRazorpayWalletOrder, getRazorpayWalletPublicKey, isRazorpayWalletConfigured, normalizeRechargeAmount } from '@/lib/agent-wallet';

export async function POST(request: Request) {
  const user = await getCurrentUser();

  if (!user || user.role !== 'CYBER_AGENT') {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  if (!isRazorpayWalletConfigured()) {
    return NextResponse.json({ error: 'Online wallet recharge is not configured yet.' }, { status: 503 });
  }

  const body = (await request.json().catch(() => null)) as { amount?: number | string } | null;
  const amount = normalizeRechargeAmount(body?.amount);

  if (!amount) {
    return NextResponse.json({ error: 'Minimum wallet recharge amount is ₹100.' }, { status: 400 });
  }

  const { order, transaction } = await createRazorpayWalletOrder(user.id, amount);

  return NextResponse.json({
    orderId: order.id,
    amount: order.amount,
    currency: order.currency,
    transactionId: transaction.id,
    keyId: getRazorpayWalletPublicKey(),
    prefill: {
      name: user.name,
      email: user.email,
      contact: user.phone,
    },
  });
}
