# IICT Library Management System — Backend

Express API for the IICT Library Management System. It uses MySQL through `mysql2`, validates request data with Zod, and enforces JWT authentication and librarian/student permissions. Controllers contain the SQL and business logic directly; the repository has no separate model or service layer.

## Features

- Student and librarian authentication, profiles, password changes, and librarian-managed student accounts.
- Book catalog, metadata, physical-copy/accession tracking, book-cover uploads, and spreadsheet imports.
- Borrow requests, librarian approvals/rejections, issuing and returning copies, and circulation history.
- Librarian and student dashboards, five JSON reports, and configurable borrowing period.
- Input validation, centralized API errors, CORS configuration, and a scheduled job that expires pending borrow requests.

## Technology and architecture

Node.js (CommonJS), Express 4, MySQL 8-compatible SQL, `mysql2`, JWT, bcrypt, Zod, Multer, and `xlsx`. Cover images are uploaded directly to Cloudinary using the built-in HTTPS integration when Cloudinary credentials are configured. The server serves the `backend/uploads` directory as a legacy/static `/uploads` path as well.

```text
src/
  app.js, server.js       Express setup and server startup
  config/                 Environment, MySQL pool, logger
  controllers/            Request handlers and SQL
  database/               schema.sql, migrate.js, seed.js, migrations/
  jobs/                   Borrow-request expiry job
  middlewares/            Authentication, RBAC, validation, uploads, errors
  routes/                 Versioned API route definitions
  tests/                  Node test-runner tests
  utils/                  JWT, hashing, dates, pagination, Cloudinary, API response/error
  validators/             Zod schemas for input validation
uploads/covers/           Legacy/local cover asset directory
```

## Requirements and setup

Use Node.js and npm, plus a MySQL-compatible server reachable by the backend. From the repository root:

```bash
cd backend
npm ci
```

Create `backend/.env` with values for your environment. A minimal local example is:

```dotenv
PORT=5000
NODE_ENV=development
DB_HOST=localhost
DB_PORT=3306
DB_USER=root
DB_PASSWORD=your-local-database-password
DB_NAME=iict_library
DB_SSL=false
JWT_SECRET=replace-with-a-long-random-secret
JWT_EXPIRES_IN=7d
CORS_ORIGINS=http://localhost:3000
APP_TIME_ZONE=Asia/Dhaka
```

`JWT_SECRET` is required. Database host, user, and database name default to `localhost`, `root`, and `iict_library`; database port defaults to `3306`, and an empty database password is allowed by configuration. `DB_SSL=true` enables TLS (minimum TLS 1.2). For deployment, supply private values through the host's secret/environment settings and use a strong unique JWT secret.

## Environment variables

| Variable | Required | Description / default |
|---|---:|---|
| `PORT` | No | HTTP port; `5000` |
| `NODE_ENV` | No | Runtime mode; `development` |
| `DB_HOST` | No | MySQL host; `localhost` |
| `DB_PORT` | No | MySQL port; `3306` |
| `DB_USER` | No | MySQL user; `root` |
| `DB_PASSWORD` | No | MySQL password; empty string |
| `DB_NAME` | No | Database name; `iict_library` |
| `DB_SSL` | No | Exactly `true` enables TLS 1.2+; otherwise disabled |
| `JWT_SECRET` | **Yes** | Secret used to sign and verify JWTs; use a strong private value |
| `JWT_EXPIRES_IN` | No | JWT lifetime; `7d` |
| `BCRYPT_SALT_ROUNDS` | No | bcrypt cost; `10` |
| `CORS_ORIGINS` | No | Comma-separated allowed origins; defaults to `http://localhost:3000` |
| `APP_TIME_ZONE` | No | Time zone used for business-date calculations; `Asia/Dhaka` |
| `CLOUDINARY_CLOUD_NAME` | For cover uploads | Cloudinary cloud identifier |
| `CLOUDINARY_API_KEY` | For cover uploads | Cloudinary API key |
| `CLOUDINARY_API_SECRET` | For cover uploads | Cloudinary API secret; keep private |
| `CLOUDINARY_FOLDER` | No | Cloudinary folder; `library/covers` |
| `SEED_ENABLED` | No | Seed script flag; only the literal `true` enables it |
| `SEED_LIBRARIAN_NAME` / `SEED_LIBRARIAN_EMAIL` / `SEED_LIBRARIAN_PASSWORD` | No | Seeded librarian identity; defaults are development placeholders and must be overridden before seeding any shared or deployed environment |
| `SEED_STUDENT_NAME` / `SEED_STUDENT_EMAIL` / `SEED_STUDENT_PASSWORD` | No | Seeded student identity; defaults are development placeholders and must be overridden before seeding any shared or deployed environment |

