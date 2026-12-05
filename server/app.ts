import compression from 'compression';
import express from 'express';
import helmet from 'helmet';
import rateLimit from 'express-rate-limit';
import { existsSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { errorHandler } from './lib/error-handler.js';
import { setStaticAssetCacheHeaders } from './lib/static-cache.js';
import { createAnalyzeRouter } from './routes/analyze.js';
import { healthRouter } from './routes/health.js';

const productionDirectives = {
  defaultSrc: ["'self'"],
  baseUri: ["'self'"],
  connectSrc: ["'self'"],
  fontSrc: ["'self'"],
  formAction: ["'self'"],
  frameAncestors: ["'none'"],
  imgSrc: ["'self'", 'data:'],
  objectSrc: ["'none'"],
  scriptSrc: ["'self'"],
  styleSrc: ["'self'"],
  upgradeInsecureRequests: [],
};

const developmentDirectives = {
  defaultSrc: ["'self'"],
  connectSrc: ["'self'", 'ws:', 'wss:'],
  imgSrc: ["'self'", 'data:'],
  scriptSrc: ["'self'", "'unsafe-eval'"],
  styleSrc: ["'self'", "'unsafe-inline'"],
};

function parseRateLimitPerMinute() {
  const configuredLimit = Number(process.env.RATE_LIMIT_PER_MIN ?? 60);
  if (!Number.isSafeInteger(configuredLimit) || configuredLimit < 1) {
    throw new Error('RATE_LIMIT_PER_MIN must be a positive integer');
  }
  return configuredLimit;
}

function configureCors(app: express.Express) {
  const allowedOrigins = new Set(
    (process.env.ALLOWED_ORIGINS ?? '')
      .split(',')
      .map((origin) => origin.trim())
      .filter(Boolean),
  );

  app.use((request, response, next) => {
    const origin = request.get('origin');
    if (origin) {
      response.vary('Origin');
    }
    if (!origin || !allowedOrigins.has(origin)) {
      next();
      return;
    }

    response.setHeader('Access-Control-Allow-Origin', origin);
    response.setHeader('Access-Control-Allow-Methods', 'GET, POST, OPTIONS');
    response.setHeader(
      'Access-Control-Allow-Headers',
      'Content-Type, Authorization',
    );
    if (request.method === 'OPTIONS') {
      response.sendStatus(204);
      return;
    }
    next();
  });
}

/** Creates the Express app with API, security, static asset, and SPA middleware.
 * @param options Override environment-selected production behavior for tests.
 */
export function createApp({
  production = process.env.NODE_ENV !== 'development',
}: { production?: boolean } = {}) {
  const app = express();
  const rateLimitPerMinute = parseRateLimitPerMinute();
  const distDirectory = resolve(
    dirname(fileURLToPath(import.meta.url)),
    '../dist',
  );
  const assetsDirectory = resolve(distDirectory, 'assets');
  const indexFile = resolve(distDirectory, 'index.html');

  app.set('trust proxy', 1);
  app.use(
    helmet({
      contentSecurityPolicy: {
        directives: production ? productionDirectives : developmentDirectives,
      },
    }),
  );
  app.use(helmet.frameguard({ action: 'deny' }));
  app.use((_request, response, next) => {
    response.setHeader(
      'Permissions-Policy',
      'microphone=(self), camera=(), geolocation=()',
    );
    next();
  });
  app.use(compression());
  app.use('/api', (_request, response, next) => {
    response.setHeader('Cache-Control', 'no-store');
    next();
  });
  configureCors(app);
  app.use(
    '/api',
    rateLimit({
      windowMs: 60_000,
      limit: rateLimitPerMinute,
      standardHeaders: true,
      legacyHeaders: false,
      message: { error: 'Too many requests. Please try again later.' },
    }),
  );
  app.use(express.json({ limit: '1mb' }));
  app.use('/api/health', healthRouter);
  app.use('/api/analyze', createAnalyzeRouter());
  app.use('/api', (_request, response) => {
    response.status(404).json({ error: 'Not found' });
  });
  app.use(
    express.static(distDirectory, {
      index: false,
      setHeaders: (response, filePath) =>
        setStaticAssetCacheHeaders(response, filePath, assetsDirectory),
    }),
  );
  app.get(/.*/, (request, response, next) => {
    if (!request.accepts('html') || /\.[^/]+$/.test(request.path)) {
      next();
      return;
    }
    if (!existsSync(indexFile)) {
      next();
      return;
    }
    response.setHeader('Cache-Control', 'no-cache');
    response.sendFile(indexFile, (error) => {
      if (error) {
        next(error);
      }
    });
  });
  app.use((_request, response) => {
    response.status(404).json({ error: 'Not found' });
  });
  app.use(errorHandler);

  return app;
}
