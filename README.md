# 🏢 ERP Distribution System
> Sistem ERP Distribusi Terintegrasi — PT Zen Multimedia Indonesia

[![Node.js](https://img.shields.io/badge/Node.js-22.x-green)](https://nodejs.org)
[![React](https://img.shields.io/badge/React-18.3-blue)](https://reactjs.org)
[![TypeScript](https://img.shields.io/badge/TypeScript-5.6-blue)](https://typescriptlang.org)
[![Prisma](https://img.shields.io/badge/Prisma-5.22-purple)](https://prisma.io)
[![PostgreSQL](https://img.shields.io/badge/PostgreSQL-16-blue)](https://postgresql.org)

---

## 🏗️ Arsitektur 5 Pilar

| Pilar | Modul | Status |
|-------|-------|--------|
| **Pilar 1** | Inventory & WMS, Logistics & Fleet, Quality Assurance | ✅ Schema + API |
| **Pilar 2** | Procurement & SCM, Sales & Distribution, Promo & Loyalty | ✅ Schema + API |
| **Pilar 3** | Supplier Portal, VMI, B2B Customer Portal | ✅ Schema |
| **Pilar 4** | Demand Forecasting, Reverse Logistics, BI Dashboard | ✅ Schema + Report API |
| **Pilar 5** | Finance & Accounting, MDM, Asset Management | ✅ Schema + API |

---

## 📁 Struktur Proyek

```
ERP-DISTRIBUTION/
├── backend/                    # Node.js + TypeScript + Express
│   ├── prisma/
│   │   ├── schema.prisma      # Database schema (50+ tabel)
│   │   └── seed.ts            # Data awal / demo
│   └── src/
│       ├── controllers/       # Business logic
│       ├── routes/            # API endpoints
│       ├── middleware/        # Auth, RBAC, Error handler
│       └── utils/             # Helpers, JWT, Logger
└── frontend/                  # React + TypeScript + Vite
    └── src/
        ├── api/               # API client (axios)
        ├── components/        # Reusable components
        ├── pages/             # Halaman per modul
        └── store/             # State management (Zustand)
```

---

## ⚡ Quick Start

### Prerequisites
- Node.js >= 18
- PostgreSQL 14+
- npm atau yarn

### 1. Setup Database PostgreSQL

```sql
CREATE DATABASE erp_distribution_db;
```

### 2. Backend Setup

```bash
cd backend

# Install dependencies
npm install

# Setup environment
cp .env.example .env
# Edit DATABASE_URL di .env sesuai konfigurasi PostgreSQL lokal

# Generate Prisma client
npm run prisma:generate

# Jalankan migration
npm run prisma:migrate

# Seed data awal
npm run prisma:seed

# Jalankan server (dev)
npm run dev
```

Backend berjalan di: **http://localhost:5000**

### 3. Frontend Setup

```bash
cd frontend

# Install dependencies
npm install

# Jalankan dev server
npm run dev
```

Frontend berjalan di: **http://localhost:5173**

---

## 🔑 Akun Default (Setelah Seed)

| Username | Password | Role | Cabang |
|----------|----------|------|--------|
| `superadmin` | `admin123` | Super Admin | Holding |
| `manager.jkt` | `admin123` | Branch Manager | Jakarta |
| `sales.jkt` | `admin123` | Sales Staff | Jakarta |
| `warehouse.bdg` | `admin123` | Warehouse Staff | Bandung |

---

## 🌐 API Endpoints Utama

```
POST   /api/auth/login              - Login
GET    /api/auth/me                 - Data user login
GET    /api/products                - List produk (search, filter)
GET    /api/inventory/stocks        - Posisi stok real-time
POST   /api/inventory/transfers     - Transfer antar cabang
POST   /api/inventory/expiry-alerts/scan - Scan expiry otomatis
GET    /api/sales/orders            - List sales order
POST   /api/sales/orders            - Buat SO baru
GET    /api/purchasing/orders       - List purchase order
POST   /api/purchasing/reorder-points/check - Check ROP otomatis
GET    /api/logistics/trips         - Trip planning
POST   /api/logistics/delivery-orders/:id/pod - Digital POD
GET    /api/reports/dashboard       - Executive dashboard
GET    /api/reports/slow-moving     - Laporan slow-moving
GET    /api/reports/stock-turnover  - Turnover ratio
```

---

## 🗄️ Schema Database

Total **50+ tabel** mencakup:

- `companies` — Hierarki Holding → Cabang
- `products` — 50.000+ SKU dengan barcode, batch, serial number
- `stocks` + `stock_movements` — Real-time inventory per bin
- `batches` + `expiry_alerts` — Track expiry date
- `purchase_orders` + `goods_receipts` + `landed_costs` — Full procurement cycle
- `sales_orders` + `delivery_orders` + `proof_of_deliveries` — Sales to POD
- `stock_transfers` — Inter-branch transfer dengan status In-Transit
- `cycle_countings` — Opname parsial ABC
- `promotions` + `loyalty_accounts` — Promo engine
- `journal_entries` + `invoices` + `payments` — Finance
- `assets` + `maintenance_schedules` — Asset management
- `audit_logs` — Full audit trail

---

## 🔐 RBAC (Role-Based Access Control)

Setiap endpoint dilindungi dengan:
1. **Authentication** — JWT Bearer Token
2. **Authorization** — Cek permission per `module + action`
3. **Company Isolation** — Staff cabang hanya bisa akses data cabangnya

---

## 📊 Business Intelligence Tersedia

- 📈 Executive Dashboard (real-time)
- 📦 Inventory Valuation
- 🐌 Slow Moving Report
- 🔄 Stock Turnover Ratio
- ⏰ AR Aging (Current, 1-30, 31-60, 61-90, 91+)
- ⚠️ Expiry Alert (Critical/Warning/Info)

---

## 🚀 Pengembangan Lanjutan

Modul yang siap dikembangkan berikutnya:
- [ ] Frontend halaman Produk dengan tabel 50K SKU (virtual scroll)
- [ ] Frontend AR Aging dengan chart
- [ ] Supplier Portal (login terpisah untuk vendor)
- [ ] B2B Customer Portal (pemesanan mandiri)
- [ ] Mobile App untuk driver (React Native / Flutter)
- [ ] Demand Forecasting engine (ML-based)
- [ ] Multi-currency support
- [ ] EDI / API integration ke marketplace

---

*Built with ❤️ by PT Zen Multimedia Indonesia — 2026*
