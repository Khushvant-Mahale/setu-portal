import { Prisma } from '@prisma/client';
import { NextResponse } from 'next/server';
import { getSessionCookieConfig, loginUser } from '@/lib/auth';

export async function POST(request: Request) {
  try {
    const body = (await request.json()) as {
      phone?: string;
      password?: string;
    };

    const result = await loginUser({
      phone: body.phone ?? '',
      password: body.password ?? '',
    });

    if (!result.ok) {
      return NextResponse.json({ error: result.error }, { status: result.status });
    }

    const response = NextResponse.json(
      {
        message: 'Login successful.',
        user: result.data.user,
        redirectTo: result.data.redirectTo,
      },
      { status: result.status },
    );

    response.cookies.set(getSessionCookieConfig(result.data.token));

    return response;
  } catch (error) {
    const errorMessage = error instanceof Error ? error.message : '';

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

    return NextResponse.json({ error: 'Unable to log in right now.' }, { status: 500 });
  }
}
