# HireFlow — Job Application Tracker Implementation Plan

## Goal Description
Build **HireFlow**, a full-stack Job Application Tracker web application where multiple users can register, log in, and manage their own job applications, track every status change with a timestamped history timeline, browse applications in a filterable/sortable List/Table view and a drag-and-drop Kanban board, and monitor progress on an analytics Dashboard.

The existing workspace at `/workspace/projects/HireFlow` currently contains an initial monorepo scaffold (`apps/web`, `apps/api`, `pnpm-workspace.yaml`) with empty module folders and unused Prisma/PostgreSQL boilerplate. We will replace the unused Prisma setup with **MongoDB + Mongoose** and build the complete application from scratch with a clean Material-inspired design system.

---

## Design Language Summary (Reference Study)
From inspecting the reference project's theme setup, CSS, layout shell, UI primitives, and pages, we will adopt the following visual system for HireFlow:

- **Visual Identity & Theme**: Clean, airy, Material-inspired productivity workspace with light mode as primary and full dark mode support (`class="dark"` + `@custom-variant dark (&:where(.dark, .dark *));` + inline anti-FOUC script in `index.html`).
- **Color Palette & Surface Hierarchy**:
  - **Light surfaces**: App backdrop `#F0F4F9` / `#F8FAFD`; elevated cards, header, and left rail `#FFFFFF`; subtle 1px hairline borders (`border-slate-200/80`); search trigger & soft containers `#edf2fc` / `#e9eef6`; active rail capsule `#d3e3fd` (`#041e49` text); tonal action button `#c2e7ff` (`#001d35` text).
  - **Dark surfaces**: App backdrop `#0B0F17` (`slate-950`); elevated surfaces `slate-900` / `#1e1f20`; borders `slate-800` / `white/15`; active rail capsule `#004a77` (`#c2e7ff` text); primary blue accent `#8ab4f8` / `#a8c7fa`.
  - **Brand & Interactive Accent**: `#1a73e8` (hover `#1765cc`) and `#0b57d0`, paired with `#1f1f1f` / `slate-800` primary ink and `#444746` / `slate-500` secondary ink.
  - **Semantic Palette**: Distinct, accessible status colors (Emerald `#0f9d58` / `#137333`, Blue `#1a73e8`, Teal `#00897b`, Amber/Orange `#f9ab00` / `#ea8600`, Indigo/Violet, Rose/Red `#d93025`, Neutral Slate) using tinted backgrounds + subtle borders + text labels + status dots (never color alone).
- **Typography**: `"Google Sans Flex", "DM Sans", system-ui, sans-serif` via Google Fonts; crisp hierarchy (`text-2xl sm:text-3xl font-normal tracking-[-0.02em]` headings, `text-[15px] font-medium` card headers, `text-xs` / `text-[11px]` uppercase tracking-wider micro-labels).
- **Radii & Elevation**: Generous rounded geometry (`rounded-[28px]` / `rounded-3xl` major cards & modals, `rounded-2xl` KPI tiles & icon badges, `rounded-xl` inputs, `rounded-full` pills for buttons, status chips, search bar, and nav capsules) with soft layered Material shadows (`0 1px 3px rgba(60,64,67,0.08), 0 4px 8px 3px rgba(60,64,67,0.04)`).
- **Layout Pattern**:
  - Fixed `64px` (`h-16`) top Navbar with HireFlow mark, `⌘K` quick-search bar, theme toggle, and account popover menu.
  - Slim `72px` (`w-18`) left navigation rail with pill-capsule active states on desktop, and a responsive bottom navigation bar on mobile viewports.
  - Split two-column centered Auth card on `#f0f4f9` / `#1e1f20` canvas.

---

## User Review Required

> [!IMPORTANT]
> **Replace unused Prisma boilerplate with MongoDB + Mongoose**:
> The current `apps/api/package.json` and `apps/api/src` contain unused `@prisma/client`, `pg`, and `src/generated/prisma` scaffolding, while `apps/api/.env.example` points to MongoDB (`127.0.0.1:27017`) and the project spec requires **MongoDB (Mongoose)**. With your approval, Phase 1 will remove the unused Prisma/PostgreSQL files and dependencies and install `mongoose`, `bcryptjs`, and `jsonwebtoken`.

