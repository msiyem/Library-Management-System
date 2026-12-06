# IICT Library Management System - Backend (Simplified, MySQL)

A deliberately simple backend covering exactly the requirements in the spec: two roles
(**librarian**, **student**), book/category/author/publisher management, book issue/return,
borrowing history, dashboards, and five basic reports. No reservations, fines, payments, or
notifications - those were out of scope for this version.

## Folder Structure

```
src/
  config/           env.js, db.js (MySQL pool), logger.js
  routes/           one file per resource, thin - just wires middleware + controller
  controllers/      ALL logic + raw SQL queries inline (no separate services/models layer)
  middlewares/      auth (JWT), rbac (role check), validate (Zod), upload (multer), error handling
  validators/        Zod schemas per resource
  database/
    schema.sql       idempotent CREATE TABLE IF NOT EXISTS statements
    migrate.js        creates the database (if needed) and runs schema.sql
    seed.js           creates one librarian + one student account from .env
  app.js / server.js
Book cover images are uploaded to Cloudinary. Configure `CLOUDINARY_CLOUD_NAME`,
`CLOUDINARY_API_KEY`, and `CLOUDINARY_API_SECRET` in the backend environment.
`CLOUDINARY_FOLDER` optionally selects the Cloudinary folder (default: `library/covers`).
MySQL TLS is controlled by `DB_SSL`. Set `DB_SSL=false` for a local MySQL server that does
not support TLS. For TiDB Cloud or another TLS-required database, set `DB_SSL=true` in the
backend environment both locally and in the deployment platform's environment variables.
The connection requires TLS 1.2 or newer and verifies certificates using Node.js's trusted
certificate authorities.
```

As requested, there is **no models or services folder** - every controller talks to MySQL
directly via `pool.query(...)`, with a small `SELECT` column-alias constant at the top of each
controller file for reuse between its own functions (not a shared model layer, just local
reuse within that one file).

## Data Model

- `users` - id, name, email, password (bcrypt hash), role (`librarian` | `student`), phone
- `categories` - id, name, description
- `authors` - id, name
- `publishers` - id, name
- `books` - isbn, title, author_id, publisher_id, category_id, edition, language,
  shelf_number, total_copies, available_copies, description, cover_image
  - **One author per book** (single `author_id` foreign key), matching the spec's book field
    list which says "Author" (singular), not "Authors".
- `borrow_transactions` - book_id, student_id, librarian_id (who issued/received), issue_date,
  return_date, status (`borrowed` | `returned`)
  - No due dates, no fines - the spec's Book Issue/Return/History sections only mention issue
    date, return date, and status.

All API responses use camelCase keys (`shelfNumber`, `totalCopies`, `availableCopies`,
`bookTitle`, `studentName`, ...) even though the database itself uses snake_case columns -
every joined/computed column is aliased to camelCase directly in the SQL (e.g.
`b.shelf_number AS shelfNumber`), so there's no need for any camelCase/snake_case conversion
layer on the client side, unlike the earlier PostgreSQL-based version of this project.

## Setup

```bash
npm install
cp .env.example .env
# edit .env: set your MySQL password, JWT secret, etc.

npm run migrate   # creates the database and tables
npm run seed       # creates one librarian + one student account (see .env for credentials)
npm run dev        # starts the server with nodemon
```

Server runs on `http://localhost:5000` by default. All API routes are mounted under `/api/v1`.

### Physical copy tracking migration

Run `npm run migrate` from `backend/` against an existing database before starting the updated application. The migration preserves existing books, requests, and loan rows. Existing loans keep `book_copy_id = NULL` and are shown as legacy transactions whose physical copy was not recorded; no accession numbers are generated for them. Existing aggregate copy counts are retained in `books.legacy_untracked_copies` and `books.legacy_untracked_available_copies`, while the normal inventory counters become counts of registered `book_copies` only.

Librarians can register known available legacy stock by entering its real accession number and selecting the legacy registration option in the book copy manager. New acquisitions should be added without that option. Each spreadsheet import row represents exactly one physical copy and must include an `Accession Number`; do not provide multiple numbers in one cell. The default borrowing period remains 15 days in `library_settings` (row `id = 1`).

## Authentication

