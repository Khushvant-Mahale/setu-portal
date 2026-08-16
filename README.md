# Setu Portal

Setu Portal is a role-based service management platform for Maharashtra public-service workflows.  
It supports citizens, cyber agents, processors, and admins in one application with dynamic, data-driven service forms.

## What this project does

- Manages end-to-end service applications (create, submit, assign, process, review, complete).
- Enforces role-based access for `USER`, `CYBER_AGENT`, `PROCESSOR`, and `ADMIN`.
- Supports wallet/recharge and settlement-related operational flows.
- Tracks documents, statuses, assignments, and service pricing metadata.
- Provides operational dashboards for each role.

## Tech stack

- **Frontend/App**: Next.js 15 (App Router), React 19, TypeScript
- **Styling**: Tailwind CSS 4
- **Backend/Data**: Next.js server routes + Prisma ORM
- **Database**: PostgreSQL
- **Auth/Security**: Cookie session + middleware-based route protection

## Repository structure

- `/src/app` – Route groups, pages, and dashboard modules
- `/src/components` – Shared UI components
- `/src/lib` – Domain logic, RBAC config, utilities, session helpers
- `/prisma` – Prisma schema and migrations
- `/scripts` – Operational scripts (master data import, admin registration)
- `/docs/architecture.md` – Architecture overview and project principles

## Prerequisites

- Node.js 18+
- npm
- PostgreSQL instance

## Local setup

1. Install dependencies:

   ```bash
   npm ci
   ```

2. Create environment file:

   ```bash
   cp .env.example .env
   ```

3. Configure `.env` values (minimum required):
   - `DATABASE_URL`
   - Razorpay keys/secrets if wallet payment flows are used

4. Run Prisma migrations and generate client:

   ```bash
   npx prisma migrate dev
   npm run prisma:generate
   ```

5. (Optional) Import Maharashtra master data:

   ```bash
   npm run master:import
   ```

6. (Optional) Create first admin user:

   ```bash
   npm run admin:register -- --name "Admin Name" --phone "9999999999" --email "admin@example.com" --password "Strong@123"
   ```

7. Start development server:

   ```bash
   npm run dev
   ```

Open: `http://localhost:3000`

## Useful scripts

- `npm run dev` – Start local dev server
- `npm run build` – Production build
- `npm run start` – Run DB deploy migration + production server
- `npm run lint` – Run Next.js lint checks
- `npm run prisma:migrate` – Run Prisma dev migration
- `npm run prisma:studio` – Open Prisma Studio
- `npm run master:import` – Import master district/taluka/village data
- `npm run admin:register` – Register an admin user from CLI flags

## Docker

This repo includes a `Dockerfile` that:

- installs dependencies,
- generates Prisma client,
- builds the Next.js app,
- starts with `npm start` (which runs `prisma migrate deploy` before server start).

## Additional docs

- Architecture and design notes: `/docs/architecture.md`
- Launch checks for wallet/settlement flows: `/LAUNCH_CHECKLIST.md`
