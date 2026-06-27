import { jwtVerify, SignJWT } from 'jose';

const SESSION_ALGORITHM = 'HS256';
export const SESSION_DURATION_SECONDS = 60 * 60 * 24 * 7;
export const AUTH_COOKIE_NAME = 'setu_session';

export type SessionRole = 'USER' | 'CYBER_AGENT' | 'PROCESSOR' | 'ADMIN';

export type SessionClaims = {
  sub: string;
  role: SessionRole;
  name: string;
  email: string;
  onboarded?: boolean;
};

function getSessionSecret() {
  return process.env.AUTH_SECRET ?? process.env.NEXTAUTH_SECRET ?? 'setu-dev-secret-change-me';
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
