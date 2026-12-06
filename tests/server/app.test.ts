import express from 'express';
import request from 'supertest';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { z } from 'zod';
import { createApp } from '../../server/app.js';
import { errorHandler } from '../../server/lib/error-handler.js';

afterEach(() => vi.unstubAllEnvs());

describe('server app', () => {
  it('returns a healthy API status', async () => {
    const response = await request(createApp()).get('/api/health');

    expect(response.status).toBe(200);
    expect(response.body).toEqual({ status: 'ok' });
  });

  it('serves the vulnerability-reporting contact at its well-known path', async () => {
    const response = await request(createApp()).get(
      '/.well-known/security.txt',
    );

    expect(response.status).toBe(200);
    expect(response.headers['content-type']).toMatch(/text\/plain/);
    expect(response.text).toContain(
      'Contact: https://github.com/4RIVX/LifeBridge/security/advisories/new',
    );
    expect(response.text).toContain('Expires: 2027-12-06T23:59:59.000Z');
    expect(response.text).toContain('Preferred-Languages: en');
  });

  it('applies the configured general API request limit', async () => {
    vi.stubEnv('RATE_LIMIT_PER_MIN', '1');
    const app = createApp();
    const first = await request(app).get('/api/health');
    const second = await request(app).get('/api/health');

    expect(first.status).toBe(200);
    expect(second.status).toBe(429);
    expect(second.body.error).toContain('Too many requests');
  });

  it('sets production content security and frame protection headers', async () => {
    const response = await request(createApp({ production: true })).get(
      '/api/health',
    );
    const policy = response.headers['content-security-policy'] as string;

    expect(policy).toContain("default-src 'self'");
    expect(policy).toContain("frame-ancestors 'none'");
    expect(policy).toContain("script-src 'self'");
    expect(policy).not.toMatch(/script-src[^;]*'unsafe-inline'/);
    expect(response.headers['x-frame-options']).toBe('DENY');
    expect(response.headers['x-content-type-options']).toBe('nosniff');
    expect(response.headers['permissions-policy']).toBe(
      'microphone=(self), camera=(), geolocation=()',
    );
  });

  it('sets no-store on successful and unsuccessful API responses', async () => {
    const app = createApp();
    const responses = await Promise.all([
      request(app).get('/api/health'),
      request(app).get('/api/unknown'),
      request(app)
        .post('/api/action-cards')
        .set('Content-Type', 'application/json')
        .send('{'),
    ]);

    expect(responses.map(({ status }) => status)).toEqual([200, 404, 400]);
    expect(
      responses.every(({ headers }) => headers['cache-control'] === 'no-store'),
    ).toBe(true);
  });

  it('uses the strict content security policy by default outside development', async () => {
    const response = await request(createApp()).get('/api/health');

    expect(response.headers['content-security-policy']).toContain(
      "default-src 'self'",
    );
    expect(response.headers['content-security-policy']).not.toContain(
      "'unsafe-eval'",
    );
  });

  it('allows the Vite development scripts and websocket connections', async () => {
    const response = await request(createApp({ production: false })).get(
      '/api/health',
    );

    expect(response.headers['content-security-policy']).toContain(
      "script-src 'self' 'unsafe-eval'",
    );
    expect(response.headers['content-security-policy']).toContain(
      "connect-src 'self' ws: wss:",
    );
  });

  it('returns a validation response for malformed JSON', async () => {
    const response = await request(createApp())
      .post('/api/action-cards')
      .set('Content-Type', 'application/json')
      .send('{');

    expect(response.status).toBe(400);
    expect(response.body).toEqual({ error: 'Invalid JSON body' });
  });

  it('applies the configured JSON request-body limit', async () => {
    vi.stubEnv('JSON_BODY_LIMIT_BYTES', '32');
    const response = await request(createApp())
      .post('/api/action-cards')
      .set('Content-Type', 'application/json')
      .send({ content: 'x'.repeat(64) });

    expect(response.status).toBe(413);
    expect(response.body).toEqual({ error: 'Request body too large' });
  });

  it('never exposes internal error details or stack traces', async () => {
    const app = express();
    app.get('/failure', (_request, _response, next) => {
      next(new Error('private internal detail'));
    });
    app.use(errorHandler);

    const response = await request(app).get('/failure');

    expect(response.status).toBe(500);
    expect(response.body).toEqual({ error: 'Internal server error' });
    expect(JSON.stringify(response.body)).not.toContain(
      'private internal detail',
    );
  });

  it('serializes Zod validation issues without exposing request data', async () => {
    const app = express();
    app.get('/failure', (_request, _response, next) => {
      const result = z.string().safeParse({ secret: 'private request value' });
      if (!result.success) {
        next(result.error);
      }
    });
    app.use(errorHandler);

    const response = await request(app).get('/failure');

    expect(response.status).toBe(400);
    expect(response.body.error).toBe('Request validation failed');
    expect(JSON.stringify(response.body)).not.toContain(
      'private request value',
    );
  });
});
