import { Role } from '@prisma/client';
import bcrypt from 'bcryptjs';
import { cookies } from 'next/headers';
import { prisma } from '@/lib/prisma';
import { ROLE_HOME_PATH } from '@/lib/rbac';
import { AUTH_COOKIE_NAME, decodeAuthToken, encodeAuthToken, SESSION_DURATION_SECONDS, type SessionClaims } from '@/lib/session';

const MIN_PASSWORD_LENGTH = 8;
const REGISTERABLE_ROLES: Role[] = [Role.CYBER_AGENT, Role.PROCESSOR];
const UPPERCASE_REGEX = /[A-Z]/;
const LOWERCASE_REGEX = /[a-z]/;
const NUMBER_REGEX = /\d/;
const SPECIAL_CHARACTER_REGEX = /[^A-Za-z0-9]/;

export type AppUser = {
  id: string;
  name: string;
  email: string;
  phone?: string | null;
  role: Role;
  onboarded: boolean;
  dob?: Date | null;
  district?: string | null;
  taluka?: string | null;
  villageTown?: string | null;
  mahaOnlineId?: string | null;
  cscId?: string | null;
  avatarUrl?: string | null;
  termsAccepted: boolean;
  onboardingStatus?: string | null;
  onboardingRejectionNote?: string | null;
  selectedThemeId?: string | null;
  upiVpa?: string | null;
  upiQrUrl?: string | null;
};

export type RegisterPayload = {
  name: string;
  phone: string;
  email?: string;
  password: string;
  confirmPassword: string;
  role?: string;
  dob?: string;
  district?: string;
  taluka?: string;
  villageTown?: string;
  mahaOnlineId?: string;
  cscId?: string;
  termsAccepted?: boolean;
};

export type LoginPayload = {
  phone: string;
  password: string;
};

type ValidatedRegisterPayload = {
  name: string;
  phone: string;
  password: string;
  confirmPassword: string;
  role: Role;
  email: string;
};

