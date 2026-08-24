# COMPONENT_REGISTRY.md - Setu Portal Component Index

This document provides a searchable catalog of all reusable UI components, layout wrappers, and contexts in **Setu Portal**. 

> **RULE FOR AGENTS**: Before creating any new component, check this registry to prevent duplication!

---

## 1. Shared Layout & Shell Components

| Component | Location | Description / Purpose | Key Props / Context |
|---|---|---|---|
| `Sidebar` | `src/components/dashboard/sidebar.tsx` | Collapsible role-based navigation sidebar | `role: Role`, `isOpen: boolean` |
| `Header` | `src/components/dashboard/header.tsx` | Top bar with search, wallet balance, language picker | `user: User` |
| `NotificationsPopover` | `src/components/dashboard/notifications-popover.tsx` | Popover dropdown showing live user notifications | Reads `/api/notifications` |
| `CountProvider` | `src/components/dashboard/count-provider.tsx` | Context provider supplying live badge counts for sidebar | `useCounts()` hook |

---

## 2. Portal & Dynamic Service Components

| Component | Location | Description / Purpose | Key Props / Context |
|---|---|---|---|
| `ServiceCard` | `src/components/portal/service-card.tsx` | Card displaying individual service tile in catalog | `service: Service` |
| `DynamicFormField` | `src/components/portal/dynamic-form-field.tsx` | Dynamic renderer for TEXT, SELECT, DATE, FILE inputs | `field: ServiceField`, `register: UseFormRegister` |
| `ApplicationStatusBadge` | `src/components/portal/application-status-badge.tsx` | Status pill badge (e.g. APPROVED, UNDER_REVIEW) | `status: ApplicationStatus` |
| `DocumentViewerModal` | `src/components/portal/document-viewer-modal.tsx` | Modal dialog rendering PDF or image preview | `documentId: string`, `isOpen: boolean`, `onClose: () => void` |
| `CustomerSelectModal` | `src/components/portal/customer-select-modal.tsx` | Modal for Cyber Agents to pick customer for application | `onSelectCustomer: (customer: CustomerProfile) => void` |
| `RazorpayCheckoutButton` | `src/components/portal/razorpay-checkout-button.tsx` | Button triggering Razorpay modal for wallet recharge | `amount: number`, `onSuccess: () => void` |
| `CyberAgentSidebar` | `src/components/dashboard/agent/cyber-agent-sidebar.tsx` | Agent sidebar with 1-click Processing Desk toggle | `currentPath: string` |
| `ProcessorSidebar` | `src/components/dashboard/processor/processor-sidebar.tsx` | Processor sidebar with 1-click Counter Agent Desk toggle | `currentPath: string` |
| `ServiceSelector` | `src/components/dashboard/agent/service-selector.tsx` | Dynamic UMANG-style service selector grid | Category filters, search pulse glow |
| `UtilityToolCard` | `src/components/dashboard/agent/utility-tool-card.tsx` | Card launcher for utility tools (PDF, Photo, Compress) | `iconName: string`, `href: string` |

---

## 3. Public & Utility Components

| Component | Location | Description / Purpose | Key Props / Context |
|---|---|---|---|
| `GoogleTranslate` | `src/components/google-translate.tsx` | Widget embedding Google Translate for En/Mr/Hi | Client-side widget |
