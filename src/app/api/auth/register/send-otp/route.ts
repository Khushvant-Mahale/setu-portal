import { NextResponse } from 'next/server';
import { ensureRegistrationAvailable, type RegisterPayload, validateRegistrationOtpPayload } from '@/lib/auth';
import { sendRegistrationOtp } from '@/lib/twofactor';

export async function POST(request: Request) {
  try {
    const body = (await request.json()) as RegisterPayload;
    const validation = validateRegistrationOtpPayload({
      phone: body.phone ?? '',
      email: body.email ?? '',
    });

    if (!validation.ok) {
      return NextResponse.json({ error: validation.error }, { status: validation.status });
    }

    const availability = await ensureRegistrationAvailable(
      validation.data.phone,
      validation.data.email ?? `m${validation.data.phone}@setu.local`,
    );
    if (!availability.ok) {
      return NextResponse.json({ error: availability.error }, { status: availability.status });
    }

    const otpResult = await sendRegistrationOtp(validation.data.phone);
    if (!otpResult.ok) {
      return NextResponse.json({ error: otpResult.error }, { status: otpResult.status });
    }

    return NextResponse.json(
      {
        message: `An OTP call has been placed to ${validation.data.phone}. Enter the code to complete registration.`,
        sessionId: otpResult.data.sessionId,
        phone: validation.data.phone,
      },
      { status: 200 },
    );
  } catch {
    return NextResponse.json({ error: 'Unable to send OTP right now.' }, { status: 500 });
  }
}
