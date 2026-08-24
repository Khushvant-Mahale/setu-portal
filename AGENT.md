# AGENT.md - Setu Portal AI Constitution & Rules

Welcome to **Setu Portal**. You are operating as an AI developer on a production-grade e-seva service workflow platform. 

All agents MUST adhere strictly to the rules below before, during, and after making changes.

---

## 1. Before Modifying Code

Always read the codebase memory first:
- [`START_AGENT.md`](file:///c:/Users/ADMIN/Documents/Clients/Setu/START_AGENT.md) (Onboarding checklist)
- [`docs/ARCHITECTURE.md`](file:///c:/Users/ADMIN/Documents/Clients/Setu/docs/ARCHITECTURE.md) (System design & layer boundaries)
- [`docs/DESIGN_SYSTEM.md`](file:///c:/Users/ADMIN/Documents/Clients/Setu/docs/DESIGN_SYSTEM.md) (Styling tokens & aesthetic rules)
- [`docs/COMPONENT_REGISTRY.md`](file:///c:/Users/ADMIN/Documents/Clients/Setu/docs/COMPONENT_REGISTRY.md) (Existing component inventory)
- [`docs/SESSION_LOG.md`](file:///c:/Users/ADMIN/Documents/Clients/Setu/docs/SESSION_LOG.md) (Handover state)

---

## 2. Core Technical Constraints

### Architecture & Service Rule
- **Metadata-Driven Services**: NEVER create hardcoded custom page forms for new services. Services MUST be added via database metadata or configuration entries in `src/lib/services/`.
- **Layer Isolation**: Keep presentation components thin (`src/components`, `src/app`). Place business calculations, pricing, wallet ledger ops, and RBAC in `src/lib/`.
- **Database Access**: All database operations MUST use the Prisma client (`src/lib/prisma.ts`). Never write raw unescaped SQL unless explicitly authorized for migrations.

### Tech Stack Rules
- **Framework**: Next.js 15 App Router (`src/app`). Follow App Router conventions (Server Components by default, `'use client'` only when interactive state/hooks are required).
- **Styling**: Tailwind CSS + `clsx` + `tailwind-merge`. Do not install Tailwind v4 breaking configs or inline raw CSS files without standard directives.
- **Icons**: `lucide-react`. Do not import fontawesome or add duplicate svg icon packages.
- **Auth & Session**: Handled via JWT in HTTP-only cookies (`jose`, `src/lib/session.ts`, `src/lib/auth.ts`).

---

## 3. Workflow & Code Quality Standards

1. **Search Before Creating**: Check [`docs/COMPONENT_REGISTRY.md`](file:///c:/Users/ADMIN/Documents/Clients/Setu/docs/COMPONENT_REGISTRY.md) and search `src/components/` before adding any new component. Avoid duplicate UI elements.
2. **Never Rewrite Working Code Unnecessarily**: Refactor surgically. Keep existing docstrings and comments intact.
3. **No Dummy Fallbacks or Swallowed Exceptions**: Inspect error tracebacks directly. Resolve underlying contract mismatches instead of returning fake 0-byte arrays or empty fallback objects.
4. **Verification Requirement**: Never declare a task complete without running build/typecheck commands (`npx tsc --noEmit` or `npm run build`).

---

## 4. Documentation Protocol

Every completed feature or task MUST update memory:
- Log changes in [`docs/CHANGELOG_AGENT.md`](file:///c:/Users/ADMIN/Documents/Clients/Setu/docs/CHANGELOG_AGENT.md).
- Update current state in [`docs/SESSION_LOG.md`](file:///c:/Users/ADMIN/Documents/Clients/Setu/docs/SESSION_LOG.md).
- Log any bug fixes or learnings in [`docs/BUG_LOG.md`](file:///c:/Users/ADMIN/Documents/Clients/Setu/docs/BUG_LOG.md).
- Register new components in [`docs/COMPONENT_REGISTRY.md`](file:///c:/Users/ADMIN/Documents/Clients/Setu/docs/COMPONENT_REGISTRY.md).
