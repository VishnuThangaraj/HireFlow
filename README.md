<div align="center">

<img src="docs/assets/hero-banner.svg" alt="HireFlow — Job Application Tracker" width="100%" />

<br />

<p>
  <a href="#01--core-capabilities">Features</a> •
  <a href="#02--12-stage-hiring-pipeline">Pipeline</a> •
  <a href="#03--architecture--monorepo">Architecture</a> •
  <a href="#04--quick-start--configuration">Quick Start</a> •
  <a href="#05--scripts--testing">Scripts</a> •
  <a href="#06--api-reference">API Reference</a> •
  <a href="#07--deployment--license">Deployment</a>
</p>

<p>
  <img src="https://img.shields.io/badge/React-19-141413?style=flat-square&logo=react&logoColor=f5b700" alt="React 19" />
  <img src="https://img.shields.io/badge/Express-5-141413?style=flat-square&logo=express&logoColor=f5b700" alt="Express 5" />
  <img src="https://img.shields.io/badge/TypeScript-6.0-141413?style=flat-square&logo=typescript&logoColor=f5b700" alt="TypeScript" />
  <img src="https://img.shields.io/badge/Tailwind_CSS-v4-141413?style=flat-square&logo=tailwindcss&logoColor=f5b700" alt="Tailwind CSS v4" />
  <img src="https://img.shields.io/badge/MongoDB-Mongoose_8-141413?style=flat-square&logo=mongodb&logoColor=f5b700" alt="MongoDB" />
  <img src="https://img.shields.io/badge/Cloudinary-Media_Vault-141413?style=flat-square&logo=cloudinary&logoColor=f5b700" alt="Cloudinary" />
  <img src="https://img.shields.io/badge/pnpm-Workspace-141413?style=flat-square&logo=pnpm&logoColor=f5b700" alt="pnpm Workspace" />
  <img src="https://img.shields.io/badge/License-AGPL--3.0-f5b700?style=flat-square&labelColor=141413" alt="AGPL-3.0 License" />
</p>

</div>

**HireFlow** is a full-stack, neo-editorial job application workspace built for clarity across every stage of your job search. Track roles from **Wishlist** to **Selected** with automatic timestamped `statusHistory`, schedule and manage **interviews & assessments together** with automatic pipeline status sync, switch seamlessly between a **drag-and-drop Kanban board** and a **virtualized filterable table**, manage versioned **resumes via Cloudinary**, monitor **8-week submission velocity**, and keep pipelines clean with **opt-in 6-month auto-ghosting**.

---

## 01 / Core Capabilities

<div align="center">
  <img src="docs/assets/feature-showcase.svg" alt="HireFlow Core Workspace Capabilities" width="100%" />
</div>

<br />

