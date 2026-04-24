import type { Role } from '@prisma/client';

export const ROLE_HOME_PATH: Record<Role, string> = {
  USER: '/dashboard/user',
  CYBER_AGENT: '/dashboard/agent',
  PROCESSOR: '/dashboard/processor',
  ADMIN: '/dashboard/admin',
};

export const ROLE_DASHBOARD_PATHS: Record<Role, string[]> = {
  USER: ['/dashboard', '/dashboard/user'],
  CYBER_AGENT: ['/dashboard', '/dashboard/agent'],
  PROCESSOR: ['/dashboard', '/dashboard/processor'],
  ADMIN: ['/dashboard', '/dashboard/admin'],
};
