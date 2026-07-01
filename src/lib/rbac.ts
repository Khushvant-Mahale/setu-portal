import type { Role } from '@prisma/client';

export const ROLE_HOME_PATH: Record<Role, string> = {
  USER: '/dashboard/user',
  CYBER_AGENT: '/dashboard/agent',
  PROCESSOR: '/dashboard/processor',
  ADMIN: '/dashboard/admin',
};

export const ROLE_DASHBOARD_PATHS: Record<Role, string[]> = {
  USER: ['/dashboard', '/dashboard/user', '/dashboard/profile', '/dashboard/suggestions'],
  CYBER_AGENT: ['/dashboard', '/dashboard/agent', '/dashboard/profile', '/dashboard/onboarding', '/dashboard/suggestions'],
  PROCESSOR: ['/dashboard', '/dashboard/processor', '/dashboard/profile', '/dashboard/onboarding', '/dashboard/suggestions'],
  ADMIN: ['/dashboard', '/dashboard/admin', '/dashboard/profile', '/dashboard/suggestions', '/dashboard/admin/suggestions', '/dashboard/admin/banners'],
};
