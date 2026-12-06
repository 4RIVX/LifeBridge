import compression from 'compression';
import express from 'express';
import helmet from 'helmet';
import rateLimit from 'express-rate-limit';
import { existsSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { getServerConfig } from './config.js';
import { errorHandler } from './lib/error-handler.js';
import { requestLogger } from './lib/logger.js';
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
  imgSrc: ["'self'", 'data:', 'blob:'],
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

function configureCors(app: express.Express, configuredOrigins: string[]) {
  const allowedOrigins = new Set(configuredOrigins);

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
    response.setHeader('Access-Control-Allow-Headers', 'Content-Type');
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
  const config = getServerConfig();
  app.use(requestLogger);
  applySecurityMiddleware(app, config, production);
  applyApiRoutes(app, config);
  applyStaticAssets(app, config);
  app.use(errorHandler);
  return app;
}

function applySecurityMiddleware(
  app: express.Express,
  config: ReturnType<typeof getServerConfig>,
  production: boolean,
) {
  app.set('trust proxy', config.trustProxyHops);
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
  configureCors(app, config.allowedOrigins);
  app.use(
    '/api',
    rateLimit({
      windowMs: config.rateLimitWindowMs,
      limit: config.rateLimitPerMinute,
      standardHeaders: true,
      legacyHeaders: false,
      message: { error: 'Too many requests. Please try again later.' },
    }),
  );
}

function applyApiRoutes(
  app: express.Express,
  config: ReturnType<typeof getServerConfig>,
) {
  app.use(express.json({ limit: config.jsonBodyLimitBytes }));
  app.use('/api/health', healthRouter);
  app.use('/api/analyze', createAnalyzeRouter());
  app.use('/api', (_request, response) => {
    response.status(404).json({ error: 'Not found' });
  });
}

function applyStaticAssets(
  app: express.Express,
  config: ReturnType<typeof getServerConfig>,
) {
  const distDirectory = resolve(
    dirname(fileURLToPath(import.meta.url)),
    '../dist',
  );
  const assetsDirectory = resolve(distDirectory, 'assets');
  const indexFile = resolve(distDirectory, 'index.html');
  applySecurityTxtRoute(app);
  app.use(
    express.static(distDirectory, {
      index: false,
      setHeaders: (response, filePath) =>
        setStaticAssetCacheHeaders(
          response,
          filePath,
          assetsDirectory,
          config.staticAssetMaxAgeSeconds,
        ),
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
}

function applySecurityTxtRoute(app: express.Express) {
  const securityTxtFile = resolve(
    dirname(fileURLToPath(import.meta.url)),
    '../public/.well-known/security.txt',
  );
  const securityTxtLimiter = rateLimit({
    windowMs: 60 * 1000,
    max: 60,
    standardHeaders: true,
    legacyHeaders: false,
  });
  app.get(
    '/.well-known/security.txt',
    securityTxtLimiter,
    (_request, response, next) => {
      response.sendFile(securityTxtFile, { dotfiles: 'allow' }, (error) => {
        if (error) {
          next(error);
        }
      });
    },
  );
}
