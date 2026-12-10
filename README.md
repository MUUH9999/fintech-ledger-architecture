# Double-Entry Ledger & Event-Driven FinTech Architecture

[[![CI](https://github.com/MUUH9999/fintech-ledger-architecture/actions/workflows/ci.yml/badge.svg)](https://github.com/MUUH9999/fintech-ledger-architecture/actions/workflows/ci.yml)](https://github.com/MUUH9999/fintech-ledger-architecture/actions/workflows/ci.yml/badge.svg)

A production-grade reference implementation demonstrating **financial-grade backend invariants** and a **strictly typed Next.js frontend**. Built with **NestJS, Prisma, PostgreSQL, Redis, and Next.js (App Router)**.

## Architectural Highlights

- **Immutable Double-Entry Ledger:** Every financial state change records balanced `DEBIT` and `CREDIT` journal lines inside a single ACID database transaction (`SERIALIZABLE` / row-level `FOR UPDATE` locks ordered deterministically to prevent deadlocks).
- **Idempotency & Replay Protection:** Mutating endpoints enforce `Idempotency-Key` headers backed by unique database constraints to prevent duplicate charges on network retries.
- **HMAC-SHA256 Webhook Verification:** Incoming payment provider webhooks are verified using constant-time `crypto.timingSafeEqual` signature checks and a 300-second timestamp drift window.
- **Maker-Checker Authorization:** High-value disbursements require dual-control approval where the approver (`checkerId`) is strictly enforced to differ from the initiator (`makerId`).
- **Automated Invariant Verification:** Integration & unit tests mathematically assert `SUM(Debits) == SUM(Credits)` and prevent self-approval violations.

## Repository Structure

```text
├── backend/
│   ├── prisma/schema.prisma          # Double-entry Journal, Account, and Idempotency models
│   ├── src/ledger/ledger.service.ts  # Atomic double-entry posting & maker-checker logic
│   ├── src/webhooks/hmac.guard.ts    # Constant-time HMAC-SHA256 webhook verification
│   └── test/ledger.invariant.spec.ts # Zero-sum ledger & maker-checker invariant tests
├── frontend/
│   └── src/app/page.tsx              # Typed ledger audit viewer & maker-checker UI
└── .github/workflows/ci.yml          # Automated typecheck and invariant test pipeline
```