| Module | What It Delivers |
| :--- | :--- |
| **Pipeline Overview & Telemetry** | KPI summary strip (`Total`, `Active`, `Response Rate`, `Offers & Selected`), interactive 12-stage distribution chart, 8-week velocity bars, work-type breakdown, **Upcoming Interviews & Assessments** preview card, and a live recent activity log (`/dashboard`, `/activity`). |
| **Interviews & Assessments Schedule** | Unified `/interviews` hub (with `/assessments` redirect) for managing both **interviews** (`screening`, `technical`, `system_design`, `behavioral`, `hr_final`, `assignment`) and **assessments** (`coding_test`, `take_home`, `aptitude`, `case_study`, `portfolio_review`) across `Today`, `Tomorrow`, `This Week`, `Later Upcoming`, and `Past & Completed` groups. Includes live countdowns, overdue alerts, platform suggestions (`HackerRank`, `LeetCode`, `CodeSignal`, `Codility`, `GitHub`, `Notion`), quick `Join` / `Open` / `Done` / `Submitted` actions, **automatic forward-moving application status sync**, and scheduling guards that block `wishlist`, `rejected`, and `ghosted` applications. |
| **Virtualized Applications Ledger** | High-performance `@tanstack/react-virtual` table with debounced search, status/work-type/date-range filters, multi-field sorting, inline status updates, and smart company domain favicon resolution with ATS fallback. |
| **Drag-and-Drop Kanban Board** | Interactive `@dnd-kit/core` board spanning all 12 statuses, stage-group quick filters (`Planned`, `Active`, `Interview`, `Offer / Selected`, `Closed`), expandable full-height mode, and instant stage transition modals. |
| **Flow Timeline & Rich Detail View** | Chronological `statusHistory` timeline showing stage durations, pipeline days, upcoming stage shortcuts, embedded **Interviews & Assessments** panel, inline notes editing with overflow wrapping, job/post/cover letter links (`jobLink`, `postLink`, `coverLetterLink`), one-click **Copy JD** button, compensation, and linked resume version. |
| **Resume Vault & Stream Proxy** | Virtualized resume manager supporting `.pdf`, `.doc`, `.docx`, `.txt`, and `.rtf` (up to `10 MB`) backed by Cloudinary, with usage tracking, rename, delete protection, and authenticated file streaming (`/api/resumes/:id/file`). |
| **Quick Search (`⌘K` / `Ctrl+K`)** | Global command modal to jump straight to any application by company, role, or location from anywhere in the workspace. |
| **Three-Mode Theme & Profile** | Zero-flash **Paper** (`#f6f4ed`), **Graphite** (`#131417`), and **System** themes, profile avatar uploads (`JPG/PNG/WEBP`), password rotation, and an animated hanging demo-credentials card (`VITE_EMAIL` / `VITE_PASSWORD`). |
| **Opt-In Auto-Ghosting Cron** | Daily `node-cron` task (`0 0 * * *`, `Asia/Kolkata`) that marks active pipeline roles untouched for **6 months** (`AUTO_GHOSTING_INACTIVITY_MONTHS`) as `ghosted` and records the transition automatically. |

<div align="center">
  <img src="docs/assets/section-divider.svg" alt="" width="100%" />
</div>

## 02 / 12-Stage Hiring Pipeline

All pipeline statuses, labels, stage groupings, and semantic colors live in a single shared source of truth: [`packages/shared/src/statuses.ts`](packages/shared/src/statuses.ts). Every transition appends `{ fromStatus, toStatus, changedAt, note }` to the application's `statusHistory`.

<div align="center">
  <img src="docs/assets/pipeline-flow.svg" alt="HireFlow 12-Stage Hiring Pipeline State Machine" width="100%" />
</div>

<details>
<summary><strong>View complete 12-stage status specification &amp; color tokens</strong></summary>

<br />

| # | Key | Label | Stage Group | Accent | Description |
| :-: | :--- | :--- | :--- | :---: | :--- |
| `01` | `wishlist` | **Wishlist** | `planned` | `#6b6860` | Saved role to apply for soon |
| `02` | `applied` | **Applied** | `active` | `#d99b00` | Application submitted |
| `03` | `screening` | **Screening** | `active` | `#0284c7` | Recruiter screen or assessment |
| `04` | `round_1` | **Round 1** | `interview` | `#4f46e5` | First interview round |
| `05` | `round_2` | **Round 2** | `interview` | `#7c3aed` | Second interview round |
| `06` | `round_3` | **Round 3** | `interview` | `#a21caf` | Third interview round |
| `07` | `hr_final` | **HR / Final round** | `interview` | `#c2410c` | Final executive or HR round |
| `08` | `offer` | **Offer** | `positive` | `#0d9488` | Written or verbal offer received |
| `09` | `selected` | **Selected** | `positive` | `#15803d` | Offer accepted / selected |
| `10` | `rejected` | **Rejected** | `closed` | `#dc2626` | Not moving forward |
| `11` | `ghosted` | **Ghosted** | `closed` | `#71717a` | No response (manual or 6-month auto-ghost cron) |
| `12` | `withdrawn` | **Withdrawn** | `closed` | `#64748b` | Candidate withdrew application |

</details>

## 03 / Architecture & Monorepo

<div align="center">
  <img src="docs/assets/architecture-diagram.svg" alt="HireFlow Monorepo Architecture" width="100%" />