The seeder reads the `SEED_*` values when invoked. Review `src/database/seed.js` before using it in a shared environment. Never commit `.env` files or real secrets.

## Database and migrations

`src/database/schema.sql` creates the current tables idempotently: `users`, `categories`, `authors`, `publishers`, `books`, `book_copies`, `borrow_transactions`, `borrow_requests`, and `library_settings`. The schema uses foreign keys to protect related records and stores roles/statuses as enums. The singleton `library_settings` row starts with a 15-day borrowing period.

Run the migration utility after setting the database connection values:

```bash
npm run migrate
```

It creates the configured database if needed, applies `schema.sql`, and contains compatibility steps for earlier schema versions, including physical-copy/accession data and book/student metadata. It can alter existing data; back up an existing database before running it. The SQL files under `src/database/migrations/` are historical, individually named migrations and are not run by a separate migration framework; `npm run migrate` is the current entry point.

## Librarian database backups

The librarian Database Backup page generates a compressed export of the configured MySQL database and downloads it directly to the librarian's computer. The backend writes to a unique temporary directory under the operating system's temp folder and deletes that directory when the response finishes or disconnects. No backup history is kept on the server, and there is no restore endpoint or external storage integration. Existing `database_backups` metadata tables from earlier deployments are left untouched but are no longer used.

The authenticated endpoint is `POST /api/v1/database-backups`; it is restricted to librarians. The frontend's same-origin route forwards the existing HttpOnly authentication cookie to this backend endpoint. The response is `application/gzip` with a generated `.sql.gz` attachment filename.

`MYSQLDUMP_PATH` is an optional executable override. Locally, set it to the executable's full path if `mysqldump` is not on PATH, for example `C:\xampp\mysql\bin\mysqldump.exe`. On Render Native Node.js, the build provisions a pinned MySQL Linux x64 client into `vendor/mysql-client`; leave the override unset. `DATABASE_BACKUP_TIMEOUT_MS` defaults to 900000 (15 minutes).

### Render deployment

Keep the existing Render **Web Service** on the **Native Node.js** runtime with Root Directory `backend`. No Docker runtime, external storage, persistent disk, or runtime package installation is used. The build downloads the pinned official MySQL 8.0.46 Linux x86_64 minimal archive, verifies its published MD5 checksum, extracts `mysqldump` plus the archive's client libraries, then runs `mysqldump --version` before placing these files in the backend deploy artifact. The deployment start check executes the artifact's client in the actual runtime and fails service startup with a clear error if it cannot load or run.

Set these Render commands:

```text
Build Command: npm ci && npm run provision:mysqldump
Start Command: npm run verify:backup-runtime && npm start
```

Render environment variables are the same backend settings used by the existing service: `DB_HOST`, `DB_PORT`, `DB_USER`, `DB_PASSWORD`, `DB_NAME`, `DB_SSL`, `JWT_SECRET`, `CORS_ORIGINS`, and optional `DATABASE_BACKUP_TIMEOUT_MS` (default 900000). Do not set `MYSQLDUMP_PATH` on Render unless deliberately overriding the bundled client. Keep secrets in Render's environment settings. Locally, Windows keeps using `MYSQLDUMP_PATH`/PATH and the existing XAMPP/standalone path candidates; the Linux bundle step skips non-Linux build hosts.

The build script is pinned to MySQL 8.0.46's official Linux x86_64 minimal archive and verifies its published checksum before extraction. It bundles the MySQL-provided client libraries, while relying on the compatible Linux system C runtime. The runtime verification command confirms all runtime shared-library dependencies can load on Render. If this service is moved to another Native runtime architecture or OS, provisioning fails clearly until a matching pinned bundle is configured.

