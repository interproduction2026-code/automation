# Synark – Standalone WhatsApp Clinic Automation

An independent, open-source-first WhatsApp automation and clinic management platform for **Synark Dental Clinic**.

> **Note:** This project is completely standalone and does not modify or depend on the existing Synark website. All backend capabilities are exposed via documented REST APIs (Swagger/OpenAPI) for future integration.

## Architecture

```text
synark-whatsapp-automation/
├── backend/                  # Node.js + Express + TypeScript + Prisma + PostgreSQL
│   ├── prisma/
│   │   ├── schema.prisma     # Relational database schema
│   │   └── seed.ts           # Seed data (admin/doctor/staff, sample patients, templates)
│   └── src/
│       ├── config/           # Environment & database config
│       ├── docs/             # OpenAPI / Swagger specification
│       ├── middleware/       # Auth (JWT + RBAC), validation, error handling
│       ├── modules/          # Feature modules (auth, dashboard, patients, appointments, etc.)
│       ├── routes/           # API router aggregation
│       ├── utils/            # Logger, audit helper, API response helpers
│       └── server.ts         # Express entrypoint
├── frontend/                 # React + Vite + TypeScript + Tailwind CSS
│   └── src/
│       ├── components/       # Layout, sidebar, UI primitives
│       ├── context/          # Auth context
│       ├── lib/              # API client & helpers
│       ├── pages/            # Dashboard, Patients, Appointments, Conversations, etc.
│       └── types/            # Shared TypeScript types
├── .env.example              # Environment variable template
└── README.md                 # Setup and execution guide
```

## Phase 1 Deliverables (Current)

- Full modular monorepo-style structure (`backend/` and `frontend/`)
- PostgreSQL + Prisma relational schema with indexes and foreign keys for all 10+ required domains
- Database seed script with realistic clinic sample data
- JWT authentication with role-based access control (`ADMIN`, `DOCTOR`, `STAFF`)
- REST API endpoints with Zod validation and Swagger/OpenAPI docs (`/api-docs`)
- Responsive React + Tailwind CSS clinic management dashboard with login flow and live API integration

## Local Setup & Execution Commands

### Prerequisites
- Node.js `>= 20` (tested on `v24.14.0`)
- PostgreSQL `>= 14` running locally (or via Docker)

### 1. Configure Environment Variables

```powershell
Copy-Item .env.example backend\.env
```

Edit `backend\.env` and set `DATABASE_URL` to your local PostgreSQL instance and a strong `JWT_SECRET`.

### 2. Install Backend Dependencies & Initialize Database

```powershell
cd backend
npm install
npx prisma generate
npx prisma migrate dev --name init
npm run seed
```

### 3. Start Backend Server

```powershell
# From backend/
npm run dev
```

- API Base URL: `http://localhost:4000/api`
- Health Check: `http://localhost:4000/api/health`
- Swagger UI: `http://localhost:4000/api-docs`

### 4. Install & Start Frontend

Open a second terminal:

```powershell
cd frontend
npm install
npm run dev
```

- Dashboard URL: `http://localhost:5173`

### Default Seed Credentials

| Role | Email | Password |
| :--- | :--- | :--- |
| Admin | `admin@synarkdental.com` | `Synark@123` |
| Doctor | `doctor@synarkdental.com` | `Synark@123` |
| Staff | `staff@synarkdental.com` | `Synark@123` |

> Change these passwords before deploying to any production environment.