> [!WARNING]
> **Sanitize `apps/api/.env.example`**:
> The existing `apps/api/.env.example` contains credential-like strings and a reference project URL. We will replace it with clean, safe placeholder values (`MONGODB_URI`, `JWT_SECRET`, `JWT_EXPIRES_IN`, `CLIENT_ORIGINS`, `PORT`) and create local `.env` files (gitignored) for development.

> [!NOTE]
> **Single Source of Truth via `packages/shared`**:
> `pnpm-workspace.yaml` already includes `packages/*`. We will add `packages/shared` (`@hireflow/shared`) to define the 11 application statuses, work types, validation schemas/constants, and metadata once, consumed by both `@hireflow/api` and `@hireflow/web`.

---

## Architecture & Folder Structure

```text
HireFlow/
├── package.json                          # Root scripts: dev, build, test, lint
├── pnpm-workspace.yaml                   # apps/* and packages/*
├── README.md                             # Setup, env vars, scripts, API overview
├── docs/
│   └── implementation-plan.md            # Project implementation plan copy
├── packages/
│   └── shared/                           # @hireflow/shared (single source of truth)
│       ├── package.json
│       ├── tsconfig.json
│       └── src/
│           ├── index.ts
│           ├── statuses.ts               # Ordered 11 statuses, labels, tones, transitions
│           └── constants.ts              # Work types, sort fields, limits
├── apps/
│   ├── api/                              # @hireflow/api (Express + Mongoose + TS)
│   │   ├── .env.example
│   │   ├── package.json
│   │   ├── tsconfig.json
│   │   ├── tests/
│   │   │   ├── unit/
│   │   │   └── integration/              # Auth, CRUD, status history, multi-user isolation
│   │   └── src/
│   │       ├── server.ts                 # HTTP server + graceful shutdown
│   │       ├── app.ts                    # Express middleware, CORS, Helmet, routes
│   │       ├── config/
│   │       │   ├── env.ts                # Validated env config (PORT, MONGODB_URI, JWT_*)
│   │       │   ├── cors.ts
│   │       │   └── database.ts           # Mongoose connection & disconnect
│   │       ├── common/
│   │       │   ├── errors/AppError.ts
│   │       │   ├── types/express.d.ts    # Authenticated req.user typing
│   │       │   └── utils/
│   │       │       ├── asyncHandler.ts
│   │       │       ├── jwt.ts
│   │       │       └── response.ts
│   │       ├── middleware/
│   │       │   ├── auth.middleware.ts    # JWT verification (cookie + Bearer header)
│   │       │   ├── error.middleware.ts   # Consistent JSON error envelope
│   │       │   ├── notFound.middleware.ts
│   │       │   └── validate.middleware.ts
│   │       ├── routes/
│   │       │   └── index.ts
│   │       └── modules/
│   │           ├── auth/
│   │           │   ├── user.model.ts
│   │           │   ├── auth.validation.ts
│   │           │   ├── auth.service.ts
│   │           │   ├── auth.controller.ts
│   │           │   └── auth.routes.ts
│   │           ├── applications/
│   │           │   ├── application.model.ts
│   │           │   ├── applications.validation.ts
│   │           │   ├── applications.service.ts
│   │           │   ├── applications.controller.ts
│   │           │   └── applications.routes.ts
│   │           └── dashboard/
│   │               ├── dashboard.service.ts
│   │               ├── dashboard.controller.ts
│   │               └── dashboard.routes.ts
│   └── web/                              # @hireflow/web (React + Vite + Tailwind v4)
│       ├── .env.example
│       ├── index.html                    # Fonts + theme init script
│       ├── package.json
│       ├── vite.config.ts
│       └── src/
│           ├── index.css                 # Design tokens (@theme + custom properties)
│           ├── main.tsx
│           ├── App.tsx                   # Route tree
│           ├── app/
│           │   ├── Providers.tsx
│           │   └── queryClient.ts
│           ├── lib/utils.ts
│           ├── components/ui/            # Reusable design system primitives
│           │   ├── Button.tsx
│           │   ├── TextBox.tsx
│           │   ├── SelectField.tsx
│           │   ├── TextArea.tsx
│           │   ├── Chip.tsx
│           │   ├── StatusBadge.tsx
│           │   ├── Modal.tsx
│           │   ├── ConfirmDialog.tsx
│           │   ├── EmptyState.tsx
│           │   ├── ErrorState.tsx
│           │   └── Toast.tsx
│           ├── common/
│           │   ├── theme/                # ThemeProvider + useTheme
│           │   ├── service/api.ts        # Axios instance + 401 handling + auth token
│           │   └── components/
│           │       ├── HireFlowLogo.tsx
│           │       ├── ProtectedRoute.tsx
│           │       ├── PublicRoute.tsx
│           │       ├── ThemeToggle.tsx
│           │       └── layout/
│           │           ├── AppLayout.tsx
│           │           ├── Navbar.tsx
│           │           └── Sidebar.tsx
│           └── modules/
│               ├── auth/                 # Login & Register pages, store, hooks, api
│               ├── dashboard/            # Summary KPIs, charts, recent activity
│               └── applications/         # List/Table, Kanban board, Detail + timeline, Form modal
```

