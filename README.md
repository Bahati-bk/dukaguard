# 🌿 DukaGuard — Agricultural Input Authentication & Dealer Trust Platform

> Protecting Ugandan farmers from counterfeit agricultural inputs through CV-powered verification, crowd-sourced reporting, and dealer trust scoring.

![Next.js](https://img.shields.io/badge/Next.js-16-black?logo=next.js)
![TypeScript](https://img.shields.io/badge/TypeScript-5-blue?logo=typescript)
![Tailwind CSS](https://img.shields.io/badge/Tailwind_CSS-4-38bdf8?logo=tailwindcss)
![Prisma](https://img.shields.io/badge/Prisma-6-2d3748?logo=prisma)
![License](https://img.shields.io/badge/License-MIT-green)

---

## 📖 Overview

DukaGuard is a comprehensive platform designed to combat counterfeit agricultural inputs (seeds, fertilizers, pesticides, veterinary products) in Uganda. It serves four key user roles:

- **Farmers (P1)** — Scan product labels to verify authenticity, report suspected fakes
- **Dealers (P2)** — View their trust scores, manage verification history
- **Brands / Manufacturers (P3)** — Monitor product authenticity, receive fraud alerts
- **Regulators (P4)** — Track risk across districts, manage investigation queue

### Key Features

| Feature | Description |
|---------|-------------|
| **Product Verification** | Three methods: CV scan, official code lookup, composite scoring |
| **Trust Scoring** | Algorithm-based dealer trust scores with contributing factors |
| **Crowd Reporting** | Farmers report suspected counterfeit products with geo-location |
| **Batch Tracking** | Full batch lifecycle management with recall support |
| **Risk Heatmaps** | District-level risk visualization for brands and regulators |
| **USSD Support** | Offline-friendly verification via USSD (feature-phone compatible) |
| **Bilingual** | English & Luganda (local language support) |
| **ML Model Management** | Version tracking for on-device CV models |

---

## 🚀 Quick Start

### Prerequisites

- **[Bun](https://bun.sh/)** (recommended) or Node.js 18+
- A terminal / command prompt

### 1. Clone & Install

```bash
git clone https://github.com/Bahati-bk/dukaguard.git
cd dukaguard
bun install
```

### 2. Set Up the Database

```bash
# Generate the Prisma client
npx prisma generate

# Push the schema to create SQLite tables
npx prisma db push

# Seed with 432 demo records (27 users, 6 dealers, 11 products, 241 verifications, 100 reports...)
bunx tsx prisma/seed.ts
```

### 3. Start the Dev Server

```bash
bun run dev
```

The app will be available at **http://localhost:3000**.

---

## 📁 Project Structure

```
dukaguard/
├── prisma/
│   ├── schema.prisma        # 10 models: User, Dealer, Brand, Product, etc.
│   └── seed.ts              # 432 demo records across all tables
├── db/
│   └── custom.db            # SQLite database (created by prisma db push)
├── public/
│   ├── logo.svg
│   └── robots.txt
├── src/
│   ├── app/
│   │   ├── layout.tsx        # Root layout with ThemeProvider, Toaster
│   │   ├── page.tsx          # SPA entry — DashboardLayout + 9 views
│   │   ├── globals.css       # Tailwind + custom CSS variables + animations
│   │   └── api/v1/
│   │       ├── stats/              # GET platform-wide KPIs
│   │       ├── verifications/      # GET/POST verification events
│   │       ├── reports/            # GET/POST crowd reports + status updates
│   │       ├── dealers/            # GET dealers with trust scores
│   │       ├── products/           # GET products + batches
│   │       ├── brands/             # GET brands, detail, alerts, heatmap
│   │       ├── regulator/          # GET risk queue
│   │       ├── model-versions/     # GET/POST ML model versions
│   │       └── ussd/               # GET/POST USSD session simulation
│   ├── components/
│   │   ├── dashboard/
│   │   │   ├── dashboard-layout.tsx     # Green nav bar, tabs, footer
│   │   │   ├── overview-view.tsx        # KPIs, verification table, reports
│   │   │   ├── brand-dashboard.tsx      # Brand-specific analytics
│   │   │   ├── regulator-dashboard.tsx  # Risk queue, district filters
│   │   │   ├── dealer-view.tsx          # Dealer directory + trust scores
│   │   │   ├── product-catalog.tsx      # Product browser with categories
│   │   │   ├── reports-view.tsx         # Report management + status updates
│   │   │   ├── batch-lookup.tsx         # Batch code lookup tool
│   │   │   ├── verification-sim.tsx     # Simulate CV/code/composite verify
│   │   │   ├── model-version-mgmt.tsx   # ML model version management
│   │   │   ├── welcome-banner.tsx       # Greeting + quick actions
│   │   │   ├── notification-bell.tsx    # Alert dropdown
│   │   │   ├── settings-panel.tsx       # Role/district/theme settings
│   │   │   ├── login-dialog.tsx         # Phone OTP login dialog
│   │   │   ├── activity-timeline.tsx    # Recent activity feed
│   │   │   ├── dealer-comparison.tsx    # Side-by-side dealer compare
│   │   │   ├── report-counterfeit-dialog.tsx
│   │   │   └── ussd-simulator.tsx       # Feature-phone USSD flow
│   │   ├── charts/
│   │   │   ├── overview-charts.tsx      # Recharts visualizations
│   │   │   └── market-intelligence.tsx  # Brand analytics charts
│   │   ├── shared/
│   │   │   ├── table-search-bar.tsx
│   │   │   └── export-csv-button.tsx
│   │   └── ui/                     # 40+ shadcn/ui components (New York style)
│   ├── services/
│   │   ├── dashboard.ts          # Stats, heatmap, alerts, risk queue
│   │   ├── trust-score.ts        # Trust score computation + risk ranking
│   │   ├── verification.ts       # Verification CRUD + scoring
│   │   └── report.ts             # Report CRUD + status management
│   ├── lib/
│   │   ├── db.ts                 # Prisma client singleton
│   │   ├── store.ts              # Zustand state (active view, selections)
│   │   ├── i18n.ts               # English + Luganda translations
│   │   └── utils.ts              # cn() helper, misc utilities
│   ├── hooks/
│   │   ├── use-toast.ts
│   │   └── use-mobile.ts
│   └── types/
│       └── index.ts              # 30+ TypeScript interfaces/types
└── package.json
```

---

## 🗄️ Database Schema

SQLite via Prisma ORM — **10 models**:

```
User ──1:1──► Dealer ──1:1──► DealerTrustScore
  │                │
  ├──1:N──► Verification ◄── Product ◄── Brand
  │                │              │
  └──1:N──► Report ◄────────────┘── ProductBatch
                     │
                     └── UssdSession

ModelVersion (standalone)
```

### Seed Data (432 records)

| Table | Records | Description |
|-------|---------|-------------|
| User | 27 | 4 roles across Ugandan districts |
| Dealer | 6 | Agro-dealers in Kampala, Gulu, Jinja, Mbale, Mbarara, Wakiso, Lira |
| Brand | 3 | UFL, NASECO, AgroChem Uganda |
| Product | 11 | Seeds, fertilizers, pesticides, veterinary products |
| ProductBatch | 29 | Batch codes with manufacture dates |
| Verification | 241 | CV scan, code lookup, composite results |
| Report | 100 | Crowd-sourced counterfeit reports |
| DealerTrustScore | 6 | Computed trust scores (12.8 – 75.6) |
| ModelVersion | 2 | Seed & fertilizer CV models |
| UssdSession | 14 | USSD verification sessions |

---

## 🎨 Design System

- **Framework**: Tailwind CSS 4 with shadcn/ui (New York style)
- **Primary**: White (`bg-background`)
- **Secondary/Accent**: Emerald green — nav bar, active icons, trust indicators
- **Status Colors**: Emerald (pass/safe), Amber (warning/medium), Red (fail/high-risk)
- **Icons**: Lucide React
- **Animations**: Framer Motion for page transitions and micro-interactions
- **Theme**: Light/Dark mode via `next-themes`
- **Responsive**: Mobile-first with breakpoints at `sm`, `md`, `lg`, `xl`

---

## 🔌 API Endpoints

All endpoints are under `/api/v1/`:

| Method | Endpoint | Description |
|--------|----------|-------------|
| GET | `/stats` | Platform-wide KPIs (users, dealers, verifications, reports, avg trust score) |
| GET | `/stats/comparison` | Dealer comparison data |
| GET | `/verifications` | List verifications (query: `limit`, `dealerId`, `method`) |
| POST | `/verifications` | Create a new verification event |
| GET | `/reports` | List reports (query: `limit`, `status`, `dealerId`, `district`) |
| POST | `/reports` | Submit a new counterfeit report |
| PATCH | `/reports/[id]/status` | Update report status (open → under_review → confirmed/dismissed) |
| GET | `/dealers` | List dealers with trust scores (query: `sort`, `district`, `limit`) |
| GET | `/dealers/[id]/trust-score` | Detailed trust score breakdown |
| GET | `/products` | List products with categories and batches |
| GET | `/brands` | List all brands |
| GET | `/brands/[id]/detail` | Brand overview stats |
| GET | `/brands/[id]/dashboard/heatmap` | District-level risk heatmap |
| GET | `/brands/[id]/dashboard/alerts` | Batch fraud alerts |
| GET | `/regulator/risk-queue` | Risk-ranked dealer queue |
| GET | `/model-versions` | List ML model versions |
| POST | `/model-versions` | Register new model version |
| GET/POST | `/ussd` | USSD session simulation |

---

## 🧪 Demo Mode

The app runs in **demo mode** by default with realistic Ugandan seed data. You can:

1. **Browse all 9 dashboard views** — Overview, Brand, Regulator, Dealer, Products, Reports, Lookup, Verify, Models
2. **Simulate verification** — Go to "Verify" tab and scan a product
3. **Submit reports** — Go to "Reports" tab and report counterfeit products
4. **Look up batches** — Go to "Lookup" tab and enter a batch code (e.g., `UFL-DAP-2024-B1`)
5. **Switch roles** — Click Settings → select Farmer/Dealer/Brand/Regulator
6. **Toggle language** — Click "EN" in the footer to switch to Luganda

---

## 🛠️ Tech Stack

| Category | Technology |
|----------|-----------|
| Framework | Next.js 16 (App Router + Route Handlers) |
| Language | TypeScript 5 (strict) |
| Styling | Tailwind CSS 4 + shadcn/ui (New York) |
| Database | Prisma ORM + SQLite |
| State | Zustand (client) + TanStack Query (server) |
| Animations | Framer Motion |
| Icons | Lucide React |
| Forms | React Hook Form + Zod |
| Charts | Recharts |
| i18n | Custom (English + Luganda) |
| Runtime | Bun (recommended) / Node.js |

---

## 📋 Scripts

```bash
bun run dev          # Start dev server on port 3000
bun run lint         # Run ESLint
bun run db:push      # Push Prisma schema to database
bun run db:generate  # Generate Prisma client
bun run db:migrate   # Run Prisma migrations
bun run db:reset     # Reset database (drops all data)
```

---

## 📄 License

MIT

---

## 🤝 Contributing

1. Fork the repository
2. Create your feature branch (`git checkout -b feature/amazing`)
3. Commit your changes (`git commit -m 'Add amazing feature'`)
4. Push to the branch (`git push origin feature/amazing`)
5. Open a Pull Request

---

<p align="center">
  <strong>DukaGuard</strong> — Protecting Uganda's farmers, one verification at a time. 🌱🛡️
</p>
