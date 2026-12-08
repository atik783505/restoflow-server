# Restoflow — Agent Guide
Restaurant management SaaS. Spec: user-provided restoflow-final (sections 1-8).
## Structure
- apps/super-admin — Next.js, tenant provisioning (port 3001)
- apps/restaurant-web — Next.js shared dashboard per tenant via NEXT_PUBLIC_TENANT_ID (port 3000)
- services/api — Express + Prisma + MongoDB (port 5000)
Frontend and backend are separate folders. Design: dark green #0B3D2E sidebar, orange #F97316 accent, cream background.
## Rules (DO NOT break)
- Roles SUPER_ADMIN/ADMIN/COUNTER/GENERAL. GENERAL cannot log in (no credentials). 403 unauthorized/cross-branch.
- Archive branches, never hard-delete. Archived: no new orders/bookings, still in historical reports.
- Orders never hard-deleted; VOIDED/REFUNDED need reason, excluded from net revenue.
- POS: active menu only, snapshot name+unit price, split payments sum == total, customerPhone optional, sequential receipt number.
- Bookings: default 90 min, overlap 409 (existing.startAt < newEnd && existing.endAt > newStart), fee ADVANCE vs CHARGE.
- Finance: Asia/Dhaka, business-day cutoff default 4, day/week/month.
- Tenancy: shared MongoDB, tenantId on roots (branches/users/menu), Super Admin no tenant. No host-header routing.
- EdgeStore buckets tenantLogos/staffAvatars, route in Next apps, client sends only URL to Express.
## Non-goals — do NOT build
KDS/waiter handheld, online payment gateways, inventory/recipes/wastage, customer delivery app, SMS/WhatsApp.
## Secrets
Never commit .env. Only .env.example. Never invent real Mongo/EdgeStore/JWT keys.