---

## Shared Status Single Source of Truth (`@hireflow/shared`)

All 11 statuses are defined in a single ordered array (`APPLICATION_STATUSES`) with metadata so extending or reordering statuses only requires changing one place:

| Order | Key | Label | Category / Semantic Group | Accessible Tone (Light / Dark) |
| :--- | :--- | :--- | :--- | :--- |
| 1 | `wishlist` | Wishlist | Planned | Neutral Slate (`bg-slate-500/10 text-slate-700 border-slate-300`) |
| 2 | `applied` | Applied | Active | Google Blue (`bg-blue-500/10 text-blue-700 border-blue-300`) |
| 3 | `screening` | Screening | Active | Sky / Cyan (`bg-sky-500/10 text-sky-700 border-sky-300`) |
| 4 | `round_1` | Round 1 | Interview | Indigo (`bg-indigo-500/10 text-indigo-700 border-indigo-300`) |
| 5 | `round_2` | Round 2 | Interview | Violet (`bg-violet-500/10 text-violet-700 border-violet-300`) |
| 6 | `round_3` | Round 3 | Interview | Purple (`bg-purple-500/10 text-purple-700 border-purple-300`) |
| 7 | `hr_final` | HR / Final round | Interview | Amber (`bg-amber-500/10 text-amber-800 border-amber-300`) |
| 8 | `offer` | Offer | Positive | Teal (`bg-teal-500/10 text-teal-700 border-teal-300`) |
| 9 | `selected` | Selected | Positive (Won) | Emerald (`bg-emerald-500/10 text-emerald-700 border-emerald-300`) |
| 10 | `rejected` | Rejected | Closed | Rose/Red (`bg-red-500/10 text-red-700 border-red-300`) |
| 11 | `withdrawn` | Withdrawn | Closed | Stone/Orange (`bg-orange-500/10 text-orange-700 border-orange-300`) |

Work types (`WORK_TYPES`): `remote` (`Remote`), `hybrid` (`Hybrid`), `onsite` (`Onsite`).

---

## Data Models (MongoDB + Mongoose)

### `User` (`users` collection)
- `_id`: ObjectId
- `name`: String (required, trimmed, 2–80 chars)
- `email`: String (required, lowercase, trimmed, unique index)
- `passwordHash`: String (required, `select: false`, bcrypt hashed with 10+ salt rounds)
- `role`: String enum `["user", "admin"]`, default `"user"` (no admin-only privileges; stored for future extensibility)
- `createdAt`, `updatedAt`: timestamps

### `Application` (`applications` collection)
- `_id`: ObjectId
- `userId`: ObjectId ref `User` (required, indexed)
- `company`: String (required, trimmed, 1–120 chars)
- `jobTitle`: String (required, trimmed, 1–140 chars)
- `jobLink`: String (optional, validated URL if non-empty)
- `location`: String (required, trimmed, 1–120 chars)
- `workType`: String enum `WORK_TYPES` (`remote` | `hybrid` | `onsite`, required)
- `salary`: String (optional, trimmed, e.g. `"$120k - $150k"` or `"₹18 LPA"`)
- `source`: String (required, trimmed, e.g. `"LinkedIn"`, `"Referral"`, `"Careers page"`)
- `appliedDate`: Date (required, default `Date.now`)
- `contactPerson`: String (optional, trimmed)
- `notes`: String (optional, trimmed, max 5000 chars)
- `status`: String enum `APPLICATION_STATUS_KEYS` (required, default `"applied"`)
- `statusHistory`: Array of embedded subdocuments (always initialized on create with initial status entry):
  - `_id`: ObjectId
  - `fromStatus`: String | null (`null` on initial creation)
  - `toStatus`: String (required, enum `APPLICATION_STATUS_KEYS`)
  - `note`: String (optional, trimmed, max 1000 chars)
  - `changedAt`: Date (required, default `Date.now`)
