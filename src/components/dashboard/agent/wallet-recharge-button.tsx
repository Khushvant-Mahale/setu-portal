'use client';

import { useState } from 'react';

type WalletRechargeButtonProps = {
  disabled?: boolean;
};

type RazorpayOrderPayload = {
  orderId: string;
  amount: number;
  currency: string;
  keyId: string;
  prefill?: {
    name?: string | null;
    email?: string | null;
    contact?: string | null;
  };
};

type RazorpaySuccessResponse = {
  razorpay_payment_id: string;
  razorpay_order_id: string;
  razorpay_signature: string;
};

type RazorpayOptions = {
  key: string;
  amount: number;
  currency: string;
  name: string;
  description: string;
  order_id: string;
  prefill?: RazorpayOrderPayload['prefill'];
  theme: {
    color: string;
  };
  handler: (response: RazorpaySuccessResponse) => void;
  modal: {
    ondismiss: () => void;
  };
};

declare global {
  interface Window {
    Razorpay?: new (options: RazorpayOptions) => {
      open: () => void;
    };
  }
}

function loadRazorpayCheckoutScript() {
  return new Promise<boolean>((resolve) => {
    if (window.Razorpay) {
      resolve(true);
      return;
    }

    const script = document.createElement('script');
    script.src = 'https://checkout.razorpay.com/v1/checkout.js';
    script.async = true;
    script.onload = () => resolve(true);
    script.onerror = () => resolve(false);
    document.body.appendChild(script);
  });
}

function isRazorpayOrderPayload(payload: unknown): payload is RazorpayOrderPayload {
  return typeof payload === 'object' && payload !== null && 'orderId' in payload && 'amount' in payload && 'currency' in payload && 'keyId' in payload;
}

export function WalletRechargeButton({ disabled }: WalletRechargeButtonProps) {
  const [amount, setAmount] = useState('500');
  const [isProcessing, setIsProcessing] = useState(false);
  const [message, setMessage] = useState<string | null>(null);

  async function startRecharge() {
    setMessage(null);
    const amountValue = Number(amount);

    if (!Number.isFinite(amountValue) || amountValue < 100) {
      setMessage('Minimum wallet recharge amount is Rs. 100.');
      return;
    }

    setIsProcessing(true);

    try {
      const scriptLoaded = await loadRazorpayCheckoutScript();

      if (!scriptLoaded || !window.Razorpay) {
        throw new Error('Unable to load Razorpay Checkout. Please check internet connection.');
      }

      const orderResponse = await fetch('/api/agent/wallet/razorpay/create-order', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          amount: amountValue,
        }),
      });

      const orderPayload = (await orderResponse.json()) as RazorpayOrderPayload | { isMock?: boolean } | { error?: string };

      if (!orderResponse.ok) {
        throw new Error(('error' in orderPayload && orderPayload.error) || 'Unable to create wallet recharge order.');
      }

      if ('isMock' in orderPayload && orderPayload.isMock) {
        setMessage('Mock wallet recharge successful. Refreshing balance...');
        window.location.reload();
        return;
      }

      if (!isRazorpayOrderPayload(orderPayload)) {
        throw new Error('Unable to create wallet recharge order.');
      }

      const checkout = new window.Razorpay({
        key: orderPayload.keyId,
        amount: orderPayload.amount,
        currency: orderPayload.currency,
        name: 'Setu Portal',
        description: 'Cyber Agent wallet recharge',
        order_id: orderPayload.orderId,
        prefill: orderPayload.prefill,
        theme: {
          color: '#0b3b82',
        },
        modal: {
          ondismiss: () => {
            setIsProcessing(false);
            setMessage('Recharge window closed before payment completion.');
          },
        },
        handler: async (response) => {
          const verifyResponse = await fetch('/api/agent/wallet/razorpay/verify', {
            method: 'POST',
            headers: {
              'Content-Type': 'application/json',
            },
            body: JSON.stringify(response),
          });

          const verifyPayload = (await verifyResponse.json()) as { error?: string };

          if (!verifyResponse.ok) {
            throw new Error(verifyPayload.error ?? 'Wallet recharge verification failed.');
          }

          setMessage('Wallet recharge successful. Refreshing balance...');
          window.location.reload();
        },
      });

      checkout.open();
    } catch (error) {
      setIsProcessing(false);
      setMessage(error instanceof Error ? error.message : 'Unable to start wallet recharge.');
    }
  }

  return (
    <div className="rounded-2xl border border-slate-200 bg-white p-5">
      <p className="text-xs font-semibold uppercase tracking-[0.14em] text-[#0b3b82]">Add Money</p>
      <h4 className="mt-2 text-xl font-semibold text-slate-950">Recharge wallet through Razorpay</h4>
      <p className="mt-2 text-sm text-slate-600">Recharge your Cyber Agent wallet. Application fees are deducted from this balance during submission.</p>
      <div className="mt-4 flex flex-col gap-3 sm:flex-row">
        <label className="min-w-0 flex-1 text-xs font-semibold uppercase tracking-[0.08em] text-slate-700">
          Amount
          <input
            value={amount}
            onChange={(event) => setAmount(event.target.value)}
            type="number"
            min="100"
            step="1"
            className="mt-1.5 w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 outline-none focus:border-[#0b3b82] focus:ring-2 focus:ring-blue-100"
          />
        </label>
        <div className="flex items-end">
          <button
            type="button"
            onClick={startRecharge}
            disabled={disabled || isProcessing}
            className="rounded-lg bg-[#0b3b82] px-5 py-2.5 text-sm font-semibold !text-white transition hover:bg-[#0d4a9b] disabled:cursor-not-allowed disabled:bg-slate-300 disabled:text-slate-600"
          >
            {isProcessing ? 'Opening Razorpay...' : 'Add Money'}
          </button>
        </div>
      </div>
      {message ? <p className="mt-3 rounded-lg border border-amber-200 bg-amber-50 px-3 py-2 text-xs text-amber-900">{message}</p> : null}
    </div>
  );
}
