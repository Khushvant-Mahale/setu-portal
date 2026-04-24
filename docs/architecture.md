# Setu Portal Architecture

## Goal

Setu Portal is a workflow-first service management system. The MVP should support citizens, cyber agents, processors, and admins without hardcoding each service form.

## Folder Structure

- `src/app`: App Router pages, layouts, and route groups.
- `src/app/(auth)`: Login and registration flows.
- `src/app/(dashboard)`: Shared dashboard shell and role-specific workspaces.
- `src/components`: Reusable UI components shared across routes.
- `src/lib`: App constants, RBAC helpers, Prisma client, and workflow metadata.
- `prisma`: Database schema and future migrations.

## Core Layers

### Presentation

The UI layer is kept thin. Pages should render data from shared configuration and role-specific components rather than duplicating workflow logic.

### Domain Metadata

Role labels, dashboard summaries, workflow statuses, and service-building blocks should live in `src/lib` so they can be reused by dashboards, forms, and API routes.

### Persistence

Prisma models define the system state:

- `User` and `Role` for access control.
- `Service`, `ServiceField`, and `ServiceDocumentRule` for dynamic service setup.
- `Application`, `ApplicationFieldValue`, `Document`, `Assignment`, and `ApplicationStatusLog` for the operational workflow.

## MVP Rule

Any new service should be added by data, not by creating a custom form page. The service definition should drive the fields, required documents, assignment flow, and status history.