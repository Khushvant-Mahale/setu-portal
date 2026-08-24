# COMPONENT_MAP.md - Setu Portal Component Map & Topology

## 1. Application Layout & Route Architecture

```
src/app/
├── layout.tsx                     ← Root HTML Shell & Font Configuration
├── page.tsx                       ← Public Portal Landing Page & Service Discovery
├── middleware.ts                  ← JWT Auth & Role Access Guard
│
├── (auth)/                        ← Unauthenticated Authentication Flows
│   ├── login/page.tsx             ← User / Agent / Processor / Admin Login
│   ├── register/page.tsx          ← Citizen & Agent Onboarding
│   └── verify-otp/page.tsx        ← 2Factor OTP Verification Step
│
└── (dashboard)/                   ← Authenticated Workspace Shell
    ├── layout.tsx                 ← Shared Sidebar & Header Wrapper
    │
    ├── user/                      ← Citizen Workspace
    │   ├── page.tsx               ← Application Overview & Expiry Reminders
    │   ├── applications/page.tsx  ← Submitted Applications List
    │   ├── apply/[serviceId]/     ← Dynamic Application Form Flow
    │   └── documents/page.tsx     ← Personal Document Vault
    │
    ├── cyber-agent/               ← Cyber Agent / Kiosk Workspace
    │   ├── page.tsx               ← Agent Metrics & Recent Submissions
    │   ├── customers/page.tsx     ← Customer Profiles & Document Vault
    │   ├── wallet/page.tsx        ← Wallet Balance, Razorpay Recharge & Debits
    │   ├── apply/[serviceId]/     ← Assisted Customer Application Form
    │   ├── ledger/page.tsx        ← Customer Charging Ledger
    │   └── reminders/page.tsx     ← Renewal & Follow-up Reminders
    │
    ├── processor/                 ← Document Processor Workspace
    │   ├── page.tsx               ← Assignment Queue Summary
    │   ├── queue/page.tsx         ← Actionable Applications Queue
    │   └── review/[id]/page.tsx   ← Field & Document Verification Workbench
    │
    └── admin/                     ← Platform Admin Workspace
        ├── page.tsx               ← System Metrics & User Overview
        ├── services/page.tsx      ← Dynamic Service Builder & Pricing Config
        ├── fee-splits/page.tsx    ← Fee Split Percentage Management
        ├── users/page.tsx         ← User Verification & Role Management
        ├── master-data/page.tsx   ← District/Taluka/Village Location Master
        └── reports/page.tsx       ← Application & Revenue Export Engine
```

---

## 2. Shared Component Hierarchy

```
src/components/
├── dashboard/
│   ├── sidebar.tsx                ← Collapsible Navigation Bar (Role Scoped)
│   ├── header.tsx                 ← Top Bar with Profile, Wallet & Translation
│   ├── notifications-popover.tsx  ← Real-time Notifications Bell & Dropdown
│   └── count-provider.tsx         ← Dynamic Queue & Counter Context Provider
│
├── portal/
│   ├── service-card.tsx           ← Service Item Tile in Catalog
│   ├── dynamic-form-field.tsx     ← Dynamic Input Renderer (Text, Select, File)
│   ├── application-status-badge.tsx← Status Pill Badge
│   ├── document-viewer-modal.tsx  ← Inline PDF/Image Preview Modal
│   ├── customer-select-modal.tsx  ← Agent Customer Selection Modal
│   └── razorpay-checkout-button.tsx← Client Razorpay Payment Trigger
│
└── google-translate.tsx           ← Language Switcher Widget
```

---

## 3. Client State & Context Flow

- **Auth Context**: Provided via HTTP-only JWT cookies decoded on server side per request in layouts.
- **Sidebar Count Context**: `CountProvider` fetches sidebar counters (`GET /api/agent/sidebar-counts`) to highlight pending reviews, reminders, and unread notifications.
- **Dynamic Services Context**: Service fields and document requirements fetched from `src/lib/services/` or `GET /api/services/[id]` and rendered via `DynamicFormField`.
