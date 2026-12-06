import express from 'express';
import type { Response } from 'express';
import request from 'supertest';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { createApp } from '../../server/app.js';

afterEach(() => vi.restoreAllMocks());

describe('security.txt', () => {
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

  it('passes security-file delivery errors to the safe error handler', async () => {
    vi.spyOn(express.response, 'sendFile').mockImplementationOnce(function (
      this: Response,
      _path,
      _options,
      callback,
    ) {
      callback?.(new Error('private filesystem detail'));
      return this;
    });

    const response = await request(createApp()).get(
      '/.well-known/security.txt',
    );

    expect(response.status).toBe(500);
    expect(response.body).toEqual({ error: 'Internal server error' });
  });
});