</div>

<br />

<table>
<tr>
<td width="50%" valign="top">

### Workspace Layout

```text
HireFlow/
├── apps/
│   ├── api/                 # Express 5 REST API, Mongoose, Cron, Tests
│   └── web/                 # React 19 + Vite 8 + Tailwind v4 SPA + Dockerfile
├── packages/
│   └── shared/              # @hireflow/shared statuses, constants & interviews
├── docs/
│   ├── assets/              # Animated README SVG visuals
│   └── implementation-plan.md
├── package.json             # Root pnpm workspace scripts
├── pnpm-workspace.yaml
└── vercel.json              # Vercel multi-service monorepo routing
```

</td>
<td width="50%" valign="top">

### Technology Stack

| Layer | Technologies |
| :--- | :--- |
| **Frontend** | React 19, Vite 8, TypeScript, Tailwind CSS v4, React Router v7, TanStack Query v5, TanStack Virtual, React Hook Form + Zod, Zustand, `@dnd-kit/core`, Lucide Icons |
| **Backend** | Node.js, Express 5, TypeScript, Zod v4, `bcryptjs`, `jsonwebtoken`, `helmet`, `cookie-parser`, `multer`, `node-cron` |
| **Data & Media** | MongoDB + Mongoose 8, Cloudinary SDK v2 |
| **Shared** | `@hireflow/shared` (`statuses.ts`, `constants.ts`, `interviews.ts`) |

</td>
</tr>
</table>

<div align="center">
  <img src="docs/assets/section-divider.svg" alt="" width="100%" />
</div>

## 04 / Quick Start & Configuration

### Prerequisites

- **Node.js** `>= 20`
- **pnpm** `>= 10`
- **MongoDB** (local instance or MongoDB Atlas connection string)
- **Cloudinary** *(optional for core CRUD, required for resume & profile avatar uploads)*

### Local Setup

```bash
# 1. Install workspace dependencies
pnpm install

# 2. Build the shared types & constants package
pnpm --filter @hireflow/shared build

# 3. Create environment files from templates
cp apps/api/.env.example apps/api/.env
cp apps/web/.env.example apps/web/.env

# 4. Configure MONGODB_URI & JWT_SECRET in apps/api/.env, then launch dev servers
pnpm dev
```

- **Web App**: `http://localhost:5173`
- **API Server**: `http://localhost:4000` (health check: `GET /api/health`)

<details>
<summary><strong>Backend Environment Variables (<code>apps/api/.env</code>)</strong></summary>

<br />

| Variable | Required | Default | Description |
| :--- | :---: | :--- | :--- |
| `PORT` | No | `4000` | Port the API HTTP server listens on |
| `NODE_ENV` | No | `development` | Runtime environment (`development`, `test`, `production`) |
| `PROJECT_VERSION` | No | `1.0.0` | Version reported by `/` and `/health` endpoints |
| `CLIENT_ORIGINS` | No | `http://localhost:5173` | Comma-separated CORS origins (`CLIENT_ORIGIN` and `CLIENT_ORIGIN_1..N` also supported) |
| `MONGODB_URI` | **Yes** | — | MongoDB connection URI (`DATABASE_URL` also accepted as fallback) |
| `JWT_SECRET` | **Yes** | — | Secret key used to sign and verify JWT session tokens |
| `JWT_EXPIRES_IN` | No | `7d` | Session token lifetime (e.g. `7d`, `24h`) |
| `COOKIE_NAME` | No | `hireflow_token` | Name of the `httpOnly` auth session cookie |
| `CLOUDINARY_CLOUD_NAME` | Uploads | — | Cloudinary cloud name for resumes & profile images |
| `CLOUDINARY_FOLDER_NAME` | No | `hireflow` | Base Cloudinary folder for uploaded media |
| `CLOUDINARY_API_KEY` | Uploads | — | Cloudinary API key |
| `CLOUDINARY_API_SECRET` | Uploads | — | Cloudinary API secret |
| `PROFILE_IMAGE_MAX_BYTES` | No | `2097152` | Max avatar upload size in bytes (`2 MB` default) |
| `ADMIN_NAME` | Seed only | `HireFlow Admin` | Display name for `pnpm db:seed` |
| `ADMIN_EMAIL` | Seed only | — | Email for seeded admin account (`pnpm db:seed`) |
| `ADMIN_PASSWORD` | Seed only | — | Password (`>= 8` chars) for seeded admin (`pnpm db:seed`) |
| `ADMIN_ROLE` | Seed only | `admin` | Role assigned by admin seed (`user` or `admin`) |

