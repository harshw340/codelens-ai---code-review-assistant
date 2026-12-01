import cors from 'cors';
import express, { Router, type Express } from 'express';
import helmet from 'helmet';
import { env } from './config/env.js';
import { errorHandler } from './middleware/errorHandler.js';
import { generalRateLimiter } from './middleware/rateLimit.js';
import authRoutes from './routes/auth.routes.js';
import dashboardRoutes from './routes/dashboard.routes.js';
import projectRoutes from './routes/project.routes.js';
import reviewRoutes from './routes/review.routes.js';

export function createApiApp(options?: { mountAtRoot?: boolean }): Express {
  const app = express();

  app.set('trust proxy', 1);

  app.use(
    helmet({
      contentSecurityPolicy: false,
      crossOriginEmbedderPolicy: false,
      frameguard: false,
    })
  );

  const configuredOrigins = new Set<string>(
    env.CLIENT_ORIGIN
      ? env.CLIENT_ORIGIN.split(',')
          .map((o) => o.trim())
          .filter(Boolean)
      : []
  );

  for (const vercelHost of [
    process.env.VERCEL_URL,
    process.env.VERCEL_PROJECT_PRODUCTION_URL,
  ]) {
    const cleaned = (vercelHost || '').trim();
    if (cleaned) {
      configuredOrigins.add(
        cleaned.startsWith('http') ? cleaned : `https://${cleaned}`
      );
    }
  }

  app.use((req, res, next) => {
    const forwardedHost = (req.headers['x-forwarded-host'] as string | undefined)
      ?.split(',')[0]
      ?.trim();
    const requestHost = forwardedHost || req.headers.host || '';

    const corsMiddleware = cors({
      origin(origin, callback) {
        // Non-browser or same-origin requests without Origin header
        if (!origin) {
          callback(null, true);
          return;
        }
        if (configuredOrigins.has(origin)) {
          callback(null, true);
          return;
        }
        try {
          const parsed = new URL(origin);
          if (requestHost && parsed.host === requestHost) {
            callback(null, true);
            return;
          }
        } catch {
          // Invalid origin URL
        }
        callback(null, false);
      },
      credentials: false,
      methods: ['GET', 'POST', 'PUT', 'DELETE', 'OPTIONS'],
      allowedHeaders: ['Content-Type', 'Authorization'],
    });

    corsMiddleware(req, res, next);
  });

  app.use(express.json({ limit: '100kb' }));

  const apiRouter = Router();
  apiRouter.use(generalRateLimiter);

  apiRouter.get('/health', (_req, res) => {
    res.status(200).json({ ok: true });
  });

  apiRouter.use('/auth', authRoutes);
  apiRouter.use('/projects', projectRoutes);
  apiRouter.use('/reviews', reviewRoutes);
  apiRouter.use('/dashboard', dashboardRoutes);

  apiRouter.use((_req, res) => {
    res.status(404).json({
      success: false,
      message: 'API endpoint not found',
    });
  });

  app.use('/api', apiRouter);
  if (options?.mountAtRoot) {
    app.use('/', apiRouter);
  }

  app.use(errorHandler);

  return app;
}
