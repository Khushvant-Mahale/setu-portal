import type { Route } from 'next';

export type Role = 'USER' | 'CYBER_AGENT' | 'PROCESSOR' | 'ADMIN';

export type DashboardAction = {
  label: string;
  href: Route;
};

export type DashboardMetric = {
  label: string;
  value: string;
  description: string;
};

export type DashboardRoleConfig = {
  role: Role;
  title: string;
  audience: string;
  summary: string;
  primaryAction: DashboardAction;
  secondaryAction?: DashboardAction;
  responsibilities: string[];
  metrics: DashboardMetric[];
  workflowFocus: string[];
};

export const ROLE_LABELS: Record<Role, string> = {
  USER: 'Citizen',
  CYBER_AGENT: 'Cyber Agent',
  PROCESSOR: 'Processor',
  ADMIN: 'Admin',
};

export const ROLE_DASHBOARD_CONFIG: Record<Role, DashboardRoleConfig> = {
  USER: {
    role: 'USER',
    title: 'Citizen Dashboard',
    audience: 'For end users applying for public or business services',
    summary: 'Submit service applications, upload documents, and track progress until the final result is ready.',
    primaryAction: { label: 'Start a service application', href: '/dashboard/user' },
    secondaryAction: { label: 'View submitted applications', href: '/dashboard/user' },
    responsibilities: ['Browse available services', 'Fill dynamic service forms', 'Upload required documents', 'Track status changes and downloads'],
    metrics: [
      { label: 'Open applications', value: '0', description: 'Draft or submitted requests in progress' },
      { label: 'Completed services', value: '0', description: 'Applications with final output available' },
      { label: 'Pending corrections', value: '0', description: 'Applications waiting on user action' },
    ],
    workflowFocus: ['Draft', 'Submitted', 'Need Correction', 'Completed'],
  },
  CYBER_AGENT: {
    role: 'CYBER_AGENT',
    title: 'Cyber Agent Dashboard',
    audience: 'For assisted service centers and operators handling applications for customers',
    summary: 'Create and manage applications on behalf of customers, keeping every submission traceable and structured.',
    primaryAction: { label: 'Create customer application', href: '/dashboard/agent' },
    secondaryAction: { label: 'Review active queue', href: '/dashboard/agent' },
    responsibilities: ['Capture customer details', 'Fill service forms on behalf of clients', 'Upload supporting files', 'Monitor submission and correction status'],
    metrics: [
      { label: 'Client submissions', value: '0', description: 'Applications created for customers' },
      { label: 'Needs follow-up', value: '0', description: 'Requests waiting on missing data or docs' },
      { label: 'Completed deliveries', value: '0', description: 'Cases closed with final output' },
    ],
    workflowFocus: ['Draft', 'Submitted', 'Under Review', 'Need Correction'],
  },
  PROCESSOR: {
    role: 'PROCESSOR',
    title: 'Processor Work Queue',
    audience: 'For officers or workers reviewing assigned applications and producing outcomes',
    summary: 'Work through assigned requests, review evidence, update statuses, and upload final documents.',
    primaryAction: { label: 'Open assigned queue', href: '/dashboard/processor' },
    secondaryAction: { label: 'Review status history', href: '/dashboard/processor' },
    responsibilities: ['Review assigned cases', 'Validate uploaded documents', 'Update application status', 'Upload the final certificate or file'],
    metrics: [
      { label: 'Assigned cases', value: '0', description: 'Applications currently in the processor queue' },
      { label: 'In process', value: '0', description: 'Cases actively being worked on' },
      { label: 'Ready to complete', value: '0', description: 'Cases ready for the final output upload' },
    ],
    workflowFocus: ['Submitted', 'Under Review', 'In Process', 'Completed'],
  },
  ADMIN: {
    role: 'ADMIN',
    title: 'Admin Service Management',
    audience: 'For portal administrators managing services, users, assignments, and policy',
    summary: 'Control the full workflow, configure services, and monitor operational health from one place.',
    primaryAction: { label: 'Manage services', href: '/dashboard/admin' },
    secondaryAction: { label: 'Inspect workflow logs', href: '/dashboard/admin' },
    responsibilities: ['Create and edit services', 'Define dynamic fields and document rules', 'Manage users and roles', 'Assign work and review audit trails'],
    metrics: [
      { label: 'Live services', value: '0', description: 'Configured services available in the portal' },
      { label: 'Active users', value: '0', description: 'Users, agents, processors, and admins' },
      { label: 'Open applications', value: '0', description: 'Cases waiting in the workflow' },
    ],
    workflowFocus: ['Service setup', 'Assignment', 'Audit trail', 'Reporting'],
  },
};

export const DASHBOARD_ROLE_ORDER: Role[] = ['USER', 'CYBER_AGENT', 'PROCESSOR', 'ADMIN'];

export const SERVICE_BUILDING_BLOCKS = [
  'Dynamic form fields per service',
  'Per-service document requirements',
  'Application state history',
  'Assignment tracking',
  'Final output upload support',
];

export const APPLICATION_WORKFLOW_STATUS = [
  'Draft',
  'Submitted',
  'Under Review',
  'In Process',
  'Need Correction',
  'Corrected',
  'Completed',
  'Rejected',
];
