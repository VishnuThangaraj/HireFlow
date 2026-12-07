# HireFlow — Job Application Tracker

HireFlow is a full-stack web application for tracking job applications across every stage of the hiring pipeline, with automatic timestamped status history, filterable list and Kanban board views, analytics charts, and multi-user data isolation.

## Tech Stack

- **Frontend**: React 19, Vite, TypeScript, Tailwind CSS v4, React Router, TanStack Query, React Hook Form + Zod, Zustand, `@dnd-kit/core`, Lucide Icons
- **Backend**: Node.js, Express 5, TypeScript, Zod, bcrypt (`bcryptjs`), JSON Web Tokens (`jsonwebtoken`)
- **Database**: MongoDB with Mongoose
- **Shared Package**: `@hireflow/shared` (`packages/shared`) — single source of truth for application statuses, work types, and constants shared across API and UI

## Monorepo Structure

```text
HireFlow/
├── apps/
│   ├── api/                 # Express REST API + Mongoose models + tests
│   └── web/                 # React + Vite frontend
├── packages/
│   └── shared/              # Shared status definitions, work types, constants
├── docs/
│   └── implementation-plan.md
├── package.json
└── pnpm-workspace.yaml
```

## Prerequisites

- **Node.js** >= 20
- **pnpm** >= 10
- **MongoDB** (local instance or MongoDB Atlas connection string)

## Environment Variables

### Backend (`apps/api/.env`)

Copy `apps/api/.env.example` to `apps/api/.env` and configure:

| Variable | Required | Default | Description |
| :--- | :--- | :--- | :--- |
| `PORT` | No | `4000` | Port the API server listens on |
| `NODE_ENV` | No | `development` | `development`, `test`, or `production` |
| `PROJECT_VERSION` | No | `1.0.0` | Version returned by health endpoints |
| `CLIENT_ORIGINS` | No | `http://localhost:5173` | Comma-separated allowed CORS origins (`CLIENT_ORIGIN_1..N` also supported) |
| `MONGODB_URI` | Yes | — | MongoDB connection string |
| `JWT_SECRET` | Yes | — | Secret used to sign and verify JWT session tokens |
| `JWT_EXPIRES_IN` | No | `7d` | JWT expiration duration (e.g. `7d`, `24h`) |
| `ADMIN_NAME` | No | `HireFlow Admin` | Display name for the seeded admin user (`pnpm db:seed`) |
| `ADMIN_EMAIL` | Seed only | — | Email for the seeded admin user (`pnpm db:seed`) |
| `ADMIN_PASSWORD` | Seed only | — | Password (min 8 chars) for the seeded admin user (`pnpm db:seed`) |
| `ADMIN_ROLE` | No | `admin` | Role assigned to the seeded user (`user` or `admin`) |

### Frontend (`apps/web/.env`)

Copy `apps/web/.env.example` to `apps/web/.env` and configure:

| Variable | Required | Default | Description |
| :--- | :--- | :--- | :--- |
| `VITE_SERVER_URL` | No | `http://localhost:4000` | Base URL of the HireFlow backend API |

## Setup & Running Locally

1. **Install dependencies**:
   ```bash
   pnpm install
   ```

2. **Build the shared workspace package**:
   ```bash
   pnpm --filter @hireflow/shared build
   ```

3. **Configure environment files**:
   ```bash
   cp apps/api/.env.example apps/api/.env
   cp apps/web/.env.example apps/web/.env
   ```
   Update `MONGODB_URI` and `JWT_SECRET` in `apps/api/.env`.

4. **Start both API and Web in development mode**:
   ```bash
   pnpm dev
   ```
   - Frontend: `http://localhost:5173`
   - Backend API: `http://localhost:4000`

## Available Scripts

Root scripts (`package.json`):

- `pnpm dev` — Run both `@hireflow/api` and `@hireflow/web` concurrently
- `pnpm dev:api` — Run only the backend API in watch mode
- `pnpm dev:web` — Run only the Vite frontend dev server
- `pnpm build` — Type-check and build `@hireflow/shared`, `@hireflow/api`, and `@hireflow/web`
- `pnpm test` — Run backend unit and integration tests (`apps/api/tests`)
- `pnpm db:seed` — Seed or update the admin user configured in `apps/api/.env`
- `pnpm db:seed:demo` — Seed the demo user (`connect@vishnuthangaraj.in`), resumes, and realistic sample applications
- `pnpm lint` — Run ESLint on `@hireflow/web`

## Application Statuses

All 12 pipeline statuses are defined once in `packages/shared/src/statuses.ts`:

`Wishlist` → `Applied` → `Screening` → `Round 1` → `Round 2` → `Round 3` → `HR / Final round` → `Offer` → `Selected` → `Rejected` → `Ghosted` → `Withdrawn`

Every status change is recorded automatically in the application's `statusHistory` array with `fromStatus`, `toStatus`, `changedAt`, and an optional `note`.

## API Overview

Base URL: `http://localhost:4000/api`

All protected endpoints authenticate via an `httpOnly` cookie (`hireflow_token`) or an `Authorization: Bearer <token>` header, and enforce strict per-user ownership on the server.

### Health
- `GET /api/health` — Service health and version check

### Authentication (`/api/auth`)
- `POST /api/auth/register` — Create a new user account (`name`, `email`, `password`)
- `POST /api/auth/login` — Authenticate with email & password and issue a JWT session
- `POST /api/auth/logout` — Clear the session cookie
- `GET /api/auth/me` — Return the currently authenticated user

### Applications (`/api/applications`, protected)
- `GET /api/applications` — List the authenticated user's applications (`search`, `status`, `workType`, `dateFrom`, `dateTo`, `sortBy`, `sortOrder`)
- `POST /api/applications` — Create a new application and record its initial status history entry
- `GET /api/applications/:id` — Fetch a single application with its full status history
- `PATCH /api/applications/:id` — Update application details (and record status history if `status` changed)
- `PATCH /api/applications/:id/status` — Transition status (`status`, optional `note`, optional `changedAt`) and append to `statusHistory`
- `DELETE /api/applications/:id` — Permanently delete an application

### Dashboard (`/api/dashboard`, protected)
- `GET /api/dashboard/overview` — Returns totals, active count, counts per status, work-type counts, response & interview rates, weekly application counts, and recent status activity
