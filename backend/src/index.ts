import 'dotenv/config';
import express from 'express';
import cors from 'cors';
import cookieParser from 'cookie-parser';
import compression from 'compression';
import swaggerUi from 'swagger-ui-express';
import { createRequire } from 'node:module';
import { ZodError } from 'zod';
import { openApiSpec } from './openapi.js';
import { ensureAdminAccount, prisma } from './db.js';
import { authRouter } from './routes/auth.js';
import { adminRouter } from './routes/admin.js';
import { applicationRouter } from './routes/applications.js';
import { companyRouter, internshipRouter } from './routes/internships.js';

const app = express();
const port = Number(process.env.PORT || 4000);

const allowedFrontendOrigins = new Set([
  'https://intern01.vercel.app',
  ...(process.env.FRONTEND_ORIGIN || 'http://localhost:5173').split(',').map((origin) => origin.trim()).filter(Boolean),
]);

app.disable('x-powered-by');
app.use(compression());
app.use(cors({ origin: (origin, callback) => callback(null, !origin || allowedFrontendOrigins.has(origin)), credentials: true }));
app.use(express.json({ limit: '1mb' }));
app.use(cookieParser());
app.use((_req, res, next) => {
  const sendJson = res.json.bind(res);
  res.json = ((body: unknown) => {
    if (body && typeof body === 'object' && !Array.isArray(body)) {
      const payload = body as Record<string, unknown>;
      const defaultMessage = res.statusCode >= 400
        ? (typeof payload.error === 'string' ? payload.error : 'The request could not be completed.')
        : 'Request completed successfully.';
      return sendJson({ ...payload, message: typeof payload.message === 'string' ? payload.message : defaultMessage });
    }
    return sendJson(body);
  }) as typeof res.json;
  next();
});
if (process.env.VERCEL) {
  let initialization: Promise<void> | undefined;
  app.use((_req, _res, next) => {
    initialization ??= prisma.$connect().then(() => ensureAdminAccount()).catch((error) => {
      initialization = undefined;
      throw error;
    });
    initialization.then(() => next(), next);
  });
}
app.get('/', (_req, res) => res.type('text/plain').send('===== SUCCESS BACKEND WORK !!!👌👌======='));
app.get('/api/health', (_req, res) => res.json({ status: 'ok' }));
app.get('/api/openapi.json', (_req, res) => res.json(openApiSpec));
const require = createRequire(import.meta.url);
const swaggerAssetFiles = {
  '/api/docs/swagger-ui.css': require.resolve('swagger-ui-dist/swagger-ui.css'),
  '/api/docs/swagger-ui-bundle.js': require.resolve('swagger-ui-dist/swagger-ui-bundle.js'),
  '/api/docs/swagger-ui-standalone-preset.js': require.resolve('swagger-ui-dist/swagger-ui-standalone-preset.js'),
  '/api/docs/favicon-16x16.png': require.resolve('swagger-ui-dist/favicon-16x16.png'),
  '/api/docs/favicon-32x32.png': require.resolve('swagger-ui-dist/favicon-32x32.png'),
};
for (const [route, file] of Object.entries(swaggerAssetFiles)) {
  app.get(route, (_req, res, next) => res.sendFile(file, (error) => { if (error) next(error); }));
}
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

export default app;

if (!process.env.VERCEL) {
  start().catch((error) => {
    console.error('Backend startup failed. Check DATABASE_URL and ADMIN_* values in backend/.env.', error);
    process.exitCode = 1;
  });

  process.on('SIGINT', async () => { await prisma.$disconnect(); process.exit(0); });
  process.on('SIGTERM', async () => { await prisma.$disconnect(); process.exit(0); });
}
