import { NextResponse } from 'next/server';
import { getCurrentUser } from '@/lib/auth';
import { markWalletRechargeFailed, markWalletRechargeSuccess, verifyRazorpaySignature } from '@/lib/agent-wallet';
import { prisma } from '@/lib/prisma';

export async function POST(request: Request) {
  const user = await getCurrentUser();

  if (!user || user.role !== 'CYBER_AGENT') {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  const body = (await request.json().catch(() => null)) as {
    razorpay_order_id?: string;
    razorpay_payment_id?: string;
    razorpay_signature?: string;
  } | null;

  const orderId = body?.razorpay_order_id?.trim();
  const paymentId = body?.razorpay_payment_id?.trim();
  const signature = body?.razorpay_signature?.trim();

  if (!orderId || !paymentId || !signature) {
    return NextResponse.json({ error: 'Missing Razorpay verification fields.' }, { status: 400 });
  }

  const pendingTransaction = await prisma.walletTransaction.findUnique({
    where: {
      razorpayOrderId: orderId,
    },
    select: {
      agentId: true,
    },
  });

  if (!pendingTransaction || pendingTransaction.agentId !== user.id) {
    return NextResponse.json({ error: 'Wallet recharge order not found.' }, { status: 404 });
  }

  const isValidSignature = verifyRazorpaySignature(orderId, paymentId, signature);

  if (!isValidSignature) {
    await markWalletRechargeFailed(orderId, 'Invalid Razorpay payment signature.', paymentId).catch(() => null);
    return NextResponse.json({ error: 'Payment verification failed.' }, { status: 400 });
  }

  const transaction = await markWalletRechargeSuccess(orderId, paymentId, signature);

  return NextResponse.json({
    ok: true,
    transactionId: transaction.id,
    status: transaction.status,
  });
}
