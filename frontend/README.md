# IICT Library Management System — Frontend

The frontend is a Next.js App Router application for students and librarians. It provides role-specific library workflows and communicates with the Express API documented in [`../backend/README.md`](../backend/README.md).

## Features

- Student and librarian dashboards with role-specific navigation.
- Student book browsing, search/filtering, borrow requests, request history, borrow history, and account password changes.
- Librarian book and physical-copy management, CSV/XLSX imports, categories, authors, publishers, student directory, circulation, reports, and borrowing-period settings.
- Server-rendered pages and server actions for data access, with client components for interactive controls.
- Responsive interface, light/dark theme support, reusable data tables, search, filters, pagination, dialogs, and status indicators.

## Technology

Next.js 16, React 19, TypeScript, Tailwind CSS 4, Radix UI, shadcn-style components, Lucide icons, Recharts, Zod, and Sonner. See [`package.json`](package.json) for the complete dependency list and versions.

## Structure

```text
src/
  actions/       Server actions and API request helpers
  app/           App Router pages, layouts, route actions, and error states
    auth/        Login and student registration UI
    librarian/   Librarian workflows
    student/     Student workflows
  components/    Shared layout, public, book, borrow, profile, and UI components
  hooks/         Reusable React hooks
  lib/           Cookie, API, URL, and formatting helpers
  types/         TypeScript API response types
  middleware.ts  Role-aware route guard for dashboard paths
public/          Static images, logos, and fonts
```

## Setup

Requirements: Node.js compatible with the installed Next.js release and npm.

```bash
cd frontend
npm ci
```

Create `frontend/.env.local` (or set the variable in the frontend runtime environment):

```dotenv
NEXT_PUBLIC_BASE_URL=http://localhost:5000/api/v1
```

`NEXT_PUBLIC_BASE_URL` must point to the API root and include `/api/v1`. The local backend defaults to port `5000`. Configure the backend separately using [`../backend/README.md`](../backend/README.md).

## Commands

| Command | Purpose |
|---|---|
| `npm run dev` | Start Next.js development server (normally `http://localhost:3000`) |
| `npm run build` | Create a production build |
| `npm run start` | Serve the production build |
| `npm run lint` | Run ESLint |

Run from the `frontend/` directory. `npm ci` uses the committed lockfile.

## API, sessions, and access control

The frontend server actions call the backend with `NEXT_PUBLIC_BASE_URL`. Protected calls send a bearer JWT. Login stores the token and role in HTTP-only, same-site cookies; logout clears the session. The Next.js middleware redirects unauthenticated users from `/librarian/*` and `/student/*` to login and redirects a mismatched role to its own dashboard. The backend independently authenticates requests and enforces role permissions; the frontend guard is not the security boundary.

The public landing page and login/registration screens are frontend routes. The backend's `POST /auth/register` endpoint currently rejects public registration; librarian-managed student creation uses `/users/students`. See the backend API reference for exact behavior.

Book cover URLs may be absolute Cloudinary URLs or backend-relative `/uploads/...` paths. `NEXT_PUBLIC_BASE_URL` is also used to derive the backend origin for relative assets.

## UI and design system

Reusable components under `src/components/ui` provide accessible primitives built around Radix UI and Tailwind CSS. Shared application components cover navigation, tables, search, filters, status badges, pagination, dialogs, forms, and loading/error states. Theme state is handled with `next-themes`.

## Production deployment

Deploy the frontend as a Node.js Next.js application using the repository's `build` and `start` scripts, or use a platform that supports Next.js deployment. Set `NEXT_PUBLIC_BASE_URL` to the reachable production API origin ending in `/api/v1` at build/runtime as required by the hosting platform. Configure the backend CORS allowlist to include the deployed frontend origin. No deployment provider or hosted frontend configuration is defined in this repository.

## Related documentation

- [Project overview and local setup](../README.md)
- [Backend, database, and API reference](../backend/README.md)
