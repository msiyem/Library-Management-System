# IICT Library Management System - Frontend (Simplified)

A Next.js 16 (App Router) frontend paired with the simplified MySQL backend built earlier in
this project. Two roles only - **librarian** and **student** - no reservations, fines,
payments, or notifications, matching the trimmed-down spec.

Every page is a server component; interactivity lives in small `"use client"` islands (forms,
dialogs, tables with actions) that receive server-fetched data as props - same pattern used
throughout this project.

## Getting Started

```bash
npm install
cp .env.example .env.local
# NEXT_PUBLIC_BASE_URL=http://localhost:5000/api/v1  (matches the backend's default port)
npm run dev
```

The backend requires authentication for **every** endpoint except login, so this frontend has
no public book catalog - the landing page is just a simple marketing page with a login link.

## What's different from the earlier (Postgres) frontend

- **Two roles, not three**: `librarian` and `student` (lowercase, matching the backend's MySQL
  ENUM exactly) - no admin role.
- **No camelize adapter needed on reads.** The Node/MySQL backend aliases every joined/computed
  SQL column directly to camelCase (`b.shelf_number AS shelfNumber`), so `public_api_call` /
  `private_api_call` don't need the deep snake_case-to-camelCase conversion the Postgres-backed
  version required. Request *bodies* still use the backend's expected snake_case for a handful
  of fields (`book_id`, `student_id`, `issue_date`, `author_id`, `publisher_id`, `category_id`,
  `shelf_number`, `total_copies`) - those are set explicitly in each action.
- **One author per book** (`author_id`, a single select) - not a multi-author picker.
- **No due dates or fines anywhere.** Borrow records only track issue date, return date, and
  status (`borrowed` | `returned`).
- **No avatar upload, no profile editing.** The backend only supports login / logout /
  change-password, so the profile page is read-only account info + a change-password form.
- **Book covers use plain `<img>` tags**, not `next/image` - covers are served from the
  backend's own `/uploads/covers/` path (configurable via `NEXT_PUBLIC_BASE_URL`), not a fixed
  CDN host, so there's no hostname to bake into `next.config.ts`.
- **Reports are JSON-only** (no CSV/Excel/PDF export) - the backend doesn't generate files,
  matching "basic reports" in the spec. Five report types, each with its own input fields
  (date range, student picker, single date, or year+month).

## Folder Structure

```
src/
  middleware.ts        edge-level auth/role guard for /librarian and /student
  app/
    page.tsx             public landing page (server component)
    auth/login/          the only auth route - no register, no forgot-password
    librarian/           dashboard, books/categories/authors/publishers mgmt,
                         issue/return desk, borrow records, students directory + history,
                         reports, profile
    student/             dashboard, book search (read-only), my borrows, profile
  actions/              global server actions (public/private api call helpers, auth session,
                         book/category/author/publisher reads, student directory search)
  components/
    layout/              AppSidebar, DashboardShell, nav icon registry, theme toggle
    public/              SiteHeader, SiteFooter, hero/features sections, user dropdown menu
    books/                BookCard, BookGrid, BookFilterBar
    borrow/                BorrowRecordsTable (shared by librarian records + student borrows +
                          student-history detail page)
    profile/              ProfileView, ChangePasswordCard (shared by both roles)
    shared/                PageHeader, StatCard, StatusBadge, AvailabilityBadge, ConfirmDialog,
                          ErrorState, pagination, search bar, status filter, AsyncCombobox,
                          SimpleEntityManager (categories - has a description field),
                          NameOnlyEntityManager (authors/publishers - name only)
  types/                 one file per backend response shape (numeric IDs, matches MySQL schema)
```

## A Note on This Build

Generated without `npm install` or a live backend in the authoring environment, so it's been
checked with static analysis rather than a real run:
- all 159 source files: brace/paren balance verified
- every `@/...` and relative import resolves to an actual file
- every `page.tsx`/`layout.tsx` confirmed to have zero `"use client"` directives
- every shadcn `ui/` import cross-checked against that file's actual exports
- every required npm package cross-checked against `package.json`

Run `npm install && npm run build` as your first step and treat any TypeScript errors as normal
first-pass fixes.
