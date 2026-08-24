# DECISIONS.md - Architecture Decision Records (ADRs)

This document records key architectural decisions made in the **Setu Portal** project, along with context, rationale, and alternatives considered.

---

## ADR 001: Next.js App Router for Unified Full-Stack Architecture

- **Date**: 2026-06-15
- **Status**: Accepted
- **Context**: Needed a modern React framework capable of server-side rendering for landing pages, server actions for secure form submissions, and lightweight HTTP API handlers.
- **Decision**: Adopt Next.js 15 App Router (`src/app`).
- **Rationale**: Server components reduce client JavaScript bundle size. Server actions eliminate boilerplate REST controllers for internal dashboard mutations.
- **Consequences**: All routes must follow the `src/app` directory layout. Pages default to Server Components unless explicit interactive state requires `'use client'`.

---

## ADR 002: Dynamic Metadata-Driven Service Engine

- **Date**: 2026-06-20
- **Status**: Accepted
- **Context**: Government e-seva portals feature dozens of services (Income, Caste, Domicile, Non-Creamy Layer, Ration Card updates, etc.). Building individual form pages for each service causes code explosion and maintenance nightmares.
- **Decision**: Drive service forms dynamically via database models (`Service`, `ServiceField`, `ServiceDocumentRule`) and central service metadata configs (`src/lib/services/`).
- **Rationale**: New services can be created by admins or seeded via data without redeploying code. Validation, document requirements, and pricing are centrally driven.
- **Consequences**: Developers MUST NOT create custom static form pages for new services.

---

## ADR 003: Pre-Funded Agent Wallet with Razorpay Integration

- **Date**: 2026-07-02
- **Status**: Accepted
- **Context**: Cyber agents process dozens of applications daily. Processing per-application payment gateways introduces friction and transaction failures.
- **Decision**: Implement a pre-funded `AgentWallet` model where agents recharge their wallet via Razorpay, and system debits application fees automatically upon submission.
- **Rationale**: Instant application submission without checkout redirect bottlenecks. Clean transaction audit trail via `WalletTransaction`.
- **Consequences**: Application submission logic must atomically verify wallet balance and execute debits inside database transactions.

---

## ADR 004: Cookie-Based JWT Session Authentication

- **Date**: 2026-07-10
- **Status**: Accepted
- **Context**: Needed stateless, fast authentication accessible by both server components and Next.js middleware without external auth server latency.
- **Decision**: Use JWTs signed with `jose`, stored in HTTP-only, secure cookies, validated in `src/middleware.ts` and `src/lib/auth.ts`.
- **Rationale**: Prevents client-side script token theft (HTTP-only cookie) while allowing zero-latency middleware route protection.
- **Consequences**: Sessions do not require database lookup per request; revocation uses short-lived tokens or token version checks.

---

## ADR 005: Local Storage File Uploads with Database Tracking

- **Date**: 2026-07-18
- **Status**: Accepted
- **Context**: Applications require PDF/Image uploads for applicant documents.
- **Decision**: Store uploaded files in `storage/uploads/` on local disk with access control handled via dedicated proxy endpoints (`src/app/api/documents/[documentId]`).
- **Rationale**: Fast local development and self-hosted deployment without mandatory cloud S3 bucket setup.
- **Consequences**: Files are not publicly exposed via `/public`. Access is mediated through `src/lib/document-access.ts` to ensure privacy compliance.

---

## ADR 006: Freemium Wallet Bypass & Customer KhataBook Integration

- **Date**: 2026-08-06
- **Status**: Accepted
- **Context**: Upfront Razorpay wallet recharges blocked new cyber café owners from trying and adopting the platform. Single-operator cyber cafes wanted to record customer fees directly on credit (KhataBook) without mandatory wallet balance checks.
- **Decision**: Add `isWalletBillingRequired()` helper in `src/lib/agent-wallet.ts`. When `ENFORCE_WALLET_RECHARGE` is not `'true'`, application submissions bypass wallet checks and record charges directly in Customer KhataBook (`AgentLedgerEntry` / `CustomerCharge`).
- **Rationale**: Frictionless PLG onboarding for new cyber cafes. Cafe owners can start processing applications instantly with zero upfront recharge.
- **Consequences**: Wallet debit checks are conditionally enforced based on system configuration.

---

## ADR 007: Solo-Owner Dual Desk Workspace Switching

- **Date**: 2026-08-06
- **Status**: Accepted
- **Context**: In single-person cyber cafes, one individual acts as both front-desk Agent (data entry) and back-office Processor (government portal submission). Requiring separate logins or phone numbers created friction.
- **Decision**: Update `src/lib/rbac.ts` and sidebars so `CYBER_AGENT` and `PROCESSOR` roles can seamlessly toggle between Counter Agent Desk (`/dashboard/agent`) and Processing Desk (`/dashboard/processor`) with 1 click.
- **Rationale**: Matches real-world cyber cafe workflow where 1 owner wears both hats.
- **Consequences**: RBAC allows dual desk navigation for `CYBER_AGENT` and `PROCESSOR` roles while keeping `ADMIN` separate.

---

## ADR 008: Shop UPI QR & Direct WhatsApp Payment Handoff

- **Date**: 2026-08-06
- **Status**: Accepted
- **Context**: Cafe owners want customers to pay via GPay/PhonePe/Paytm UPI QR codes and receive digital WhatsApp bills.
- **Decision**: Added `upiVpa` and `upiQrUrl` fields to `User` model, profile setting upload support, and formatted shop UPI IDs into automated WhatsApp reminder deep links (`getLedgerReminderMessage`).
- **Rationale**: Enables direct peer-to-peer customer-to-shop payment collection without intermediate gateway fees.
- **Consequences**: Reminders format custom WhatsApp messages containing total due and shop UPI ID.