No backup files persist on Render: each export is written to a unique OS temporary directory and removed after the response completes or disconnects. Render Native runtimes use Debian 12, but `mysqldump` is not in Render's documented guaranteed tool list, so the service bundles it rather than depending on runtime PATH or build-only package installations. See [Render Native Runtimes](https://render.com/docs/native-runtimes) and [Render deploy troubleshooting](https://render.com/docs/troubleshooting-deploys).

To create demo accounts, set `SEED_ENABLED=true` and set the `SEED_*` values to non-default credentials, then run:

```bash
npm run seed
```

Inspect seeder behavior in source before using it against data you need to preserve.

## Run and verify

```bash
npm run dev
```

The server checks its MySQL connection before listening. The default local API base is `http://localhost:5000/api/v1`; `GET /health` is an unauthenticated health endpoint. Other available commands:

| Command | Purpose |
|---|---|
| `npm start` | Start server with Node.js |
| `npm run dev` | Start with nodemon |
| `npm run provision:mysqldump` | Provision checksum-verified Linux x64 client during Render build (skips Windows) |
| `npm run verify:backup-runtime` | Confirm the selected dump executable runs and its shared libraries load |
| `npm run migrate` | Create/update schema |
| `npm run seed` | Run configured account seeding |
| `npm test` | Run Node's built-in test runner |

## API conventions and authentication

API routes use the `/api/v1` prefix. Protected endpoints expect `Authorization: Bearer <token>`. Login returns a JWT; the frontend stores it in an HTTP-only cookie and its server actions forward it. The API checks account status and role on each protected request. `POST /api/v1/auth/register` deliberately returns a denial; students are created by an authorized librarian through `/users/students`. The `GET /health` and `GET /` root health/info routes do not use the `/api/v1` prefix.

Validation middleware applies Zod schemas where present. Errors flow through the not-found and centralized error middleware and use the API response/error helpers. JSON is accepted for standard requests; cover uploads are multipart form data. Book cover uploads accept JPG, PNG, or WEBP up to 15 MB. Book imports accept CSV, XLSX, or XLS; student imports accept XLSX. Spreadsheet upload fields are named `file` and are limited to 10 MB.

## API reference

All paths below are relative to `/api/v1`. Unless marked **Public**, authenticate first. `Librarian` and `Student` indicate the required role. Query parameters are shown where supported; validation and response fields are defined in `src/validators/` and `src/controllers/`.

### Authentication

| Method | Path | Access | Purpose |
|---|---|---|---|
| `POST` | `/auth/register` | Public | Deliberately denies public registration; use librarian student creation |
| `POST` | `/auth/login` | Public | Authenticate with email and password; returns user and token |
| `POST` | `/auth/logout` | Any authenticated user | Acknowledge logout (JWT is stateless; client clears its cookie) |
| `PATCH` | `/auth/change-password` | Any authenticated user | Change current user's password |
| `GET` | `/auth/me` | Any authenticated user | Return current user profile |

### Books and physical copies

| Method | Path | Access | Purpose |
|---|---|---|---|
| `GET` | `/books` | Any authenticated user | Search/filter and paginate books (`q`, `isbn`, `author`, `publisher`, `category`, `availability`, `page`, `limit`) |
| `GET` | `/books/:id` | Any authenticated user | Get book details |
| `POST` | `/books` | Librarian | Create book; multipart cover field `cover_image` optional |
| `PUT` | `/books/:id` | Librarian | Update book; multipart cover field `cover_image` optional |
| `DELETE` | `/books/:id` | Librarian | Delete book where circulation/copy constraints allow |
| `PATCH` | `/books/:id/status` | Librarian | Change active status |
| `POST` | `/books/import` | Librarian | Import CSV/XLSX/XLS, multipart field `file` |
| `GET` | `/books/:id/copies` | Librarian or Student | List copy inventory |
| `GET` | `/books/copies/search` | Librarian | Search copy inventory |
| `POST` | `/books/:id/copies` | Librarian | Add physical copies |
| `POST` | `/books/:id/copies/assign-accessions` | Librarian | Assign accession numbers to eligible copies |
| `PATCH` | `/books/copies/:copyId` | Librarian | Update a physical copy |
| `DELETE` | `/books/copies/:copyId` | Librarian | Archive or delete a copy, subject to its state |

### Catalog metadata

These endpoints exist for each of `/categories`, `/authors`, and `/publishers`:

