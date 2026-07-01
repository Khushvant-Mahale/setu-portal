import { NextResponse } from 'next/server';
import { getCurrentUser } from '@/lib/auth';
import { createRazorpayWalletOrder, getRazorpayWalletPublicKey, isRazorpayWalletConfigured, normalizeRechargeAmount } from '@/lib/agent-wallet';
import { prisma } from '@/lib/prisma';

export async function POST(request: Request) {
  const user = await getCurrentUser();

  if (!user || user.role !== 'CYBER_AGENT') {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  const body = (await request.json().catch(() => null)) as { amount?: number | string } | null;
  const amount = normalizeRechargeAmount(body?.amount);

  if (!amount) {
    return NextResponse.json({ error: 'Minimum wallet recharge amount is ₹100.' }, { status: 400 });
  }

  if (process.env.NODE_ENV === 'development' && !isRazorpayWalletConfigured()) {
    const wallet = await prisma.agentWallet.upsert({
      where: { agentId: user.id },
      update: {},
      create: { agentId: user.id },
    });

    await prisma.$transaction(async (tx) => {
      await tx.walletTransaction.create({
        data: {
          walletId: wallet.id,
          agentId: user.id,
          type: 'CREDIT',
          source: 'RAZORPAY_RECHARGE',
          amount: amount,
          status: 'SUCCESS',
          description: 'Mock wallet recharge (Razorpay credentials not set).',
          razorpayOrderId: `mock_order_${Date.now()}`,
          razorpayPaymentId: `mock_pay_${Date.now()}`,
        },
      });

      await tx.agentWallet.update({
        where: { id: wallet.id },
        data: {
          balance: { increment: amount },
        },
      });
    });

    return NextResponse.json({ isMock: true });
  }

  if (!isRazorpayWalletConfigured()) {
    return NextResponse.json(
      { error: 'Razorpay wallet recharge is not configured for this environment.' },
      { status: 500 },
    );
  }

  try {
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
  } catch (error) {
    const message = error instanceof Error ? error.message : 'Unable to create Razorpay order.';
    return NextResponse.json({ error: message }, { status: 502 });
  }
}
