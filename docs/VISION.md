# VISION.md - Setu Portal Product Vision & Strategy

## Product Overview

**Setu Portal** is a workflow-driven Maharashtra e-seva platform serving citizens, cyber agents, document processors, and administrative managers. 

The portal digitizes public service delivery (government certificates, licenses, scheme applications, identity updates, and citizen document management), making government service processing transparent, wallet-funded, fast, and accessible across desktop and mobile interfaces.

---

## Target User Roles & Workflow Ecosystem

```
+------------------+         +--------------------+         +--------------------+         +-------------------+
|  Citizen / User  |  ---->  | Cyber Agent (Kiosk)|  ---->  | Document Processor |  ---->  | Super Admin       |
|                  |         |                    |         |                    |         |                   |
| - Browse Services|         | - Assisted Filing  |         | - Verification     |         | - Master Data     |
| - Track App State|         | - Customer Profiles|         | - Doc Inspection   |         | - Service Pricing |
| - Reminders/Vault|         | - Wallet Ledger    |         | - Status Lifecycle |         | - User Mgmt / RBAC|
+------------------+         +--------------------+         +--------------------+         +-------------------+
```

### 1. Citizen / User (`USER`)
- Direct public access to service catalog and application tracking.
- Personal document vault (`CustomerDocument`).
- Expiry reminders for renewed certificates (income certificates, licenses).

### 2. Cyber Agent / Kiosk (`CYBER_AGENT`)
- Assisted application filing on behalf of local citizens.
- Managed customer directory (`CustomerProfile`) and customer document vault.
- Pre-funded wallet (`AgentWallet`) with Razorpay recharge and automated per-service debiting.
- Revenue ledger (`AgentLedgerEntry`) for tracking customer charges vs system fees.

### 3. Document Processor (`PROCESSOR`)
- Operational queue for reviewing submitted application fields and uploaded documents.
- Action triggers for marking application status: `SUBMITTED` -> `UNDER_REVIEW` -> `APPROVED` / `REJECTED` / `ACTION_REQUIRED`.
- Document output generation (PDF certificate upload / template generation).

### 4. Admin (`ADMIN`)
- System-wide governance, user activation, and role assignments.
- Service management: pricing, fee splits (`FeeSplitSetting`), dynamic form fields, and required document rules.
- Location master data administration (Districts, Talukas, Villages).
- Operational reporting and export audits.

---

## Core Value Propositions

1. **Metadata-Driven Service Engine**: New e-seva services can be introduced dynamically without code deployment by configuring service fields, validation rules, pricing, and required document types.
2. **Unified Assisted Ecosystem**: Enables non-digital citizens to get applications filed through cyber agents while maintaining transparent status history and automated SMS/WhatsApp alerts.
3. **Pre-Funded Wallet & Fee Split**: Instant processing fee clearance with automated commission and system split accounting.
