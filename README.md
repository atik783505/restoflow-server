# Restoflow Server — Restaurant Management API

Backend for **Restoflow**, a practice-grade multi-tenant restaurant management SaaS.
Frontend lives in the companion repo: **restoflow-client** (Next.js apps:
restaurant-web + super-admin).

Stack: **Express.js + Prisma + MongoDB**, JWT auth with bcrypt-hashed passwords.

## What it does

- **Auth & roles** — `SUPER_ADMIN` (tenants + first ADMIN), `ADMIN`
  (branches/staff/menu/finance), `COUNTER` (own branch only: bookings, POS,
  receipts, void/refund — 403 cross-branch/finance), `GENERAL` (roster/profile
  only, cannot log in, no credentials stored).
- **Tenancy** — one shared MongoDB; `tenantId` on tenant-owned roots
  (branches, users, menu), scope derived from branch/user. Super Admin has no tenant.
- **Branches** — archive instead of hard-delete; archived branches take no new
  orders/bookings but remain in historical reports.
- **Staff** — COUNTER with login / GENERAL without account; profile fields
  (avatar URL, name, phone, home address, designation, notes); branch transfer
  does not rewrite past orders.
- **Menu & tables** — menu items with `isActive` toggle (POS sells active only);
  dining tables with unique code per branch + capacity.
- **Counter POS** — items + quantities, optional `customerPhone` (never blocks),
  split payments `CASH/BKASH/NAGAD/CARD` whose sum must equal the total, item
  name + unit-price snapshots, sequential receipt numbers (`RF-000001`…),
  orders never hard-deleted, `VOIDED`/`REFUNDED` require a reason.
- **Table bookings** — `startAt`/`endAt` (default 90 minutes), overlapping
  bookings blocked with `409`, optional fee `ADVANCE` (credited to bill) vs
  `CHARGE` (standalone), `BOOKED -> SEATED -> COMPLETED` or `CANCELLED`.
- **Finance** — branch/all + day/week/month, `Asia/Dhaka` timezone, configurable
  business-day cutoff hour (default `4`), gross paid sales, order count, average
  order value, payment-method totals, void/refund totals excluded from net,
  booking fees split ADVANCE vs CHARGE. ADMIN only.

Non-goals: no online payment gateways (bKash/Nagad/Card are manually-recorded
counter methods), no KDS, no inventory, no customer delivery app, no SMS/WhatsApp.

## Run locally

You need Node.js 20+ and a MongoDB database (Atlas free tier works).

```bash
cp .env.example .env   # fill DATABASE_URL (Atlas) + a long random JWT_SECRET
npm install
npx prisma generate
npx prisma db push
npm run seed           # prints the demo Tenant ID — copy it for the frontend
npm run dev            # http://localhost:5000  (GET /api/health)
```

## Environment variables

See `.env.example`: `DATABASE_URL`, `JWT_SECRET`, `PORT` (5000), `CORS_ORIGIN`,
`BUSINESS_DAY_CUTOFF_HOUR` (default `4`). Only `.env.example` is committed —
never commit a real `.env`.

## Demo accounts (seed only — change before real use)

| Role | Email | Password |
|---|---|---|
| SUPER_ADMIN | `super@restoflow.app` | `Super123!` |
| ADMIN | `admin@demo.com` | `Admin123!` |
| COUNTER | `counter@demo.com` | `Counter123!` |
| GENERAL | — (Demo Waiter, no login) | — |

Seed also creates: Demo Restaurant tenant, Main Branch, 4 menu items, tables T-01…T-08.

## Verification status

`node --check` passed on all JS files and grep checks confirmed the role/booking/
payment rules in the build environment; a full live run (`npm install`, Prisma
generate/db push, seed, API run) was not executed there due to network failures.
Run the commands above locally to verify end-to-end.
