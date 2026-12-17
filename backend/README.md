# Backend

Express 5, Prisma 6, and PostgreSQL API for Find Internship. Application files upload to Cloudinary. Copy `.env.example` to `.env`; the real local `.env` is ignored by Git.

## Commands

- `npm install`
- `npm run prisma:generate`
- `npm run prisma:push` (creates or updates the database schema)
- `npm run dev`
- `npm run build`

For a production deployment, install from the lockfile with `npm ci`, run `npm run prisma:generate`, apply the Prisma schema with `npm run prisma:push`, then build with `npm run build` and start with `npm start`. The schema includes indexes for organisation listings, student application history, and recent records. The current Neon database has been synchronized with these indexes.

The API compresses responses larger than 1 KB. Public internship lists and platform totals are cached briefly; account and admin responses remain uncached. The frontend loads admin, organisation, authentication, and application screens as separate chunks.

The API listens on port 4000. Auth endpoints are under `/api/auth`; admin CRUD and reports are under `/api/admin`; public internships use `/api/internships`; student application upload and history use `/api/applications`; organisation workspace APIs use `/api/company`.

## API documentation

- Swagger UI: `http://localhost:4000/api/docs`
- OpenAPI JSON: `http://localhost:4000/api/openapi.json`

The OpenAPI document describes the implemented routes, request bodies, roles, cookie authentication, and application document uploads. Sign in through `POST /api/auth/login` before trying protected routes; the browser stores the HTTP-only session cookie automatically.
