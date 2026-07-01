# Project Audit and Architecture Report

## 1. Executive Project Summary

### High-Level Overview
Setu Portal is a workflow-driven Maharashtra e-seva platform for citizens, cyber agents, processors, and admins. The system manages service applications, uploads and previews documents, routes work through assignment and status transitions, tracks wallet-funded service fees, emits notifications, and exports operational reports.

The application is not organized as a simple CRUD portal. It is a monolithic Next.js App Router application with a domain-heavy Prisma schema and a metadata-driven service engine. Core business behavior is controlled by service definitions, application status rules, wallet settlement logic, and role-based dashboard workflows.

### Tech Stack Inventory

| Area | Stack | Evidence |
|---|---|---|
| Frontend framework | Next.js App Router, React, Tailwind CSS, lucide-react, clsx, tailwind-merge | `package.json`, `src/app`, `src/components` |
| Frontend runtime | React 19.1.0, Next.js 15.3.0 | `package.json` |
| Backend runtime | Node.js, Next route handlers, Next server actions, middleware | `src/app/api`, `src/app/**/actions.ts`, `src/middleware.ts` |
| Auth / crypto | JWT via `jose`, password hashing via `bcryptjs` | `src/lib/session.ts`, `src/lib/auth.ts` |
| Database | PostgreSQL | `prisma/schema.prisma`, `.env.example` |
| ORM | Prisma | `prisma/schema.prisma`, `src/lib/prisma.ts` |
| Payments | Razorpay checkout, webhook verification | `src/lib/agent-wallet.ts`, `src/app/api/agent/wallet/razorpay/*` |
| OTP / registration | 2Factor API | `src/lib/twofactor.ts` |
| Document handling | pdf-lib, pdfjs-dist, docxtemplater, docx-preview, mammoth, jspdf, html2canvas, html2pdf.js | `package.json` |
| Messaging / links | WhatsApp deep links | `src/lib/whatsapp.ts` |
| Translation | Google Translate widget | `src/components/google-translate.tsx` |
| Mobile wrapper | Android WebView shell | `android-wrapper/` |

### Entry Points

- Main public entry: `src/app/page.tsx`
- Root app shell: `src/app/layout.tsx`
- Route guard: `src/middleware.ts`
- Dashboard shell: `src/app/(dashboard)/layout.tsx`
- Primary auth routes: `src/app/api/auth/*`
- Main persistence schema: `prisma/schema.prisma`
- Mobile wrapper entry: `android-wrapper/app/src/main/java/com/kashva/setuportal/MainActivity.java`

## 2. Deep-Dive Architecture & Directory Structure

### Simplified Directory Tree

```text
Setu/
  src/
    app/
      (auth)/
      (dashboard)/
      api/
      page.tsx
      layout.tsx
    components/
      dashboard/
      portal/
      google-translate.tsx
    lib/
      auth.ts
      session.ts
      rbac.ts
      prisma.ts
      agent-wallet.ts
      notifications.ts
      document-upload.ts
      document-access.ts
      master-data.ts
      dynamic-service.ts
      services/
    middleware.ts
  prisma/
    schema.prisma
    migrations/
  scripts/
  data/
    master/
  android-wrapper/
  minimal-client/
  public/
    minimal/
  storage/
    uploads/
```

### Module Breakdown

- `src/app` contains the actual product surface: landing page, auth pages, role dashboards, and HTTP handlers.
- `src/components/dashboard` provides the shared shell, sidebar, notification UI, and client-side state coordination.
- `src/lib` contains the controlling business logic and infrastructure helpers. This is where authentication, RBAC, notifications, uploads, wallet accounting, and master data are implemented.
- `src/lib/services` defines service-specific form metadata and document rules. These modules are the source of truth for dynamic forms.
- `prisma` defines the canonical domain model and migration history.
- `scripts` contains operational utilities such as admin bootstrap and Maharashtra master-data import.
- `android-wrapper` is a native WebView wrapper around the same portal, not a separate product backend.
- `minimal-client` and `public/minimal` are a vanilla JS demo shell that reuses backend routes.

### Architecture Pattern

The codebase is best described as a modular monolith with layered Next.js presentation, server actions for mutations, route handlers for API endpoints, and Prisma-backed persistence. It is strongly domain-driven in the service and workflow areas, but the application logic is still concentrated in a handful of large action files.

## 3. Data Layer & Schema Analysis

### Database Schema

The Prisma schema is extensive and models the full operational workflow.

#### Identity and Access

