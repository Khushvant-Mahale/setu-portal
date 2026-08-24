import { Prisma } from '@prisma/client';
import { NextResponse } from 'next/server';
import { registerUser } from '@/lib/auth';
// import { verifyRegistrationOtp } from '@/lib/twofactor';

export async function POST(request: Request) {
  try {
    const body = (await request.json()) as {
      name?: string;
      phone?: string;
      email?: string;
      password?: string;
      confirmPassword?: string;
      role?: string;
      dob?: string;
      district?: string;
      taluka?: string;
      villageTown?: string;
      mahaOnlineId?: string;
      cscId?: string;
      termsAccepted?: boolean;
    };

    const result = await registerUser({
      name: body.name ?? '',
      phone: body.phone ?? '',
      email: body.email ?? '',
      password: body.password ?? '',
      confirmPassword: body.confirmPassword ?? '',
      role: body.role,
      dob: body.dob,
      district: body.district,
      taluka: body.taluka,
      villageTown: body.villageTown,
      mahaOnlineId: body.mahaOnlineId,
      cscId: body.cscId,
      termsAccepted: body.termsAccepted,
    });

    if (!result.ok) {
      return NextResponse.json({ error: result.error }, { status: result.status });
    }

    return NextResponse.json(
      {
        message: 'Registration successful. You can log in now.',
        user: result.data.user,
      },
      { status: result.status },
    );
  } catch (error) {
    const errorMessage = error instanceof Error ? error.message : '';

    if (error instanceof Prisma.PrismaClientKnownRequestError && error.code === 'P2002') {
      return NextResponse.json({ error: 'An account with these details already exists.' }, { status: 409 });
    }

    if (error instanceof Prisma.PrismaClientInitializationError || errorMessage.includes("Can't reach database server")) {
      return NextResponse.json(
        {
          error: 'Database server is unreachable. Make sure PostgreSQL is running on localhost:5432 and DATABASE_URL is correct.',
        },
        { status: 500 },
      );
    }

    if (error instanceof Prisma.PrismaClientValidationError) {
      return NextResponse.json(
        {
          error: 'Database schema is not in sync. Run Prisma migrations and retry.',
        },
        { status: 500 },
      );
    }

    return NextResponse.json({ error: 'Unable to complete registration right now.' }, { status: 500 });
  }
}
