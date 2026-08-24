import type { Role } from '@prisma/client';

export const ROLE_HOME_PATH: Record<Role, string> = {
  USER: '/dashboard/user',
  CYBER_AGENT: '/dashboard/agent',
  PROCESSOR: '/dashboard/processor',
  ADMIN: '/dashboard/admin',
};

const SHARED_OPERATOR_PATHS = [
  '/dashboard',
  '/dashboard/network',
  '/dashboard/sender',
  '/dashboard/receiver',
  '/dashboard/notifications',
  '/dashboard/tools',
  '/dashboard/wallet',
  '/dashboard/customers',
  '/dashboard/formats',
  '/dashboard/digilocker',
  '/dashboard/payment-ledger',
  '/dashboard/agent',
  '/dashboard/processor',
  '/dashboard/processor/transfers',
  '/dashboard/receiver/transfers',
  '/dashboard/profile',
  '/dashboard/onboarding',
  '/dashboard/suggestions',
];

export const ROLE_DASHBOARD_PATHS: Record<Role, string[]> = {
  USER: ['/dashboard', '/dashboard/user', '/dashboard/profile', '/dashboard/suggestions'],
  CYBER_AGENT: SHARED_OPERATOR_PATHS,
  PROCESSOR: SHARED_OPERATOR_PATHS,
  ADMIN: [
    '/dashboard',
    '/dashboard/network',
    '/dashboard/admin',
    '/dashboard/profile',
    '/dashboard/suggestions',
    '/dashboard/admin/suggestions',
    '/dashboard/admin/banners',
    '/dashboard/admin/verifications',
  ],
};