type ValidatedRegistrationOtpPayload = {
  phone: string;
  email?: string;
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

export { normalizePhone };

function generateSystemEmail(phone: string) {
  return `m${phone}@setu.local`;
}

function normalizeEmail(value?: string) {
  const normalized = value?.trim().toLowerCase() ?? '';
  return normalized || undefined;
}

function mapToAppUser(user: {
  id: string;
  name: string;
  email: string;
  phone?: string | null;
  role: Role;
  onboarded: boolean;
  dob?: Date | null;
  district?: string | null;
  taluka?: string | null;
  villageTown?: string | null;
  mahaOnlineId?: string | null;
  cscId?: string | null;
  avatarUrl?: string | null;
  termsAccepted: boolean;
  onboardingStatus?: string | null;
  onboardingRejectionNote?: string | null;
  selectedThemeId?: string | null;
  upiVpa?: string | null;
  upiQrUrl?: string | null;
}): AppUser {
  return {
    id: user.id,
    name: user.name,
    email: user.email,
    phone: user.phone,
    role: user.role,
    onboarded: user.onboarded,
    dob: user.dob,
    district: user.district,
    taluka: user.taluka,
    villageTown: user.villageTown,
    mahaOnlineId: user.mahaOnlineId,
    cscId: user.cscId,
    avatarUrl: user.avatarUrl,
    termsAccepted: user.termsAccepted,
    onboardingStatus: user.onboardingStatus,
    onboardingRejectionNote: user.onboardingRejectionNote,
    selectedThemeId: user.selectedThemeId,
    upiVpa: user.upiVpa,
    upiQrUrl: user.upiQrUrl,
  };
}

function resolveRegisterRole(inputRole?: string) {
  if (!inputRole) {
    return Role.CYBER_AGENT;
  }

  if (REGISTERABLE_ROLES.includes(inputRole as Role)) {
    return inputRole as Role;
  }

  return Role.CYBER_AGENT;
}

async function issueSessionToken(user: AppUser) {
  const claims: SessionClaims = {
    sub: user.id,
    email: user.email,
    name: user.name,
    role: user.role,
    onboarded: user.onboarded,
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

export function getStrongPasswordMessage() {
  return `Password must be at least ${MIN_PASSWORD_LENGTH} characters and include uppercase, lowercase, number, and special character.`;
}

export function validateStrongPassword(password: string) {
  if (!password || password.length < MIN_PASSWORD_LENGTH) {
    return getStrongPasswordMessage();
  }

  if (!UPPERCASE_REGEX.test(password) || !LOWERCASE_REGEX.test(password) || !NUMBER_REGEX.test(password) || !SPECIAL_CHARACTER_REGEX.test(password)) {
    return getStrongPasswordMessage();
  }

  return null;
}

export function validateRegisterPayload(payload: RegisterPayload): AuthResult<ValidatedRegisterPayload> {
  const name = payload.name.trim();
  const phone = normalizePhone(payload.phone);
  const normalizedEmail = normalizeEmail(payload.email);
  const password = payload.password;
  const confirmPassword = payload.confirmPassword;
  const role = resolveRegisterRole(payload.role);

  if (!name || name.length < 2) {
    return { ok: false, status: 400, error: 'Name must be at least 2 characters long.' };
  }

  if (!phone) {
    return { ok: false, status: 400, error: 'Enter a valid 10-digit mobile number.' };
  }

  if (normalizedEmail && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(normalizedEmail)) {
    return { ok: false, status: 400, error: 'Enter a valid email address.' };
  }

  const passwordValidationError = validateStrongPassword(password);
  if (passwordValidationError) {
    return { ok: false, status: 400, error: passwordValidationError };
  }

  if (password !== confirmPassword) {
    return { ok: false, status: 400, error: 'Password and confirm password do not match.' };
  }

  return {
    ok: true,
    status: 200,
    data: {
      name,
      phone,
      password,
      confirmPassword,
      role,
      email: normalizedEmail ?? generateSystemEmail(phone),
    },
  };
}

export function validateRegistrationOtpPayload(payload: Pick<RegisterPayload, 'phone' | 'email'>): AuthResult<ValidatedRegistrationOtpPayload> {
  const phone = normalizePhone(payload.phone);
  const normalizedEmail = normalizeEmail(payload.email);

  if (!phone) {
    return { ok: false, status: 400, error: 'Enter a valid 10-digit mobile number.' };
  }

  if (normalizedEmail && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(normalizedEmail)) {
    return { ok: false, status: 400, error: 'Enter a valid email address.' };
  }

  return {
    ok: true,
    status: 200,
    data: {
      phone,
      email: normalizedEmail,
    },
  };
}

export async function ensureRegistrationAvailable(phone: string, email: string): Promise<AuthResult<null>> {
  const existingUser = await prisma.user.findFirst({
    where: {
      OR: [{ email }, { phone }],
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

  return {
    ok: true,
    status: 200,
    data: null,
  };
}

export async function registerUser(payload: RegisterPayload): Promise<AuthResult<RegisteredUserResult>> {
  const validation = validateRegisterPayload(payload);
  if (!validation.ok) {
    return validation;
  }

  const { name, phone, password, role, email } = validation.data;
  const availability = await ensureRegistrationAvailable(phone, email);
  if (!availability.ok) {
    return availability;
  }

  const passwordHash = await hashPassword(password);
  const createdUser = await prisma.user.create({
    data: {
      name,
      email,
      phone,
      role,
      passwordHash,
      onboarded: true,
      onboardingStatus: 'APPROVED',
      dob: payload.dob ? new Date(payload.dob) : null,
      district: payload.district ?? null,
      taluka: payload.taluka ?? null,
      villageTown: payload.villageTown ?? null,
      mahaOnlineId: payload.mahaOnlineId ?? null,
      cscId: payload.cscId ?? null,
      termsAccepted: Boolean(payload.termsAccepted),
    },
    select: {
      id: true,
      name: true,
      email: true,
      phone: true,
      role: true,
      onboarded: true,
      dob: true,
      district: true,
      taluka: true,
      villageTown: true,
      mahaOnlineId: true,
      cscId: true,
      avatarUrl: true,
      termsAccepted: true,
      onboardingStatus: true,
      onboardingRejectionNote: true,
      selectedThemeId: true,
    },
  });

  // Automatically grant access to all active services for new agents
  if (createdUser.role === Role.CYBER_AGENT) {
    const services = await prisma.service.findMany({
      where: { isActive: true },
      select: { id: true },
    });

    if (services.length > 0) {
      await prisma.agentServiceAccess.createMany({
        data: services.map((s) => ({
          userId: createdUser.id,
          serviceId: s.id,
        })),
        skipDuplicates: true,
      });
    }
  }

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
      onboarded: true,
      dob: true,
      district: true,
      taluka: true,
      villageTown: true,
      mahaOnlineId: true,
      cscId: true,
      avatarUrl: true,
      termsAccepted: true,
      onboardingStatus: true,
      onboardingRejectionNote: true,
      selectedThemeId: true,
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
      onboarded: true,
      dob: true,
      district: true,
      taluka: true,
      villageTown: true,
      mahaOnlineId: true,
      cscId: true,
      avatarUrl: true,
      termsAccepted: true,
      onboardingStatus: true,
      onboardingRejectionNote: true,
      selectedThemeId: true,
      upiVpa: true,
      upiQrUrl: true,
    },
  });

  if (!user || !user.isActive) {
    return null;
  }

  return mapToAppUser(user);
}

export function getSessionCookieAttributes() {
  const appUrl = process.env.APP_URL ?? process.env.NEXT_PUBLIC_APP_URL ?? '';
  const isHttpsDeployment = appUrl.startsWith('https://');
  const forceSecureCookie = process.env.AUTH_COOKIE_SECURE === 'true';

  return {
    httpOnly: true,
    secure: process.env.NODE_ENV === 'production' && (isHttpsDeployment || forceSecureCookie),
    sameSite: 'lax' as const,
    path: '/',
  };
}

export function getSessionCookieConfig(token: string) {
  return {
    name: AUTH_COOKIE_NAME,
    value: token,
    ...getSessionCookieAttributes(),
    maxAge: SESSION_DURATION_SECONDS,
  };
}
