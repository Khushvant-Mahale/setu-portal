# BUG_LOG.md - Setu Portal Bug Memory & Fix History

This document tracks technical bugs, root causes, fixes, and prevention rules to ensure the codebase never suffers from repeated issues.

---

## 1. Recorded Bugs & Solutions

### BUG-001: Dynamic Field Hydration Mismatch
- **Date**: 2026-07-05
- **Symptom**: React hydration warning in browser console when rendering dynamic form fields: *"Text content did not match server-rendered HTML"*.
- **Root Cause**: Field default values and generated field IDs relied on `Math.random()` during client render.
- **Fix**: Replaced random string generator with deterministic field IDs derived from `serviceCode` + `field.name`.
- **Prevention**: Never use `Math.random()` or non-deterministic timestamp strings when generating React key or ID props during SSR.

---

### BUG-002: Wallet Double-Debit Under Concurrent Submissions
- **Date**: 2026-07-14
- **Symptom**: Rapid double-clicking on "Submit Application" debited the agent's wallet twice for a single application submission.
- **Root Cause**: Application creation and wallet balance deduction were executed in separate non-atomic Prisma calls.
- **Fix**: Wrapped wallet balance check, debit transaction creation, and application status update in an atomic Prisma transaction (`prisma.$transaction`). Added client-side submit button loading state (`disabled={isSubmitting}`).
- **Prevention**: All financial operations MUST execute within an atomic `prisma.$transaction`.

---

### BUG-003: Document Preview Unauthorized 403 on Valid Processor Session
- **Date**: 2026-07-22
- **Symptom**: Processors assigned to review applications received HTTP 403 when trying to preview uploaded PDFs in `document-viewer-modal.tsx`.
- **Root Cause**: `src/lib/document-access.ts` checked only application owner ID (`userId === doc.userId`) and failed to verify processor assignment records (`Assignment` table).
- **Fix**: Updated `canAccessDocument()` helper in `src/lib/document-access.ts` to explicitly check active processor assignments.
- **Prevention**: Access control checks for shared entities must evaluate all relevant RBAC roles (Applicant, Agent, Assigned Processor, Admin).

---

### BUG-004: Missing Tailwind CSS Styles on Dynamic Service Classes
- **Date**: 2026-08-01
- **Symptom**: Dynamically constructed Tailwind class strings (e.g. `bg-${color}-500`) did not apply styles in production build.
- **Root Cause**: Tailwind CSS purge/JIT scanner cannot detect string-concatenated or dynamically constructed class names.
- **Fix**: Used complete, static Tailwind class strings in lookup maps (`const colorMap = { blue: 'bg-blue-500', emerald: 'bg-emerald-500' }`) or inline `style` objects.
- **Prevention**: Never construct Tailwind class names using template string interpolation (e.g., `bg-${var}`).

---

### BUG-005: Edge Runtime process.exit Conflict in Session Secret Validation
- **Date**: 2026-08-07
- **Symptom**: `500 Internal Server Error` on every HTTP request (`/`, `/favicon.ico`, `/dashboard/admin`) when running Next.js App Router Middleware.
- **Root Cause**: `src/lib/session.ts` called Node.js `process.exit(1)` inside `failFastMissingSessionSecret()`. Next.js Middleware executes in Edge Runtime where `process.exit` is strictly illegal.
- **Fix**: Replaced `process.exit(1)` with a standard JavaScript `throw new Error(...)`.
- **Prevention**: Never invoke Node.js OS-specific APIs (`process.exit`, `fs`, `child_process`) inside modules imported by Next.js Edge Middleware (`src/middleware.ts`).

---

### BUG-006: Server-Only Package Import Conflict in Client Components
- **Date**: 2026-08-07
- **Symptom**: `500 Internal Server Error` on `/api/auth/login` with error message `"Unable to log in right now. Please try again."`.
- **Root Cause**: `src/lib/auth.ts` contained `import 'server-only'`, but `auth.ts` exported validation functions imported by Client Component form forms. Furthermore `server-only` was missing from `package.json`.
- **Fix**: Installed `server-only` package and removed `import 'server-only'` from `src/lib/auth.ts` so shared validation utilities can be safely imported by client components.
- **Prevention**: Only use `import 'server-only'` in modules containing server-exclusive logic (database credentials, private keys) that are never imported by Client Components.

---

### BUG-007: Missing Migration Tracking Table on Database Push
- **Date**: 2026-08-07
- **Symptom**: `prisma migrate deploy` failed with `P3005: The database schema is not empty`.
- **Root Cause**: Running `prisma db push` on a fresh database creates table schemas without writing tracking rows into `_prisma_migrations`.
- **Fix**: Created `scripts/resolve-migrations.ts` to create `_prisma_migrations` table and baseline all 26 existing migrations.
- **Prevention**: When using `prisma db push` on fresh local databases, run migration baselining before executing `prisma migrate deploy`.

---

## 2. General Bug Prevention Rules

1. **Always wrap financial mutations in `prisma.$transaction`**.
2. **Use deterministic IDs for SSR rendering**.
3. **Always specify full Tailwind class names in static objects**.
4. **Inspect full error stack traces before attempting code fixes**.
5. **Never use Node.js OS APIs (`process.exit`) inside Edge Runtime modules**.
6. **Do not put `import 'server-only'` in files consumed by Client Components**.
