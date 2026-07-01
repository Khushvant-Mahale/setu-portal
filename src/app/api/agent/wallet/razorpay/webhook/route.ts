import { NextResponse } from 'next/server';
import { markWalletRechargeFailed, markWalletRechargeSuccess, verifyRazorpayWebhookSignature } from '@/lib/agent-wallet';

type RazorpayWebhookPayload = {
  event?: string;
  payload?: {
    payment?: {
      entity?: {
        id?: string;
        order_id?: string;
        error_description?: string;
      };
    };
    order?: {
      entity?: {
        id?: string;
      };
    };
  };
};

export async function POST(request: Request) {
  const rawBody = await request.text();
  const signature = request.headers.get('x-razorpay-signature') ?? '';

  if (!signature) {
    return NextResponse.json({ error: 'Missing webhook signature.' }, { status: 400 });
  }

  const isValidSignature = verifyRazorpayWebhookSignature(rawBody, signature);

  if (!isValidSignature) {
    return NextResponse.json({ error: 'Invalid webhook signature.' }, { status: 400 });
  }

  let event: RazorpayWebhookPayload;
  try {
    event = JSON.parse(rawBody) as RazorpayWebhookPayload;
  } catch {
    return NextResponse.json({ error: 'Invalid webhook payload.' }, { status: 400 });
  }
  const payment = event.payload?.payment?.entity;
  const order = event.payload?.order?.entity;
  const orderId = payment?.order_id ?? order?.id;
  const paymentId = payment?.id;

  if (!orderId) {
    return NextResponse.json({ ok: true, ignored: true });
  }

  if ((event.event === 'payment.captured' || event.event === 'order.paid') && paymentId) {
    await markWalletRechargeSuccess(orderId, paymentId);
    return NextResponse.json({ ok: true });
  }

  if (event.event === 'payment.failed') {
    await markWalletRechargeFailed(orderId, payment?.error_description ?? 'Razorpay wallet recharge failed.', paymentId);
    return NextResponse.json({ ok: true });
  }

  return NextResponse.json({ ok: true, ignored: true });
}
