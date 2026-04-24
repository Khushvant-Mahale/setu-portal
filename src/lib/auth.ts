import 'server-only';
import { Role } from '@prisma/client';
import bcrypt from 'bcryptjs';
import { cookies } from 'next/headers';
import { prisma } from '@/lib/prisma';
import { ROLE_HOME_PATH } from '@/lib/rbac';
import { AUTH_COOKIE_NAME, decodeAuthToken, encodeAuthToken, SESSION_DURATION_SECONDS, type SessionClaims } from '@/lib/session';

const MIN_PASSWORD_LENGTH = 8;
const REGISTERABLE_ROLES: Role[] = [Role.USER, Role.CYBER_AGENT];

export type AppUser = {
  id: string;
  name: string;
  email: string;
  phone?: string | null;
  role: Role;
};

export type RegisterPayload = {
  name: string;
  phone: string;
  password: string;
  confirmPassword: string;
  role?: string;
};

export type LoginPayload = {
  phone: string;
  password: string;
};

type AuthResult<T> =
  | {
      ok: true;
      status: number;
      data: T;
    }
  | {
      ok: false;
      status: number;
      error: string;
    };

type RegisteredUserResult = {
  user: AppUser;
};

type LoginUserResult = {
  user: AppUser;
  redirectTo: string;
  token: string;
};

function normalizePhone(value?: string) {
  if (!value) {
    return undefined;
  }

  const digits = value.replace(/\D/g, '');

  if (digits.length < 10) {
    return undefined;
  }

  return digits.slice(-10);
}

function generateSystemEmail(phone: string) {
  return `m${phone}@setu.local`;
}

function mapToAppUser(user: { id: string; name: string; email: string; phone?: string | null; role: Role }): AppUser {
  return {
    id: user.id,
    name: user.name,
    email: user.email,
    phone: user.phone,
    role: user.role,
  };
}

function resolveRegisterRole(inputRole?: string) {
  if (!inputRole) {
    return Role.USER;
  }

  if (REGISTERABLE_ROLES.includes(inputRole as Role)) {
    return inputRole as Role;
  }

  return Role.USER;
}

async function issueSessionToken(user: AppUser) {
  const claims: SessionClaims = {
    sub: user.id,
    email: user.email,
    name: user.name,
    role: user.role,
  };

  return encodeAuthToken(claims);
}

export function hasRole(userRole: Role | undefined, allowedRoles: Role[]) {
  return Boolean(userRole && allowedRoles.includes(userRole));
}

export async function hashPassword(password: string) {
  return bcrypt.hash(password, 12);
}

export async function verifyPassword(password: string, passwordHash: string) {
  return bcrypt.compare(password, passwordHash);
}

export async function registerUser(payload: RegisterPayload): Promise<AuthResult<RegisteredUserResult>> {
  const name = payload.name.trim();
  const phone = normalizePhone(payload.phone);
  const password = payload.password;
  const confirmPassword = payload.confirmPassword;
  const role = resolveRegisterRole(payload.role);

  if (!name || name.length < 2) {
    return { ok: false, status: 400, error: 'Name must be at least 2 characters long.' };
  }

  if (!phone) {
    return { ok: false, status: 400, error: 'Enter a valid 10-digit mobile number.' };
  }

  const email = generateSystemEmail(phone);

  if (!password || password.length < MIN_PASSWORD_LENGTH) {
    return { ok: false, status: 400, error: `Password must be at least ${MIN_PASSWORD_LENGTH} characters.` };
  }

  if (password !== confirmPassword) {
    return { ok: false, status: 400, error: 'Password and confirm password do not match.' };
  }

  const duplicateWhere = [{ email }, { phone }];
  const existingUser = await prisma.user.findFirst({
    where: {
      OR: duplicateWhere,
    },
    select: {
      id: true,
      email: true,
      phone: true,
    },
  });

  if (existingUser) {
    if (existingUser.phone === phone) {
      return { ok: false, status: 409, error: 'An account with this mobile number already exists.' };
    }

    return { ok: false, status: 409, error: 'User already exists.' };
  }

  const passwordHash = await hashPassword(password);
  const createdUser = await prisma.user.create({
    data: {
      name,
      email,
      phone,
      role,
      passwordHash,
    },
    select: {
      id: true,
      name: true,
      email: true,
      phone: true,
      role: true,
    },
  });

  return {
    ok: true,
    status: 201,
    data: {
      user: mapToAppUser(createdUser),
    },
  };
}

export async function loginUser(payload: LoginPayload): Promise<AuthResult<LoginUserResult>> {
  const phone = normalizePhone(payload.phone);
  const password = payload.password;

  if (!phone || !password) {
    return { ok: false, status: 400, error: 'Mobile number and password are required.' };
  }

  const user = await prisma.user.findFirst({
    where: {
      phone,
    },
    select: {
      id: true,
      name: true,
      email: true,
      phone: true,
      role: true,
      passwordHash: true,
      isActive: true,
    },
  });

  if (!user) {
    return { ok: false, status: 401, error: 'Invalid credentials.' };
  }

  if (!user.isActive) {
    return { ok: false, status: 403, error: 'This account is inactive. Contact support.' };
  }

  const isPasswordValid = await verifyPassword(password, user.passwordHash);
  if (!isPasswordValid) {
    return { ok: false, status: 401, error: 'Invalid credentials.' };
  }

  const appUser = mapToAppUser(user);
  const token = await issueSessionToken(appUser);

  return {
    ok: true,
    status: 200,
    data: {
      user: appUser,
      token,
      redirectTo: ROLE_HOME_PATH[appUser.role],
    },
  };
}

export async function getCurrentUser() {
  const cookieStore = await cookies();
  const token = cookieStore.get(AUTH_COOKIE_NAME)?.value;
  const session = await decodeAuthToken(token);

  if (!session) {
    return null;
  }

  const user = await prisma.user.findUnique({
    where: {
      id: session.sub,
    },
    select: {
      id: true,
      name: true,
      email: true,
      phone: true,
      role: true,
      isActive: true,
    },
  });

  if (!user || !user.isActive) {
    return null;
  }

  return mapToAppUser(user);
}

export function getSessionCookieConfig(token: string) {
  return {
    name: AUTH_COOKIE_NAME,
    value: token,
    httpOnly: true,
    secure: process.env.NODE_ENV === 'production',
    sameSite: 'lax' as const,
    path: '/',
    maxAge: SESSION_DURATION_SECONDS,
  };
}