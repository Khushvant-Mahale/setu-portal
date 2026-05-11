import 'server-only';

type TwoFactorApiResponse = {
  Status?: string;
  Details?: string;
};

type TwoFactorResult<T> =
  | {
      ok: true;
      data: T;
    }
  | {
      ok: false;
      status: number;
      error: string;
    };

const TWO_FACTOR_BASE_URL = 'https://2factor.in/API/V1';
const DEFAULT_TEMPLATE_NAME = 'setu_otp';

function getTwoFactorConfig() {
  const apiKey = process.env.TWOFACTOR_API_KEY;
  const templateName = process.env.TWOFACTOR_TEMPLATE_NAME ?? DEFAULT_TEMPLATE_NAME;

  if (!apiKey) {
    return null;
  }

  return {
    apiKey,
    templateName,
  };
}

async function readApiResponse(response: Response): Promise<TwoFactorApiResponse> {
  try {
    return (await response.json()) as TwoFactorApiResponse;
  } catch {
    return {};
  }
}

export async function sendRegistrationOtp(phone: string): Promise<TwoFactorResult<{ sessionId: string }>> {
  const config = getTwoFactorConfig();
  if (!config) {
    return { ok: false, status: 500, error: 'OTP service is not configured. Add TWOFACTOR_API_KEY to continue.' };
  }

  const url = `${TWO_FACTOR_BASE_URL}/${config.apiKey}/SMS/${phone}/AUTOGEN/${config.templateName}`;

  try {
    const response = await fetch(url, {
      cache: 'no-store',
    });
    const data = await readApiResponse(response);

    if (!response.ok || data.Status !== 'Success' || !data.Details) {
      return {
        ok: false,
        status: 502,
        error: data.Details || 'Unable to send OTP right now. Please try again.',
      };
    }

    return {
      ok: true,
      data: {
        sessionId: data.Details,
      },
    };
  } catch {
    return {
      ok: false,
      status: 502,
      error: 'Unable to reach the OTP service right now. Please try again.',
    };
  }
}

export async function verifyRegistrationOtp(sessionId: string, otp: string): Promise<TwoFactorResult<null>> {
  const config = getTwoFactorConfig();
  if (!config) {
    return { ok: false, status: 500, error: 'OTP service is not configured. Add TWOFACTOR_API_KEY to continue.' };
  }

  const url = `${TWO_FACTOR_BASE_URL}/${config.apiKey}/SMS/VERIFY/${sessionId}/${otp}`;

  try {
    const response = await fetch(url, {
      cache: 'no-store',
    });
    const data = await readApiResponse(response);

    if (!response.ok || data.Status !== 'Success') {
      return {
        ok: false,
        status: 400,
        error: data.Details || 'Invalid OTP. Please check the code and try again.',
      };
    }

    return {
      ok: true,
      data: null,
    };
  } catch {
    return {
      ok: false,
      status: 502,
      error: 'Unable to verify the OTP right now. Please try again.',
    };
  }
}