- `createdAt`, `updatedAt`: timestamps

**Indexes on `Application`**:
- `{ userId: 1, appliedDate: -1 }`
- `{ userId: 1, status: 1, appliedDate: -1 }`
- `{ userId: 1, workType: 1 }`
- `{ userId: 1, updatedAt: -1 }`

> [!TIP]
> Embedding `statusHistory` directly on `Application` guarantees atomic updates when changing status, clean single-query detail retrieval, and zero orphan records on deletion. We can also support sorting/aggregating recent activity across a user's applications via `$unwind` in MongoDB aggregation for the Dashboard's recent activity feed.

---

## REST API Endpoints

All routes are mounted under `/api` and return a consistent JSON shape:
- Success: `{ success: true, message: string, data?: T }`
- Error: `{ success: false, message: string, errors?: Array<{ field?: string, message: string }> }`

### Auth (`/api/auth`)
- `POST /api/auth/register` — Create user (`name`, `email`, `password`; optional `role` ignored or strictly defaulted to `"user"` on public signup), hash password with `bcrypt`, issue JWT cookie + token in response.
- `POST /api/auth/login` — Verify email & password, issue JWT cookie + token.
- `POST /api/auth/logout` — Clear auth cookie.
- `GET /api/auth/me` — Protected; return current authenticated user (`id`, `name`, `email`, `role`, `createdAt`).

### Applications (`/api/applications` — all protected, strictly scoped to `req.user.id`)
- `GET /api/applications` — List user's applications with query params:
  - `search` (case-insensitive match across `company`, `jobTitle`, `location`, `source`, `contactPerson`)
  - `status` (single or comma-separated statuses)
  - `workType` (`remote` | `hybrid` | `onsite`)
  - `dateFrom`, `dateTo` (appliedDate range)
  - `sortBy` (`appliedDate` | `updatedAt` | `company` | `jobTitle` | `status`), `sortOrder` (`asc` | `desc`)