Every route requires a valid JWT **except** `POST /api/v1/auth/register` and
`POST /api/v1/auth/login`. Send the token as `Authorization: Bearer <token>`.

Students can self-register via `POST /api/v1/auth/register` - this always creates a `student`
account regardless of what's sent in the request body (there's no `role` field to submit), so
nobody can register themselves as a librarian this way. Librarian accounts are still
provisioned via `npm run seed` (or created directly in the database) - there's no
self-registration path for librarians, matching the idea that only an existing librarian
(or the system operator) should be able to grant that role.

### API Reference

| Method | Path | Role | Description |
|---|---|---|---|
| POST | `/auth/register` | - | `{ name, email, password, confirmPassword, phone? }` -> `{ user, token }`. Always creates a `student` account. |
| POST | `/auth/login` | - | `{ email, password }` -> `{ user, token }` |
| POST | `/auth/logout` | any | Stateless - just an acknowledgement endpoint |
| PATCH | `/auth/change-password` | any | `{ currentPassword, newPassword }` |
| GET | `/auth/me` | any | Current user profile |

### Books
| Method | Path | Role | Description |
|---|---|---|---|
| GET | `/books` | any | `?q=&isbn=&author=&publisher=&category=&availability=available\|borrowed&page=&limit=` |
| GET | `/books/:id` | any | Book detail |
| POST | `/books` | librarian | multipart/form-data: `isbn, title, author_id?, publisher_id?, category_id?, edition?, language?, shelf_number?, total_copies, description?, cover_image? (file)` |
| PUT | `/books/:id` | librarian | Same fields, all optional; changing `total_copies` keeps `available_copies` consistent with copies currently checked out |
| DELETE | `/books/:id` | librarian | Blocked (409) if any copies are currently borrowed |

### Categories / Authors / Publishers
Identical shape for all three (`/categories`, `/authors`, `/publishers`):
| Method | Path | Role |
|---|---|---|
| GET | `/` | any |
| GET | `/:id` | any |
| POST | `/` | librarian |
| PUT | `/:id` | librarian |
| DELETE | `/:id` | librarian |

(Authors/publishers only have a `name` field; categories also have `description` - matching
what the spec actually asked for management of, without inventing extra fields.)

### Borrow
| Method | Path | Role | Description |
|---|---|---|---|
| POST | `/borrow/issue` | librarian | `{ book_id, student_id, issue_date }` - decrements `available_copies`, fails with 409 if none available |
| POST | `/borrow/:id/return` | librarian | Marks returned, increments `available_copies` |
| GET | `/borrow` | librarian | All transactions - `?status=&student_id=&from=&to=&page=&limit=` |
| GET | `/borrow/me` | student | Own borrow history - `?status=&page=&limit=` |
| GET | `/borrow/student/:studentId` | librarian | A specific student's full history |

### Dashboard
| Method | Path | Role | Returns |
|---|---|---|---|
| GET | `/dashboard/librarian` | librarian | `totalBooks, totalCopies, availableBooks, borrowedBooks, issuedToday, returnedToday` |
| GET | `/dashboard/student` | student | `currentlyBorrowed, totalBorrowed, recentlyBorrowed[]` |

### Reports (librarian only)
| Method | Path | Description |
|---|---|---|
| GET | `/reports/issued-books` | Books currently issued (not yet returned) |
| GET | `/reports/returned-books?from=YYYY-MM-DD&to=YYYY-MM-DD` | Books returned within a date range |
| GET | `/reports/student/:studentId` | Full borrowing history of one student |
| GET | `/reports/daily-issued?date=YYYY-MM-DD` | Books issued on a given day (defaults to today) |
| GET | `/reports/monthly-issued?year=YYYY&month=M` | Books issued in a given month (defaults to current month) |

Reports return plain JSON (`{ report, count, rows }`) - no CSV/Excel/PDF export in this
simplified version, since that wasn't part of the spec.

## A note on this build

Written as source files without a live MySQL instance or `npm install` in the authoring
environment, so it's been checked with static analysis (brace/paren balance across every file,
every `require(...)` path resolves to a real file, every route wires up an existing controller
export) rather than an actual run. Run `npm install && npm run migrate && npm run seed && npm run dev`
as your first step.