- `User`: identity, role, auth hash, activation, onboarding, profile metadata, avatar, and terms acceptance.
- `Role`: `USER`, `CYBER_AGENT`, `PROCESSOR`, `ADMIN`.

#### Service Metadata

- `Service`: top-level service definition with pricing, margins, and activation state.
- `ServiceField`: dynamic form field definitions.
- `ServiceDocumentRule`: required and optional document rules.
- `ServicePricingRow`: pricing overrides.
- `ServiceDistrictFee`: district-specific service fee overrides.
- `FeeSplitSetting`: global service-fee split percentages.
- `AgentServiceAccess`: scoped service access for agents.

#### Workflow State

- `Application`: core workflow record with application number, status, assignment timestamps, payment fields, and completion state.
- `ApplicationFieldValue`: persisted typed field values.
- `Document`: uploaded application documents and final outputs.
- `Assignment`: processor assignment history and active assignment state.
- `ApplicationStatusLog`: immutable workflow audit trail.
- `Notification`: persisted user notifications.

#### Customer / Agent Operations

- `CustomerProfile`: assisted-customer identity, contact, address, and app linkage.
- `CustomerDocument`: agent-managed customer document vault.
- `CustomerPayment`, `CustomerCharge`, `PaymentTransaction`: payment and adjustment ledger.
- `AgentLedgerParty`, `AgentLedgerEntry`: manual ledger.
- `AgentWallet`, `WalletTransaction`: wallet balance and recharge/debit accounting.
- `ApplicationSettlement`: service-fee split and settlement state.
- `CertificateRecord`: expiry-driven follow-up reminders.
- `LoanEnquiry`, `AgentReminder`, `UserFeedback`: supporting workflow modules.

#### Reference / Configuration

- `MasterDistrict`, `MasterTaluka`, `MasterVillage`, `MasterDataImportLog`: Maharashtra location master data.
- `PortalUpdate`, `PortalBanner`, `DocumentFormat`, `SystemTheme`: portal content and UI configuration.

### State Management / Context

- Authentication state is cookie-based JWT, not server sessions.
- Server-side current-user resolution comes from `src/lib/auth.ts` and `src/lib/session.ts`.
- Client UI state is localized to React contexts for sidebar collapse and counts.
- Notification, wallet, and queue state are refreshed from route handlers rather than a global client store.

## 4. Complete API & Route Registry

### Endpoint Mapping

#### Auth

- `POST /api/auth/login`
- `POST /api/auth/register/send-otp`
- `POST /api/auth/register`
- `GET /api/auth/me`
- `POST /api/auth/logout`

#### Master Data

- `GET /api/master/districts`
- `GET /api/master/talukas`
- `GET /api/master/villages`
- `GET /api/master/villages/search`

#### Notifications

- `GET /api/notifications`
- `POST /api/notifications/read-all`
- `POST /api/notifications/[notificationId]/read`

#### Document Access

- `GET /api/documents/[documentId]`
- `GET /api/documents/[documentId]/preview`
- `GET /api/customer-documents/[documentId]`
- `GET /api/users/avatar`

#### Cyber Agent / Processor / Admin Operations

- `GET /api/cyber-agent/applications`
- `POST /api/cyber-agent/applications`
- `GET /api/cyber-agent/reports/export`
- `GET /api/admin/reports/export`
- `GET /api/agent/sidebar-counts`
- `GET /api/agent/customers`
- `GET /api/agent/reminders`
- `POST /api/agent/reminders`
- `PATCH /api/agent/reminders/[id]`
- `DELETE /api/agent/reminders/[id]`
- `POST /api/certificate-followups`
- `GET /api/certificate-followups`
- `PATCH /api/certificate-followups/[id]`
- `DELETE /api/certificate-followups/[id]`

#### Wallet / Payments

- `POST /api/agent/wallet/razorpay/create-order`
- `POST /api/agent/wallet/razorpay/verify`
- `POST /api/agent/wallet/razorpay/webhook`

#### Automation

- `GET /api/cron/auto-approve`
- `POST /api/cron/auto-approve`

### Payload and Response Shapes

- Auth login expects `phone` and `password`; success returns `user`, `redirectTo`, and sets the session cookie.
- OTP registration expects `name`, `phone`, and optionally `email`; the send-OTP route returns a session ID.
- Notification routes return a list of notifications, unread counts, and pagination metadata.
- Document routes return raw bytes with content disposition and cache headers.
- Wallet create-order returns Razorpay order metadata or a mock-recharge flag in development fallback mode.
- Auto-approve returns processed application IDs and count.

