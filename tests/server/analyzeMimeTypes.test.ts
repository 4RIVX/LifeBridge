import express from 'express';
import request from 'supertest';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { actionCardFixture } from '../client/actionCardFixture';

const { analyzeMock } = vi.hoisted(() => ({ analyzeMock: vi.fn() }));

vi.mock('../../server/ai/analyze.js', () => ({ analyze: analyzeMock }));

import { createAnalyzeRouter } from '../../server/routes/analyze.js';

afterEach(() => analyzeMock.mockReset());

describe('WAVE MIME aliases', () => {
  it.each(['audio/x-wav', 'audio/wave'])(
    'accepts %s and normalizes it for Gemini',
    async (mimeType) => {
      analyzeMock.mockResolvedValue({
        card: actionCardFixture,
        droppedFields: [],
        warnings: [],
        source: 'gemini',
      });
      const app = express();
      app.use('/api/analyze', createAnalyzeRouter());

      const response = await request(app)
        .post('/api/analyze')
        .field('text', 'A recording of the situation.')
        .field('lens', 'medical')
        .field('language', 'en')
        .attach('file', Buffer.from('RIFF0000WAVE'), {
          filename: 'recording.wav',
          contentType: mimeType,
        });

      expect(response.status).toBe(200);
      expect(analyzeMock).toHaveBeenCalledWith(
        'A recording of the situation.',
        'medical',
        'en',
        expect.objectContaining({
          attachment: expect.objectContaining({
            data: expect.any(Buffer),
            mimeType: 'audio/wav',
          }),
        }),
      );
    },
  );
});
