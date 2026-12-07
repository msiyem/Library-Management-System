# Library Management System

![Next.js](https://img.shields.io/badge/Next.js-16-black?logo=next.js) ![React](https://img.shields.io/badge/React-19-149eca?logo=react) ![Node.js](https://img.shields.io/badge/Node.js-CommonJS-339933?logo=nodedotjs) ![MySQL](https://img.shields.io/badge/Database-MySQL-4479A1?logo=mysql)

**A web application for managing a library catalog, student borrowing, and day-to-day librarian workflows.**

| Area | Documentation |
|---|---|
| Frontend | [Frontend README](frontend/README.md) |
| Backend and API | [Backend README](backend/README.md) |

## Overview

IICT Library Management System pairs a Next.js web interface with an Express API and MySQL database. Students can search the authenticated catalog, request books, and follow their borrow history. Librarians can manage book records and physical copies, maintain student accounts and catalog metadata, process circulation, and review operational reports.

The project centralizes catalog and circulation records that would otherwise be tracked across separate lists, while providing role-specific views for students and library staff. It is intended for a library team and its registered student users. The current application defines two roles: `librarian` and `student`.

## Features

### Accounts and access

- JWT login, logout acknowledgement, current-user profile, and password change.
- Librarian-managed student account creation, spreadsheet import, and active/inactive status control.
- Role-specific dashboard routes and API permissions.

### Catalog and inventory

- Book catalog with search and filters for title/query, ISBN, author, publisher, category, and availability.
- Librarian book creation, editing, status management, and spreadsheet import.
- Category, author, and publisher management.
- Physical copy records, accession numbers, copy status, and inventory controls.
- Optional book-cover upload to Cloudinary.

### Circulation and operations

- Student borrow requests and librarian approval or rejection.
- Librarian issue and return workflows, plus student and library circulation histories.
- Configurable borrowing period (1–365 days); the database initializes this setting to 15 days.
- Scheduled expiry of pending borrow requests.
- Librarian and student dashboards, plus five JSON reports for issued, returned, daily, monthly, and student history data.

The codebase does not implement fines, payments, notifications, or report file exports.

## User roles

| Role | Current permissions |
|---|---|
| Student | View/search the authenticated catalog and copy availability, submit and view own borrow requests, view own borrowing history/dashboard, and change own password. |
| Librarian | Manage books, copies, catalog metadata, student accounts, circulation and requests; view dashboards and reports; update borrowing-period settings. |

The backend checks JWT validity, account status, and role on protected API routes. The frontend route middleware improves navigation but does not replace backend authorization.

## Technology stack

| Layer | Technologies |
|---|---|
| Frontend | Next.js 16 App Router, React 19, TypeScript, Tailwind CSS 4, Radix UI, Recharts |
| Backend | Node.js, Express 4, CommonJS, JWT, bcrypt, Zod, Multer, `xlsx` |
| Database | MySQL via `mysql2/promise`; schema and migration utility are in `backend/src/database/` |
| Cloud services | Cloudinary for book-cover images when configured |
| Development tools | npm, TypeScript, ESLint, nodemon, Node test runner |
| Deployment | Node.js process plus reachable MySQL are supported by the code; no hosting provider or deployment manifest is specified in the repository |

## System architecture

The browser loads the Next.js frontend. Frontend server actions call the versioned Express API and forward the JWT held in an HTTP-only cookie. The API validates requests, enforces roles, reads/writes MySQL, and uses Cloudinary for configured book-cover uploads. The backend's expiry job runs within the API process.

```mermaid
flowchart LR
    Browser[Browser] --> Web[Next.js frontend]
    Web -->|HTTP JSON / multipart, Bearer JWT| API[Express API /api/v1]
    API --> DB[(MySQL)]
    API -->|Optional cover upload| Cloudinary[Cloudinary]
    API --> Job[Borrow request expiry job]
    Job --> DB
```

## Repository structure

```text
.
├── README.md
├── frontend/
│   ├── package.json
│   ├── public/                 Static logos, images, and fonts
│   └── src/
│       ├── actions/            Server actions and API helpers
│       ├── app/                Public, student, and librarian routes
│       ├── components/         Shared UI and workflow components
│       ├── hooks/              React hooks
│       ├── lib/                Session and URL helpers
│       └── types/              API types
└── backend/
    ├── package.json
    ├── uploads/covers/         Legacy/local cover directory
    └── src/
        ├── config/             Environment and database connection
        ├── controllers/        API handlers and SQL
        ├── database/           Schema, migration, seeder, SQL migrations
        ├── jobs/               Borrow request expiry task
        ├── middlewares/        Auth, role checks, validation, and errors
        ├── routes/             API routes
        ├── tests/              Node test files
        ├── utils/              Shared helpers and Cloudinary integration
        └── validators/         Zod schemas
```

## Screenshots

No application screenshots are present in the repository. The frontend does include static image assets under [`frontend/public/`](frontend/public/), but they are not UI screenshots.

## Installation and local setup

### Prerequisites

- Node.js and npm compatible with the installed package versions.
- A running MySQL-compatible database.
- Cloudinary credentials only if book-cover uploads are needed.

### 1. Clone the repository

```bash
git clone <repository-url>
cd Library-Management-System
```

### 2. Configure the backend

```bash
cd backend
npm ci
```

Create `backend/.env` with your local database values and a private JWT secret:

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

Create the schema and optionally seed accounts:

```bash
npm run migrate
```

For seeded accounts, set `SEED_ENABLED=true` plus custom `SEED_LIBRARIAN_*` and `SEED_STUDENT_*` values in the backend environment before running `npm run seed`. The seed script has development fallback credentials, so override them before using the seeder with any shared data. Cloudinary variables are optional until a cover is uploaded. See [backend environment and database instructions](backend/README.md#environment-variables).

Start the API in a terminal from `backend/`:

```bash
npm run dev
```

The API defaults to `http://localhost:5000`; check `http://localhost:5000/health` for its health response.

### 3. Configure and start the frontend

In a second terminal:

```bash
cd frontend
npm ci
```

Create `frontend/.env.local`:

```dotenv
NEXT_PUBLIC_BASE_URL=http://localhost:5000/api/v1
```

Then start the app:

```bash
npm run dev
```

Open `http://localhost:3000`. For all scripts and architecture notes, see the [frontend README](frontend/README.md).

## Environment variables

The frontend requires `NEXT_PUBLIC_BASE_URL`, which must include `/api/v1`. The backend requires `JWT_SECRET`; MySQL connection values have local defaults documented in the backend guide. Cloudinary credentials are needed for cover uploads. Seed credentials should be explicitly set before seeding. The examples above contain placeholders, not working credentials.

See the complete variable tables in the [backend README](backend/README.md#environment-variables) and [frontend README](frontend/README.md#setup). Do not commit secrets or real `.env` values.

## API documentation

The backend API is rooted at `/api/v1`, with `GET /health` at the server root. Protected routes use `Authorization: Bearer <token>`. Endpoint methods, access roles, upload formats, and query filters are listed in the [backend API reference](backend/README.md#api-reference). The repository does not include an OpenAPI/Swagger document.

## Deployment

The code supports deploying the Next.js frontend and Node.js backend as separate applications, with the backend connected to MySQL. Set the frontend API URL, backend CORS origins, database connection, and JWT secret for the target environment. Enable `DB_SSL=true` if the database requires TLS. Configure Cloudinary credentials if cover uploads are part of the deployment.

No platform-specific deployment files, container definitions, or existing deployment URL are present, so provider-specific steps require confirmation from the deployment environment. General production commands are `npm run build` and `npm run start` in `frontend/`, and `npm start` in `backend/` after `npm run migrate`.

## Contribution guidelines

1. Create a focused branch from the current default branch.
2. Keep changes scoped to one issue and update the relevant documentation when behavior changes.
3. Run the applicable project checks before opening a pull request. The backend provides `npm test`; both packages provide lint/build scripts as documented in their READMEs.
4. Open a pull request with a clear summary, setup or migration impact, and screenshots for UI changes where useful.

## License and acknowledgements

No license file or confirmed license is present in this repository. Add licensing information only after the project maintainers confirm the intended license. The UI uses open-source libraries listed in the frontend and backend package manifests.

## Documentation navigation

- [Frontend guide](frontend/README.md)
- [Backend, database, and API guide](backend/README.md)