- `POST /api/applications` — Create application + automatically record initial `statusHistory` entry (`fromStatus: null`, `toStatus: status`, `note: initialStatusNote || "Application created"`, `changedAt`).
- `GET /api/applications/:id` — Get single application with full `statusHistory` (404 if not found or owned by another user — never leak other users' existence).
- `PATCH /api/applications/:id` — Update application details. If `status` changes here too, automatically append a `statusHistory` entry (accepting optional `statusNote`) so no status change can ever bypass history!
- `PATCH /api/applications/:id/status` — Dedicated status transition endpoint (`status`, optional `note`, optional `changedAt`), appends `statusHistory` entry (`fromStatus`, `toStatus`, `note`, `changedAt`) even if transitioning with a note or updating column on Kanban. Rejects no-op status changes unless explicitly adding a note? Wait: prompt says "Every status change must be recorded", so if `toStatus === currentStatus` we return 400 `"Status is already <Label>"` (or allow updating fields without adding duplicate status entries).
- `DELETE /api/applications/:id` — Delete user's application (returns 404 if missing/unowned).

### Dashboard (`/api/dashboard` — protected, strictly scoped to `req.user.id`)
- `GET /api/dashboard/overview` — Returns:
  - `totalApplications`: number
  - `activeApplications`: number (excluding `wishlist`, `rejected`, `withdrawn`, `selected`)
  - `countsByStatus`: ordered array for all 11 statuses `{ status, label, count }`
  - `responseRate`: percentage of non-wishlist applications that progressed past `applied` (`screening` through `selected`, plus `rejected` if they reached screening/interview or overall progressed count — we'll compute both `responseCount` / `interviewCount` clearly and expose `responseRate` and `interviewRate` with exact definitions shown in UI tooltips!)
  - `offerCount`: count in `offer` + `selected`
  - `applicationsOverTime`: last 8 weeks or 6 months grouped counts for chart
  - `recentActivity`: latest 10 status history events across the user's applications (`applicationId`, `company`, `jobTitle`, `fromStatus`, `toStatus`, `note`, `changedAt`).

---

## Frontend Pages & Components

1. **Auth Pages (`/login`, `/register`)**:
   - Split card layout matching the reference design's Auth card: brand icon + title/subtitle on left, floating/clean `TextBox` fields + client validation on right, pill CTAs, theme toggle in footer.
2. **App Shell (`AppLayout`)**:
   - **Navbar**: Brand logo + `HireFlow` wordmark, global `⌘K` search bar (filters or jumps directly to matching applications), `ThemeToggle`, and user account popover (`Hi, <Name>!`, role badge if needed, Sign out).
   - **Sidebar**: Slim `72px` vertical rail with pill capsules for **Dashboard** (`/dashboard`), **Applications** (`/applications`), and **Board** (`/board`), plus a primary `+ New` compose-style tonal button; mobile bottom nav bar on `< md` screens.
3. **Dashboard Page (`/dashboard`)**:
   - Greeting header (`Good morning/afternoon/evening, <FirstName>`) + date pill + `+ New Application` CTA.
   - Top `SummaryStrip` KPI cards: Total Applications, Active Pipeline, Response / Interview Rate, Offers & Selected.
   - 12-column responsive widget grid:
     - **Status Breakdown Chart** (horizontal bar / pill bars across all 11 statuses with counts, color + label, clickable to filter Applications).
     - **Applications Over Time Chart** (responsive SVG bar/area chart by week/month with hover tooltips).
     - **Recent Activity Timeline** (latest status changes with `from -> to` chips, notes, relative timestamps, clicking navigates to application detail).
4. **Applications List / Table Page (`/applications`)**:
   - Toolbar: search input, multi/single status filter, work type filter, applied date range (`From` / `To`), sort selector (`Applied Date`, `Updated`, `Company`, `Title`, `Status`) + asc/desc toggle, and `+ Add Application` button.
   - Clean responsive table on desktop (`Company & Role`, `Status` chip, `Work Type & Location`, `Applied Date`, `Source`, `Updated`, quick actions: Change Status, Edit, Delete) + stacked cards on mobile.
   - Inline quick-status modal (prompts for optional note when changing status) and `ConfirmDialog` before delete.
   - Dedicated EmptyState ("No applications yet" / "No matches for current filters"), Skeleton loading rows, and ErrorState with retry.
5. **Kanban Board Page (`/board`)**:
   - Horizontal scrollable board with columns for all 11 statuses (each header displays dot + label + count badge).
   - Drag-and-drop cards between columns (using `@dnd-kit/core` for smooth pointer + keyboard support, plus an accessible "Move to..." status menu on every card).
   - Optional status-note popover/modal or optimistic instant move with toast + optional "Add note" quick action (or lightweight prompt option — let's make drag-and-drop update immediately with optimistic UI and show an inline toast with an "Add note" button, OR open a quick note modal if preferred; immediate optimistic update + toast "Moved to Screening — Add note" keeps Kanban fluid while still making notes effortless!).
   - Search & work-type filter bar on the board as well.
6. **Application Detail Page (`/applications/:id`)**:
   - Header card with Company, Job Title, external Job Link, StatusBadge, Work Type chip, Location, Salary, Source, Applied Date, Contact Person, and Edit / Delete buttons.
   - **Change Status Panel**: Select new status + optional note (e.g., interview date, interviewer, feedback) + optional timestamp, submits `PATCH /api/applications/:id/status`.
   - **Status History Timeline**: Vertical timeline showing every status change chronologically (newest or oldest toggle, default newest first) with `From -> To` badges, timestamp, and note.
   - **Notes Section**: Full application notes.
7. **Application Create / Edit Modal**:
   - Shared `ApplicationFormModal` using `react-hook-form` + `zod` matching server validation rules, field-level error states, loading spinner, and toast confirmation.

---

## Build Phases

1. **Phase 1 — Project Scaffolding, Cleanup & Shared Package**
   - Remove unused Prisma files and PostgreSQL packages from `apps/api`.
   - Create `packages/shared` (`@hireflow/shared`) with statuses, work types, and shared types/constants.
   - Configure `apps/api` dependencies (`mongoose`, `bcryptjs`, `jsonwebtoken`, `zod`, `cookie-parser`, `cors`, `helmet`, `dotenv`) and clean `.env.example` / `.env`.
   - Configure `apps/web` dependencies (`@dnd-kit/core`, `@dnd-kit/utilities`) and Google Sans Flex font + theme bootstrap in `index.html`.
2. **Phase 2 — Backend (Models, Auth, Applications, Status History, Dashboard)**
   - Implement Mongoose connection (`config/database.ts`), `env.ts`, `User` and `Application` models with indexes.
   - Implement auth (`register`, `login`, `logout`, `me`) with `bcrypt`, JWT, and `auth.middleware.ts`.
   - Implement `applications` module (CRUD + search/filter/sort + automatic `statusHistory` recording + strict `userId` scoping).
   - Implement `dashboard` module (aggregates, response/interview rates, time series, recent activity).
   - Write automated backend unit & integration tests (including 2-user data isolation tests).
3. **Phase 3 — Frontend Foundation (Tokens, Theme, Layout, Routing, Auth UI)**
   - Define design tokens in `apps/web/src/index.css` and `ThemeProvider`.
   - Build core UI primitives (`Button`, `TextBox`, `SelectField`, `TextArea`, `Chip`, `StatusBadge`, `Modal`, `ConfirmDialog`, `Toast`, `EmptyState`, `ErrorState`).
   - Build `AppLayout`, `Navbar` (with global quick search `⌘K`), `Sidebar` (responsive rail + mobile bottom bar).
   - Build Auth store, API client/interceptors, `ProtectedRoute`/`PublicRoute`, `LoginPage`, and `RegisterPage`.
4. **Phase 4 — Applications List, Forms & Detail Timeline**
   - Implement React Query hooks and API module for applications.
   - Build `ApplicationFormModal` (create & edit with client validation).
   - Build `ApplicationsPage` (search, status/workType/date-range filters, sorting, table + mobile cards, quick status update with optional note, delete confirmation).
   - Build `ApplicationDetailPage` with status transition form and chronological Status History timeline.
5. **Phase 5 — Kanban Board & Dashboard**
   - Build `BoardPage` with all 11 status columns, `@dnd-kit/core` drag-and-drop, keyboard move menu, search/work-type filters, and quick note support on move.
   - Build `DashboardPage` with KPI `SummaryStrip`, Status Breakdown chart, Applications Over Time SVG chart, and Recent Activity feed.
6. **Phase 6 — Polish, Verification & Documentation**
   - Audit responsiveness (mobile/tablet/desktop), keyboard navigation, focus-visible rings, ARIA labels, and contrast in both light and dark modes.
   - Run full test suite, build (`pnpm build`), and lint (`pnpm lint`).
   - Run end-to-end verification in a live browser across two separate user accounts to verify auth, CRUD, status history, Kanban DnD, dashboard metrics, and strict user data isolation, plus visual comparison against the reference design language.
   - Write comprehensive `README.md` and verify `.env.example`.

---

## Verification Plan

### Automated Verification
- **Backend tests** (`pnpm --filter @hireflow/api test`):
  - Unit tests for status definitions, validation schemas, and JWT helpers.
  - Integration tests against MongoDB covering:
    - User registration, duplicate email rejection, login, invalid password rejection, `/api/auth/me`, logout.
    - Application CRUD + automatic initial `statusHistory` entry.
    - Status transitions (`PATCH /api/applications/:id/status` and `PATCH /api/applications/:id`) recording `fromStatus`, `toStatus`, `note`, `changedAt`.
    - Search, status/workType/date range filtering, and sorting.
    - **Strict 2-user isolation**: User B cannot `GET`, `PATCH`, change status on, or `DELETE` User A's applications, and User B's dashboard counts only User B's data.
- **Typecheck, Lint & Production Build**:
  - `pnpm build` (builds `@hireflow/shared`, `@hireflow/api`, `@hireflow/web`)
  - `pnpm --filter @hireflow/web lint`

### Live End-to-End Verification
- Start MongoDB, API (`http://localhost:4000`), and Web (`http://localhost:5173`).
- Exercise all user flows in Chrome using two distinct accounts (User 1 & User 2):
  1. Register User 1 -> verify Dashboard empty state -> create multiple applications across different statuses/work types.
  2. Test List/Table search, filters (status, work type, date range), and sorting.
  3. Open an application detail page -> transition status multiple times with notes -> verify timeline order, timestamps, and notes persist across reload.
  4. Move cards across columns on the Kanban Board -> verify persistence and history entry creation.
  5. Verify Dashboard KPIs, charts, response/interview rate, and recent activity match actual data.
  6. Test edit and delete (with confirmation dialog), plus client/server validation errors.
  7. Register/login as User 2 -> confirm User 2 sees an empty workspace and cannot view/edit User 1's application URLs directly.
  8. Inspect light/dark themes and mobile/desktop layouts for alignment with the reference design language.
