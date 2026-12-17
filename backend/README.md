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

## Vercel deployment

Create two Vercel projects from this repository. Set the frontend project Root Directory to frontend and the backend project Root Directory to backend. The Express app is exported from src/index.ts for Vercel Functions.

Set these backend project environment variables in Vercel (do not commit secrets): DATABASE_URL, JWT_SECRET, ADMIN_EMAIL, ADMIN_PASSWORD, CLOUDINARY_CLOUD_NAME, CLOUDINARY_API_KEY, CLOUDINARY_API_SECRET, and FRONTEND_ORIGIN. Set FRONTEND_ORIGIN to the exact deployed frontend origin, such as https://your-frontend.vercel.app (no trailing slash). Multiple origins may be comma-separated.

The frontend production build reads VITE_API_BASE_URL from frontend/.env.production, currently set to https://intern00.vercel.app. Keep this equal to the backend deployment URL. After changing either Vercel project settings or code, redeploy the project.

## API documentation

- Swagger UI: `http://localhost:4000/api/docs`
- OpenAPI JSON: `http://localhost:4000/api/openapi.json`

The OpenAPI document describes implemented routes, request bodies, roles, Bearer and cookie authentication, success/error messages, and application document uploads. In Swagger UI, call `POST /api/auth/login`, copy the returned `token`, select **Authorize**, and paste the token to call protected routes. The web frontend continues to use the HTTP-only session cookie. To manage students without copying database IDs, use `GET /api/admin/students/by-email?email=...`, then `PATCH` or `DELETE` the same `/api/admin/students/by-email` endpoint with that email query parameter. The password is write-only and can be replaced, but is never returned.
