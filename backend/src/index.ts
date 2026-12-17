import 'dotenv/config';
import express from 'express';
import cors from 'cors';
import cookieParser from 'cookie-parser';
import compression from 'compression';
import swaggerUi from 'swagger-ui-express';
import { ZodError } from 'zod';
import { openApiSpec } from './openapi.js';
import { ensureAdminAccount, prisma } from './db.js';
import { authRouter } from './routes/auth.js';
import { adminRouter } from './routes/admin.js';
import { applicationRouter } from './routes/applications.js';
import { companyRouter, internshipRouter } from './routes/internships.js';

const app = express();
const port = Number(process.env.PORT || 4000);
const frontendOrigin = process.env.FRONTEND_ORIGIN || 'http://localhost:5173';

app.disable('x-powered-by');
app.use(compression());
app.use(cors({ origin: frontendOrigin, credentials: true }));
app.use(express.json({ limit: '1mb' }));
app.use(cookieParser());
app.get('/api/health', (_req, res) => res.json({ status: 'ok' }));
app.get('/api/openapi.json', (_req, res) => res.json(openApiSpec));
app.use('/api/docs', swaggerUi.serve, swaggerUi.setup(openApiSpec, { swaggerOptions: { persistAuthorization: true }, customSiteTitle: 'Find Internship API Documentation' }));
app.use('/api/auth', authRouter);
app.use('/api/admin', adminRouter);
app.use('/api/internships', internshipRouter);
app.use('/api/applications', applicationRouter);
app.use('/api/company', companyRouter);
app.use((error: unknown, _req: express.Request, res: express.Response, _next: express.NextFunction) => {
  if (error instanceof ZodError) return res.status(400).json({ error: error.issues[0]?.message ?? 'Invalid request.' });
  console.error('API error:', error);
  return res.status(500).json({ error: 'Something went wrong. Please try again.' });
});

async function start() {
  await prisma.$connect();
  await ensureAdminAccount();
  app.listen(port, () => console.log(`Find Internship API listening at http://localhost:${port}`));
}

start().catch((error) => {
  console.error('Backend startup failed. Check DATABASE_URL and ADMIN_* values in backend/.env.', error);
  process.exitCode = 1;
});

process.on('SIGINT', async () => { await prisma.$disconnect(); process.exit(0); });
process.on('SIGTERM', async () => { await prisma.$disconnect(); process.exit(0); });