</details>

<details>
<summary><strong>Frontend Environment Variables (<code>apps/web/.env</code>)</strong></summary>

<br />

| Variable | Required | Default | Description |
| :--- | :---: | :--- | :--- |
| `VITE_SERVER_URL` | No | `http://localhost:4000` | Base URL of the HireFlow API server |
| `VITE_EMAIL` | No | — | Optional demo account email to display on the login hanging card |
| `VITE_PASSWORD` | No | — | Optional demo account password to enable one-click demo autofill |

</details>

## 05 / Scripts & Testing

| Script | Scope | Description |
| :--- | :--- | :--- |
| `pnpm dev` | Monorepo | Start `@hireflow/web` (`:5173`) and `@hireflow/api` (`:4000`) concurrently |
| `pnpm dev:web` | Frontend | Start Vite development server with HMR |
| `pnpm dev:api` | Backend | Start Express API in watch mode via `tsx watch` |
| `pnpm build` | Monorepo | Build `@hireflow/shared`, type-check/compile `@hireflow/api`, and bundle `@hireflow/web` |
| `pnpm test` | Backend | Run unit & integration test suites sequentially (`tsx --test`) |
| `pnpm lint` | Frontend | Run ESLint across `@hireflow/web` |
| `pnpm db:seed` | Database | Upsert admin user from `ADMIN_*` env vars |
| `pnpm db:seed:demo` | Database | Seed demo user (`connect@vishnuthangaraj.in`), sample resumes, 13 realistic applications, and 26 interviews & assessments |

> **Test Coverage (`apps/api/tests/`)**: Includes unit suites (`statuses.test.ts`, `applications.validation.test.ts`, `interviews.validation.test.ts`) and integration suites (`api.test.ts`, `interviews.test.ts`, `resumes.test.ts`, `profile-image.test.ts`, `autoGhosting.test.ts`).

## 06 / API Reference

Base URL: `http://localhost:4000/api` — Protected routes authenticate via an `httpOnly` cookie (`hireflow_token`) or `Authorization: Bearer <token>`, enforcing strict per-user resource isolation.

<details open>
<summary><strong>Endpoints Overview (Health, Auth &amp; Profile, Applications, Interviews &amp; Assessments, Resumes, Dashboard)</strong></summary>

<br />

#### Health & Service
| Method | Endpoint | Auth | Description |
| :--- | :--- | :-: | :--- |
| `GET` | `/api/` | Public | Service status & version banner |
| `GET` | `/api/health` | Public | Health check with version and ISO timestamp |

#### Authentication & Profile (`/api/auth`)
| Method | Endpoint | Auth | Description |
| :--- | :--- | :-: | :--- |
| `POST` | `/api/auth/register` | Public | Create user account (`name`, `email`, `password`) |
| `POST` | `/api/auth/login` | Public | Authenticate and issue `httpOnly` JWT session |
| `POST` | `/api/auth/logout` | Public | Clear active session cookie |
| `GET` | `/api/auth/me` | Protected | Fetch authenticated user profile & preferences |
| `PATCH` | `/api/auth/me` | Protected | Update `name`, `email`, or `autoGhostingEnabled` |
| `PATCH` | `/api/auth/me/password` | Protected | Rotate password (`currentPassword`, `newPassword`) |
| `PATCH` | `/api/auth/me/profile-image` | Protected | Upload profile avatar (`JPG`, `JPEG`, `PNG`, `WEBP` via `file`) |
| `DELETE` | `/api/auth/me/profile-image` | Protected | Remove profile avatar from Cloudinary & user record |