## 5. Quality, Security, & Performance Audit

### Technical Debt & Anti-Patterns

- Application creation server actions are large and multi-responsibility, especially `src/app/(dashboard)/dashboard/user/new/actions.ts` and `src/app/(dashboard)/dashboard/agent/new/actions.ts`.
- Workflow rules are spread across schema enums, RBAC maps, route handlers, and action files instead of a centralized workflow engine.
- Some modules contain hardcoded fallback behavior for development/demo purposes that is still reachable from runtime code paths.
- The repository maintains three client surfaces for overlapping functionality: the Next.js app, the minimal vanilla client, and the Android wrapper.

### Security Posture

- Session secret fallback is unsafe if production environment variables are missing.
- Wallet mock-recharge behavior is dangerous if a deployment is misconfigured.
- Public sample data in the cyber-agent applications API is a privacy risk.
- The cron endpoint becomes effectively public if `CRON_SECRET` is not set.
- There is no obvious rate-limiting layer on login or OTP endpoints.
- File upload validation exists, but the system does not show malware scanning or content-based inspection.
- External scripts and widgets add supply-chain and privacy exposure, especially Google Translate.

### Error Handling & Logging

- The code uses a mixture of redirect-based validation and JSON error responses.
- Many route handlers log to console, but there is no centralized logging or request tracing.
- Several helper functions silently fall back to defaults when configuration is missing, which can mask operational issues.

### Performance Concerns

- Notification merging and filtering is done in memory.
- Sidebar counts are polled every 5 seconds.
- Several list pages and report exports load a fixed number of records without cursor pagination.
- The app depends on multiple heavyweight PDF/document libraries that can inflate client bundles if not isolated carefully.

## 6. Implementation Plan

### Workstreams

| Phase | Goal | Deliverables |
|---|---|---|
| Phase 1 | Close security gaps | Remove unsafe secret fallbacks, secure cron, disable public demo leakage, formalize dev-only wallet mock mode |
| Phase 2 | Stabilize workflow logic | Extract application mutation services, centralize status transitions, normalize validation and audit logging |
| Phase 3 | Improve data access | Add pagination, move notification filtering server-side, reduce oversized Prisma includes |
| Phase 4 | Harden files and payments | Add stronger upload validation, document storage checks, and payment idempotency protections |
| Phase 5 | Clean architecture | Separate domain services, standardize error handling, and reduce duplicated logic between actions/routes |

### Critical Sequence

1. Fix auth/session secret handling in `src/lib/session.ts` and make missing production secrets a startup failure.
2. Remove or strictly gate the unauthenticated sample-data behavior in `src/app/api/cyber-agent/applications/route.ts`.
3. Require `CRON_SECRET` for `src/app/api/cron/auto-approve/route.ts`.
4. Make Razorpay mock recharge explicit and development-only in `src/app/api/agent/wallet/razorpay/create-order/route.ts`.
5. Add server-side rate limiting for login and OTP routes.
6. Extract the application submission and processor workflow logic into shared services.
7. Move notification pagination and filtering into the database layer.
8. Add stronger idempotency and duplicate protection for wallet recharge and application submission.
9. Introduce file upload hardening and content validation for sensitive documents.
10. Split reporting and export logic into query services with reusable filters.

### Recommended Refactor Boundaries

- `auth`: registration, login, session encoding/decoding, cookie policy.
- `workflow`: application creation, correction, assignment, status transitions, settlement updates.
- `payments`: Razorpay order lifecycle, wallet ledger, settlement calculations.
- `documents`: upload persistence, preview, download authorization, storage path resolution.
- `notifications`: persisted notifications, virtual notifications, unread counts, read tracking.
- `master-data`: district/taluka/village lookup and import helpers.

### Acceptance Criteria

- Production cannot start without valid auth and integration secrets.
- Wallet recharge cannot silently fall back in production.
- Unauthenticated endpoints cannot leak live workflow data.
- Application status changes are centralized and testable.
- Notification, export, and count endpoints paginate and filter server-side.
- Sensitive file uploads are validated more strictly and stored predictably.

## 7. Practical Next Steps

1. Implement the critical security fixes first.
2. Break the large server actions into service modules.
3. Add tests for auth, wallet, and workflow transitions.
4. Document the environment contract and deployment prerequisites.
5. Decide whether the minimal client and Android wrapper remain supported product surfaces or are retained only as demo shells.
