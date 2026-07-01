import { jwtVerify, SignJWT } from 'jose';

const SESSION_ALGORITHM = 'HS256';
export const SESSION_DURATION_SECONDS = 60 * 60 * 24 * 7;
export const AUTH_COOKIE_NAME = 'setu_session';
const DEV_SESSION_SECRET_FALLBACK = 'setu-dev-secret-change-me';

export type SessionRole = 'USER' | 'CYBER_AGENT' | 'PROCESSOR' | 'ADMIN';

export type SessionClaims = {
  sub: string;
  role: SessionRole;
  name: string;
  email: string;
  onboarded?: boolean;
};

function failFastMissingSessionSecret() {
  const secret = process.env.SESSION_SECRET?.trim();

  if (!secret || secret === DEV_SESSION_SECRET_FALLBACK) {
    console.error('SESSION_SECRET must be configured in production and cannot use a fallback value.');
    process.exit(1);
  }

  return secret;
}

function getSessionSecret() {
  if (process.env.NODE_ENV === 'production') {
    return failFastMissingSessionSecret();
  }

  return process.env.SESSION_SECRET?.trim() ?? process.env.AUTH_SECRET?.trim() ?? process.env.NEXTAUTH_SECRET?.trim() ?? DEV_SESSION_SECRET_FALLBACK;
}

function getSessionSecretKey() {
  return new TextEncoder().encode(getSessionSecret());
}

function isValidRole(value: string): value is SessionRole {
  return value === 'USER' || value === 'CYBER_AGENT' || value === 'PROCESSOR' || value === 'ADMIN';
}

export async function encodeAuthToken(claims: SessionClaims) {
  return new SignJWT(claims)
    .setProtectedHeader({ alg: SESSION_ALGORITHM })
    .setSubject(claims.sub)
    .setIssuedAt()
    .setExpirationTime(`${SESSION_DURATION_SECONDS}s`)
    .sign(getSessionSecretKey());
}

export async function decodeAuthToken(token?: string) {
  if (!token) {
    return null;
  }

  try {
    const { payload } = await jwtVerify(token, getSessionSecretKey(), {
      algorithms: [SESSION_ALGORITHM],
    });

    const role = payload.role;
    const sub = payload.sub;
    const name = payload.name;
    const email = payload.email;
    const onboarded = payload.onboarded;

    if (typeof sub !== 'string' || typeof name !== 'string' || typeof email !== 'string' || typeof role !== 'string' || !isValidRole(role)) {
      return null;
    }

    return {
      sub,
      role,
      name,
      email,
      onboarded: typeof onboarded === 'boolean' ? onboarded : undefined,
    } satisfies SessionClaims;
  } catch {
    return null;
  }
}