| Method | Path | Access | Purpose |
|---|---|---|---|
| `GET` | `/categories`, `/authors`, `/publishers` | Any authenticated user | List records |
| `GET` | `/categories/:id`, `/authors/:id`, `/publishers/:id` | Any authenticated user | Get one record |
| `POST` | `/categories`, `/authors`, `/publishers` | Librarian | Create record |
| `PUT` | `/categories/:id`, `/authors/:id`, `/publishers/:id` | Librarian | Update record |
| `DELETE` | `/categories/:id`, `/authors/:id`, `/publishers/:id` | Librarian | Delete record, subject to references |

### Students

All `/users/students` endpoints require a librarian role.

| Method | Path | Purpose |
|---|---|---|
| `GET` | `/users/students` | Search/list students |
| `POST` | `/users/students` | Create a student account |
| `POST` | `/users/students/import` | Import `.xlsx` workbook, multipart field `file` |
| `GET` | `/users/students/:id` | Get student details/history view |
| `PATCH` | `/users/students/:id/status` | Change student active status |

### Circulation, requests, dashboards, and settings

| Method | Path | Access | Purpose |
|---|---|---|---|
| `POST` | `/borrow/issue` | Librarian | Issue a book/copy to a student |
| `POST` | `/borrow/:id/return` | Librarian | Record a return |
| `GET` | `/borrow` | Librarian | List circulation records (filters include status, student, date range, pagination) |
| `GET` | `/borrow/me` | Student | Current student's circulation history |
| `GET` | `/borrow/student/:studentId` | Librarian | A student's circulation history |
| `POST` | `/borrow/requests` | Student | Submit a borrow request |
| `GET` | `/borrow/requests/me` | Student | List own requests |
| `GET` | `/borrow/requests` | Librarian | List requests for review |
| `POST` | `/borrow/requests/:id/accept` | Librarian | Accept a request and create its circulation transaction |
| `POST` | `/borrow/requests/:id/reject` | Librarian | Reject a request |
| `GET` | `/dashboard/student` | Student | Student dashboard summary |
| `GET` | `/dashboard/librarian` | Librarian | Librarian dashboard summary |
| `GET` | `/settings` | Librarian | Read library settings |
| `PATCH` | `/settings/borrowing-period` | Librarian | Set borrowing period from 1 to 365 days (`borrowing_period_days`) |

### Reports (librarian)

| Method | Path | Purpose |
|---|---|---|
| `GET` | `/reports/issued-books` | Currently unreturned books |
| `GET` | `/reports/returned-books?from=YYYY-MM-DD&to=YYYY-MM-DD` | Returns in a date range |
| `GET` | `/reports/student/:studentId` | Student borrowing history |
| `GET` | `/reports/daily-issued?date=YYYY-MM-DD` | Issues for a date (defaults to business today) |
| `GET` | `/reports/monthly-issued?year=YYYY&month=M` | Issues for a month (defaults to current business month) |

Reports return JSON; there is no report file-export endpoint in the current API.

### Request example

```bash
curl http://localhost:5000/api/v1/books \
  -H "Authorization: Bearer <token>"
```

Use the validators and controller handlers as the source of truth for exact payload schemas and response shapes. There is no generated OpenAPI/Swagger specification in the repository.

## Cloudinary covers

The API uploads book covers to Cloudinary using the configured `CLOUDINARY_*` credentials. Create/configure those values to use cover uploads. If not configured, a cover upload returns an API error; other features do not need Cloudinary credentials. Cover upload responses store a secure Cloudinary URL. The static `/uploads` mount remains in the app for legacy/local assets.

## Deployment

The repository defines a Node.js API process and a MySQL database connection but does not specify a deployment provider, container setup, or hosted database. Deploy the backend to a Node.js host, configure its environment variables and MySQL network/TLS settings, run `npm ci` and `npm run migrate`, then start it with `npm start`. Configure `CORS_ORIGINS` with the exact frontend origin, and set the frontend's `NEXT_PUBLIC_BASE_URL` to this API's `/api/v1` URL. Set Cloudinary credentials if cover uploads are required. Run the expiry job with the API process; it starts automatically with the server.

## Related documentation

- [Project overview and local setup](../README.md)
- [Frontend setup and architecture](../frontend/README.md)