#### Applications (`/api/applications`)
| Method | Endpoint | Auth | Description |
| :--- | :--- | :-: | :--- |
| `GET` | `/api/applications` | Protected | List user applications (`search`, `status`, `workType`, `dateFrom`, `dateTo`, `sortBy`, `sortOrder`) |
| `POST` | `/api/applications` | Protected | Create application & log initial `statusHistory` entry |
| `GET` | `/api/applications/:id` | Protected | Fetch single application with full `statusHistory` |
| `PATCH` | `/api/applications/:id` | Protected | Update metadata & record history if `status` changed |
| `PATCH` | `/api/applications/:id/status` | Protected | Transition `status` with optional `note` & `changedAt` |
| `DELETE` | `/api/applications/:id` | Protected | Permanently delete application and cascade-delete its linked interviews & assessments |

#### Interviews & Assessments (`/api/interviews`)
| Method | Endpoint | Auth | Description |
| :--- | :--- | :-: | :--- |
| `GET` | `/api/interviews` | Protected | List scheduled interviews & assessments (`scope`: `upcoming`/`past`/`all`, `eventType`: `interview`/`assessment`, `status`, `roundType`, `mode`, `applicationId`, `search`) |
| `POST` | `/api/interviews` | Protected | Create interview or assessment, auto-advance linked application status (with optional `applicationStatus` override or `""` to keep current), and block `wishlist`/`rejected`/`ghosted` roles |
| `GET` | `/api/interviews/:id` | Protected | Fetch single interview or assessment with populated application summary |
| `PATCH` | `/api/interviews/:id` | Protected | Update timing, links, platform, notes, status (`scheduled`, `in_progress`, `rescheduled`, `submitted`, `completed`, `cancelled`), or re-link to an eligible application |
| `DELETE` | `/api/interviews/:id` | Protected | Permanently delete scheduled interview or assessment |

#### Resumes (`/api/resumes`)
| Method | Endpoint | Auth | Description |
| :--- | :--- | :-: | :--- |
| `GET` | `/api/resumes` | Protected | List uploaded resumes with linked application counts |
| `POST` | `/api/resumes` | Protected | Upload resume (`.pdf`, `.doc`, `.docx`, `.txt`, `.rtf`, max `10 MB`) |
| `GET` | `/api/resumes/:id/file` | Protected | Stream stored resume file securely via API proxy |
| `PATCH` | `/api/resumes/:id` | Protected | Rename resume display title |
| `DELETE` | `/api/resumes/:id` | Protected | Delete resume from vault and Cloudinary |

#### Dashboard (`/api/dashboard`)
| Method | Endpoint | Auth | Description |
| :--- | :--- | :-: | :--- |
| `GET` | `/api/dashboard/overview` | Protected | Totals, active count, status & work-type counts, response/interview rates, 8-week velocity, `upcomingInterviewsCount`, and top 5 `upcomingInterviews` |
| `GET` | `/api/dashboard/activity` | Protected | Chronological feed of recent pipeline status transitions |

</details>

## 07 / Deployment & License

- **Vercel Monorepo Deployment**: [`vercel.json`](vercel.json) configures multi-service deployment for `@hireflow/api` (`apps/api/src/app.ts`) and `@hireflow/web` (`apps/web/dist`), routing `/api` and `/api/(.*)` to the Express service and all client routes to the SPA entrypoint.
- **Docker (Web)**: [`apps/web/Dockerfile`](apps/web/Dockerfile) provides a multi-stage `node:22-alpine` → `nginx:alpine` build for serving the SPA with `VITE_SERVER_URL` build-arg support and client-side routing fallback.
- **License**: Licensed under the **GNU Affero General Public License v3.0 (AGPL-3.0)** — see [`LICENSE`](LICENSE) for full terms.

<div align="center">

<br />

<img src="docs/assets/section-divider.svg" alt="" width="100%" />

**Built with precision for focused job searches — Paper `#f6f4ed` · Graphite `#131417` · Signal `#f5b700`**

</div>
