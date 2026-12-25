# BTS — Complete ERP/POS Platform

A production-ready, multi-branch restaurant management system (ERP/POS) built with React + TypeScript + Tailwind CSS frontend and NestJS + TypeORM + PostgreSQL backend. Designed for VPS hosting with Docker, PWA-first mobile support, and optional Windows Electron desktop app.

---

## Table of Contents

1. [Overview](#overview)
2. [Architecture](#architecture)
3. [Technology Stack](#technology-stack)
4. [Modules](#modules)
5. [Database Schema](#database-schema)
6. [Getting Started](#getting-started)
7. [Docker Deployment](#docker-deployment)
8. [Environment Variables](#environment-variables)
9. [API Endpoints](#api-endpoints)
10. [High-End Restaurant Features](#high-end-restaurant-features)
11. [Security](#security)
12. [Offline Support](#offline-support)
13. [Roadmap](#roadmap)
14. [License](#license)

---

## Overview

BTS is a complete, cloud-hosted restaurant management platform that runs from your own VPS. It supports mobile phones (PWA), Windows computers (PWA or Electron), and web browsers — all from a single shared frontend and centralized backend.

**Designed for:**
- Full-service restaurants, cafes, bakeries, QSR/fast food, cloud kitchens, hotel restaurants
- Single restaurant or multi-branch/SaaS deployment from day one
- Indian GST (CGST/SGST/IGST), UPI payments, Razorpay & Cashfree gateways
- Thermal receipt printers, kitchen printers, cash drawers, barcode scanners

---

## Architecture

```
┌─────────────┐      ┌─────────────┐      ┌─────────────┐
│  Windows    │      │  Mobile     │      │   Browser   │
│  POS/Admin  │      │  PWA (PWA)  │      │  PWA/Web    │
└──────┬──────┘      └──────┬──────┘      └──────┬──────┘
       │                   │                   │
       └───────────────────┴───────────────────┘
                         │
                    ┌────▼────┐
                    │ Nginx   │  (SSL, subdomain routing)
                    │ :80/443 │
                    └────┬────┘
                         │
              ┌──────────┴──────────┐
              │                     │
         ┌────▼────┐           ┌────▼────┐
         │  API    │           │  App    │
         │ :3000   │           │ :5173   │
         │ (NestJS)│           │ (React) │
         └────┬────┘           └────┬────┘
              │                     │
              └──────────┬──────────┘
                         │
                    ┌────▼────┐
                    │PostgreSQL│  (Permanent data)
                    │  Redis   │  (Cache & queues)
                    └──────────┘
```

**Multi-tenancy:** One owner account manages multiple branches. Each branch has independent menus, tables, employees, stock, and billing sequences.

**Device experiences:**
| Device | Technology | Experience |
|--------|-----------|------------|
| Android | PWA | Installable mobile app |
| iPhone | PWA | Mobile web app |
| Windows PC | PWA | Installable desktop app |
| Windows PC | Electron (optional) | Dedicated .exe |
| Any PC | Browser | Full web app |

---

## Technology Stack

| Layer | Technology |
|-------|-----------|
| Frontend | React 19 + TypeScript + Tailwind CSS v4 + Vite |
| Backend | NestJS + TypeScript + TypeORM |
| Database | PostgreSQL 15 |
| Cache & Queue | Redis 7 |
| Deployment | Docker + Docker Compose + Nginx |
| Mobile | PWA (installable, offline-first with IndexedDB sync) |
| Payments | Razorpay, Cashfree (server-side webhook verification) |
| Tax | GST (CGST/SGST/IGST/UTGST) |

---

## Modules

### A. POS — Point of Sale
Fast billing, dine-in/takeaway/delivery, table selection & transfers, item variations/add-ons, discounts/coupons, multiple payment methods, split bills, partial payments, GST tax calculation, hold/resume orders, reprint receipts, voids/refunds with manager approval, cash drawer management, barcode support, idempotency-key duplicate protection.

### B. Table & Floor Management
Visual floor plan, multiple floors/sections, table status (available/occupied/reserved/cleaning), waiter assignment, merge/split tables, order transfer, reservation management, guest count and dining duration.

### C. Kitchen Display System (KDS)
Separate kitchen stations, live prep queue, order priority & timers, item-level preparation status (pending/preparing/ready/rejected/delayed), ready notifications to waiters, kitchen performance reports.

### D. Menu Management
Categories/subcategories, products, images/descriptions, multiple prices per order type, variants/add-ons, combo meals, vegetarian/non-veg indicators, ingredients/allergens, time-based menus, happy-hour pricing, availability controls.

### E. Inventory & Stock Management
Raw materials, ingredient-wise stock, purchase orders, supplier management, goods received notes, stock transfers, adjustments, wastage tracking, recipe-based consumption, automatic stock deduction, low-stock notifications, batch/expiry tracking, physical verification.

### F. Recipe & Food Costing
Ingredient definitions with quantities, recipe cost calculation, selling price & food cost percentage, ingredient price change tracking, actual vs theoretical consumption, estimated gross profit per item.

### G. Customer & CRM
Customer profiles, order history, loyalty points, membership levels, coupons, birthday offers, feedback, credit tracking.

### H. Online Ordering & Delivery
Public restaurant website, digital menu, QR-code table ordering, customer registration, online cart/checkout, payment integration, delivery/pickup options, delivery charges & zones, order tracking, acceptance/rejection, delivery partner assignment, WhatsApp notifications, GST invoices.

### I. Purchase & Supplier Management
Supplier database, requisitions, purchase orders, invoices, payments, outstanding balances, price history, supplier reports.

### J. Accounts & Finance
Daily sales summary, cash/bank transactions, expenses, cash in/out, payment reconciliation, tax reports (GST), P&L, shift closing, cashier reconciliation, outstanding balances.

### K. Employee & Staff Management
Profiles, role-based permissions, attendance, shift scheduling, login/logout, cashier/waiter assignment, activity logs, salary/payroll, performance reports.

### L. Reports & Analytics
Sales by period/item/category/employee/payment method, best/slow-moving items, inventory valuation, food cost/wastage, expenses/profitability, hourly trends, branch comparisons.

---

## High-End Restaurant Features

### Wine Cellar & Sommelier
- Wine inventory with type (red/white/rosé/sparkling/champagne/dessert), region, vintage, producer, varietal
- Bottle & glass pricing, stock tracking, reorder points
- Sommelier picks, wine-food pairing suggestions, low-stock alerts

### Allergen & Dietary Management
- 14 allergen types (gluten, dairy, nuts, shellfish, etc.)
- 12 dietary preferences (vegan, vegetarian, keto, halal, kosher, gluten-free, etc.)
- Per-item allergen/dietary tags, cross-check for orders, menu grouping by course

### VIP Guest Management
- Tier system (silver/gold/platinum/black) with auto-upgrade by lifetime spend
- Guest profiles with favorite table/wine/dish, dietary restrictions, allergies, birthday/anniversary
- Loyalty tracking, visit count, personalized notes

### Table Turnover Analytics
- Covers, revenue, duration per table
- Turnover reports with date filtering
- Revenue by hour visualization

---

## Database Schema

9 migration files under `database/`:
- `001_schema_multi_tenant.sql` — restaurants, branches, users, roles, permissions, assignments
- `002_schema_menu.sql` — categories, items, variants, add-ons
- `003_schema_dining_pos.sql` — floors, sections, tables, orders, items, payments, tax config
- `004_schema_inventory.sql` — stock items, batches, adjustments, transfers, wastage, recipes
- `005_schema_procurement.sql` — suppliers, requisitions, purchase orders, invoices
- `006_schema_staff_crm.sql` — customers, loyalty, employees, shifts, attendance
- `007_schema_delivery.sql` — zones, partners
- `008_schema_audit.sql` — full audit trail
- `009_seed_demo.sql` — demo restaurant (Spice Junction, MG Road branch)

All 42 tables include `restaurant_id`/`branch_id` multi-tenancy, `updated_at`/`version` for offline-sync conflict resolution, foreign keys, check constraints, and indexes.

---

## Getting Started

### Prerequisites
- Docker & Docker Compose
- Node.js 20+ (for local development without Docker)

### Option 1: Docker (Recommended)

```bash
# Clone or extract the project
cd restaurant-os

# Configure environment
cp .env.example .env
# Edit .env with your settings (JWT_SECRET, DB credentials, Razorpay/Cashfree keys, GST number)

# Add domains to /etc/hosts
echo "127.0.0.1 app.local api.local order.local admin.local" | sudo tee -a /etc/hosts

# Generate self-signed SSL certs (for dev)
mkdir -p nginx/ssl
openssl req -x509 -nodes -days 365 -newkey rsa:2048 \
  -keyout nginx/ssl/key.pem -out nginx/ssl/cert.pem \
  -subj "/C=IN/ST=Karnataka/L=Bengaluru/O=RestaurantOS/CN=localhost"

# Start all services
docker-compose up --build

# Access:
#   http://app.local          — Frontend PWA
#   http://api.local          — Backend API
#   http://order.local        — Customer ordering
#   http://admin.local        — Platform administration
```

### Option 2: Local Development

```bash
# Backend
cd backend
npm install
npm run start:dev   # NestJS on :3000

# Frontend
cd frontend
npm install
npm run dev         # Vite on :5173

# Database
docker run --name postgres-rm -e POSTGRES_PASSWORD=restaurant_pass -e POSTGRES_DB=restaurant_os -p 5432:5432 -d postgres:15-alpine
docker run --name redis-rm -p 6379:6379 -d redis:7-alpine
```

### Default Login
| Role | Email | Password |
|------|-------|----------|
| Super Admin | admin@example.com | Admin@123 |
| Staff | staff@example.com | Staff@123 |
| Customer | customer@example.com | Customer@123 |

---

## Environment Variables

See `.env.example` for all required variables. Key sections:

```ini
# Database
POSTGRES_PASSWORD=restaurant_pass
DATABASE_URL=postgresql://restaurant_user:restaurant_pass@localhost:5432/restaurant_os

# Redis
REDIS_URL=redis://localhost:6379

# JWT
JWT_SECRET=your-super-secret-change-in-production
FRONTEND_URL=http://app.local

# GST (India)
GSTIN=29ABCDE1234F1Z5
GST_STATE_CODE=29

# Payments (Razorpay & Cashfree)
RAZORPAY_KEY_ID=your_key_id
RAZORPAY_KEY_SECRET=your_key_secret
RAZORPAY_WEBHOOK_SECRET=your_webhook_secret
CASHFREE_APP_ID=your_app_id
CASHFREE_SECRET_KEY=your_secret_key
CASHFREE_WEBHOOK_SECRET=your_webhook_secret

# Subdomains
API_URL=http://api.local
ORDER_URL=http://order.local
ADMIN_URL=http://admin.local
```

---

## API Endpoints

All backend APIs are under `/api/v1/`:

| Module | Endpoints |
|--------|-----------|
| Auth | `/auth/register`, `/auth/login`, `/auth/refresh`, `/auth/logout`, `/auth/me` |
| Orders | `/orders`, `/orders/:id`, `/orders/track/:orderNumber`, `/orders/:id/accept`, `/orders/:id/reject`, `/orders/:id/status`, `/orders/:id/assign-delivery` |
| Payments | `/payments/create-order`, `/webhooks/razorpay`, `/webhooks/cashfree` |
| Invoices | `/invoices/settings`, `/invoices/generate/:orderId`, `/invoices/:orderId`, `/invoices/:orderId/pdf` |
| Delivery | `/delivery/zones`, `/delivery/my-deliveries` |
| Wine | `/wine`, `/wine/:id`, `/wine/:id/stock`, `/wine/sommelier-picks`, `/wine/low-stock`, `/wine/pairing` |
| Allergen | `/allergen/allergen`, `/allergen/:menuItemId`, `/allergen/dietary`, `/allergen/course`, `/allergen/menu-by-course`, `/allergen/check-allergens` |
| VIP | `/vip`, `/vip/:id`, `/vip/spend/:id`, `/vip/turnover`, `/vip/tasting-menu`, `/vip/by-tier` |
| Accounts | `/accounts/daily-sales`, `/accounts/cash-bank`, `/accounts/expenses`, `/accounts/tax-reports`, `/accounts/shift-closings`, `/accounts/cashier-reconciliations`, `/accounts/supplier-balances` |
| Staff | `/staff/employees`, `/staff/attendance`, `/staff/shift-schedules`, `/staff/login-logout`, `/staff/assignments`, `/staff/payroll`, `/staff/performance` |
| Reports | `/reports/sales-daily-weekly-monthly`, `/reports/sales-by-item`, `/reports/item-movement`, `/reports/inventory-valuation`, `/reports/food-cost-wastage`, `/reports/expenses-profitability`, `/reports/hourly-sales-trend`, `/reports/branch-comparison` |

---

## Security

- HTTPS everywhere (Nginx SSL termination)
- Password hashing with bcryptjs
- Role-Based Access Control (RBAC) with 10 roles
- Login rate limiting (5 attempts / 15 min per IP+email)
- JWT access tokens (15 min) + refresh tokens (7 days) with rotation
- Multi-tenant restaurant/branch isolation enforced by middleware
- Database restricted to internal services only
- Audit trails for all billing/financial changes (actor, action, module, entity, old/new values, IP, timestamp)
- Server-side payment webhook signature verification (not client success screens)
- Idempotency keys for duplicate order/payment protection

---

## Offline Support

The PWA includes deliberate offline functionality:
- IndexedDB local storage for orders, tables, menu, sync queue
- Service worker with navigation fallback and cache-first assets
- Background sync when connectivity returns
- Conflict resolution using `updated_at`/`version` columns
- Not merely page caching — actual order storage and synchronization

---

## CI/CD

GitHub Actions workflow (`.github/workflows/ci.yml`):
- Backend: `npm ci` → `npm run lint` → `npm test` → `npm run build`
- Frontend: `npm ci` → `npm run lint` → `npm run build` → `npm test`
- Docker image builds for backend and frontend
- PostgreSQL 15 + Redis 7 service containers for tests

---

## Roadmap

| Phase | Deliverables | Duration |
|-------|-------------|----------|
| 1 | Architecture, database, login | 2 weeks |
| 2 | POS, menu, billing | 3 weeks |
| 3 | Tables, kitchen, printers | 3 weeks |
| 4 | Inventory, recipes, purchasing | 3 weeks |
| 5 | Customers, delivery, QR ordering | 2 weeks |
| 6 | Accounts, staff, reports | 3 weeks |
| 7 | Mobile, offline, Windows packaging | 2 weeks |
| 8 | Testing, security, VPS deployment | 2 weeks |

**Estimated total: 20 weeks**

---

## License

Proprietary — BTS. All rights reserved.

---

## Support

For deployment assistance, VPS configuration, or custom feature requests, contact the development team.

*Built with NestJS, React, PostgreSQL, Docker, and ❤️ for restaurant operations.*
