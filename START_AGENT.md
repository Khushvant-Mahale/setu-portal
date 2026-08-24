# START_AGENT.md - AI Agent Onboarding Protocol

Welcome AI Agent. Before performing any code changes, inspect and follow this exact onboarding sequence.

---

## Onboarding Sequence

### Step 1: Read Constitution & Rules
- Read [`AGENT.md`](file:///c:/Users/ADMIN/Documents/Clients/Setu/AGENT.md)
- Ensure compliance with anti-duplication, dynamic service architecture, and test verification rules.

### Step 2: Read Current Project State
- Read [`docs/SESSION_LOG.md`](file:///c:/Users/ADMIN/Documents/Clients/Setu/docs/SESSION_LOG.md)
- Identify current phase, active blockers, and completed features.

### Step 3: Inspect Task Backlog & Requirements
- Read [`docs/TASK_QUEUE.md`](file:///c:/Users/ADMIN/Documents/Clients/Setu/docs/TASK_QUEUE.md)
- Verify task scope against user prompt before writing code.

### Step 4: Check Architecture & Dynamic Service Rules
- Read [`docs/ARCHITECTURE.md`](file:///c:/Users/ADMIN/Documents/Clients/Setu/docs/ARCHITECTURE.md)
- Read [`docs/CONTENT_MODEL.md`](file:///c:/Users/ADMIN/Documents/Clients/Setu/docs/CONTENT_MODEL.md)
- **CRITICAL MVP RULE**: Never create a static form component for a new service! Add service definitions via data in `src/lib/services/` and database configuration.

### Step 5: Check Component Registry
- Read [`docs/COMPONENT_REGISTRY.md`](file:///c:/Users/ADMIN/Documents/Clients/Setu/docs/COMPONENT_REGISTRY.md)
- Prevent duplicating components (e.g. search before creating a new Modal, Card, or Input wrapper).

### Step 6: Review Decision Log & Known Bugs
- Read [`docs/DECISIONS.md`](file:///c:/Users/ADMIN/Documents/Clients/Setu/docs/DECISIONS.md) to understand *why* architectural choices were made.
- Read [`docs/BUG_LOG.md`](file:///c:/Users/ADMIN/Documents/Clients/Setu/docs/BUG_LOG.md) to avoid repeating past mistakes.

---

## Completion Protocol

No task or feature is complete until:
1. Code changes are written cleanly.
2. Build/type verification passes (`npm run build` or `npx tsc --noEmit`).
3. Memory files are updated (`SESSION_LOG.md`, `CHANGELOG_AGENT.md`, `TASK_QUEUE.md`, `COMPONENT_REGISTRY.md` if components were added).
