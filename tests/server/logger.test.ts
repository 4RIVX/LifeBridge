import express from 'express';
import request from 'supertest';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { requestLogger } from '../../server/lib/logger.js';

afterEach(() => vi.restoreAllMocks());

describe('request logger', () => {
  it.each(['gemini', 'fallback'] as const)(
    'logs only safe metadata for %s requests',
    async (mode) => {
      const log = vi.spyOn(console, 'log').mockImplementation(() => {});
      const app = express();
      app.use(requestLogger);
      app.use(express.json());
      app.post('/analysis', (_request, response) => {
        response.locals.analysisMode = mode;
        response.json({
          sourceText: 'gemini-output-secret',
          attachment: 'attachment-secret',
          apiKey: 'response-key-secret',
        });
      });

      const response = await request(app)
        .post('/analysis?token=query-secret')
        .send({
          text: 'request-text-secret',
          attachments: 'request-attachment-secret',
          sourceText: 'request-source-secret',
          apiKey: 'request-key-secret',
        });

      const requestId = response.headers['x-request-id'];
      expect(requestId).toMatch(/^[a-f0-9-]{36}$/i);
      const logOutput = log.mock.calls
        .map(([entry]) => String(entry))
        .join('\n');
      const entries = logOutput
        .split('\n')
        .map((entry) => JSON.parse(entry) as Record<string, unknown>);

      expect(entries).toHaveLength(1);
      expect(entries[0]).toMatchObject({
        level: 'info',
        requestId,
        method: 'POST',
        path: '/analysis',
        status: 200,
        mode,
      });
      expect(entries[0]?.durationMs).toEqual(expect.any(Number));

      const sensitiveValues = [
        'request-text-secret',
        'request-attachment-secret',
        'request-source-secret',
        'request-key-secret',
        'attachment-secret',
        'gemini-output-secret',
        'response-key-secret',
        'query-secret',
      ];
      for (const value of sensitiveValues) {
        expect(logOutput).not.toContain(value);
      }
    },
  );

  it('uses warning and error levels and unique IDs for failed requests', async () => {
    const log = vi.spyOn(console, 'log').mockImplementation(() => {});
    const app = express();
    app.use(requestLogger);
    app.get('/bad-request', (_request, response) => {
      response.sendStatus(400);
    });
    app.get('/server-error', (_request, response) => {
      response.sendStatus(500);
    });

    const badRequest = await request(app).get('/bad-request');
    const serverError = await request(app).get('/server-error');
    const requestIds = [
      badRequest.headers['x-request-id'],
      serverError.headers['x-request-id'],
    ];
    const entries = log.mock.calls.map(
      ([entry]) => JSON.parse(String(entry)) as Record<string, unknown>,
    );

    expect(new Set(requestIds).size).toBe(2);
    expect(
      entries.map(({ status, level, mode }) => [status, level, mode]),
    ).toEqual([
      [400, 'warn', null],
      [500, 'error', null],
    ]);
    expect(entries.map(({ requestId }) => requestId)).toEqual(requestIds);
  });

  it('captures the original path before a mounted router changes it', async () => {
    const log = vi.spyOn(console, 'log').mockImplementation(() => {});
    const app = express();
    const api = express.Router();
    api.get('/health', (_request, response) => response.sendStatus(200));
    app.use(requestLogger);
    app.use('/api', api);

    await request(app).get('/api/health');

    const entry = JSON.parse(String(log.mock.calls[0]?.[0])) as {
      path: string;
    };
    expect(entry.path).toBe('/api/health');
  });
});
