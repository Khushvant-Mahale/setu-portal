# TASK_QUEUE.md - Project Task Backlog & Operational Roadmap

## Priority 1: Immediate Sprint (Freemium PLG & AWS Infrastructure)

- [x] Establish Codebase Memory Architecture (`AGENT.md`, `START_AGENT.md`, `docs/`).
- [x] Implement Freemium PLG Instant Onboarding & Wallet Bypass (`src/lib/auth.ts`, `src/lib/agent-wallet.ts`).
- [x] Implement Dual-Desk Workspace Switcher (`/dashboard/agent` ↔ `/dashboard/processor`).
- [x] Integrate Shop UPI QR Code Upload & WhatsApp KhataBook Payment Handoff.
- [x] Deploy portal stack to AWS EC2 (`13.232.45.49`) with Docker Compose + Caddy SSL.
- [x] Set up local PostgreSQL container environment (`setu-local-db`) and seed 44,809 Maharashtra location records.
- [x] Fix Next.js Edge Runtime `process.exit(1)` and `server-only` package import bugs.
- [x] Verify production build (`npm run build`) and start production server (`npm run start`).

---

## Priority 2: Next Sprint (Wallet & Ledger Enhancements)

- [ ] Add automated Razorpay webhook signature verification helper in production environment.
- [ ] Implement PDF export for Agent Customer Charging Ledger (`/cyber-agent/ledger`).
- [ ] Add SMS notification integration via 2Factor API for application status transitions (`APPROVED`, `REJECTED`, `ACTION_REQUIRED`).

---

## Priority 3: Mobile & Android WebView Shell Optimization

- [ ] Optimize mobile bottom bar navigation in `android-wrapper`.
- [ ] Enable native document scanner trigger in Android wrapper for document uploads.

---

## Priority 4: Future Backlog

- [ ] Support multi-language PDF certificate output generation via `pdf-lib` / `docxtemplater`.
- [ ] Add bulk application export to CSV/Excel for Admin reports.
