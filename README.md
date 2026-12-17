# Find Internship

Find Internship includes a React/Vite frontend and an Express/Prisma backend backed by PostgreSQL on Neon, with Cloudinary document storage.

## Run locally

1. In `backend/`, run `npm install`.
2. Copy `backend/.env.example` to `backend/.env`; set Neon, JWT, administrator, and Cloudinary values. Keep `.env` private.
3. From `backend/`, run `npm run prisma:generate` and `npm run prisma:push` to create/update the database schema.
4. Start the API from `backend/` with `npm run dev`.
5. Start the frontend from `frontend/` with `npm install` and `npm run dev`.
6. Open the Vite URL, normally `http://localhost:5173`.

The frontend proxies `/api` requests to the API on port 4000. The health endpoint is `GET /api/health`.

## Accounts and platform data

- Student sign-up creates an active database account. Student login opens the student dashboard unless the student is returning to a page they were browsing.
- Organisation sign-up creates a pending account. Admins approve or reject it under **Manage Companies** before the organisation can sign in.
- Admin accounts are provisioned from `ADMIN_EMAIL` and `ADMIN_PASSWORD`; public sign-up cannot create administrators.
- Passwords are hashed. Login sessions use HTTP-only cookies and protected routes verify sessions with the API.
- Admin students, organisations, internships, applications, categories, settings, dashboard totals, and reports are database-backed.
- Internship application CVs and motivation letters upload to Cloudinary; application metadata is stored in Neon.

The public demo listings have been replaced by active database internships. Create or approve a listing to publish it.
