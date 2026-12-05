import { join, resolve } from 'node:path';
import { describe, expect, it, vi } from 'vitest';
import { setStaticAssetCacheHeaders } from '../../server/lib/static-cache.js';

const assetsDirectory = resolve('dist', 'assets');

describe('static asset cache headers', () => {
  it('caches fingerprinted build assets as immutable for one year', () => {
    const response = { setHeader: vi.fn() };

    setStaticAssetCacheHeaders(
      response,
      join(assetsDirectory, 'index-a1B2c3D4.js'),
      assetsDirectory,
    );

    expect(response.setHeader).toHaveBeenCalledWith(
      'Cache-Control',
      'public, max-age=31536000, immutable',
    );
  });

  it.each([
    resolve('dist', 'index.html'),
    resolve('dist', 'robots.txt'),
    join(assetsDirectory, 'index.js'),
    resolve('dist', 'other-assets', 'logo-a1B2c3D4.svg'),
  ])(
    'does not make unversioned or out-of-assets files immutable: %s',
    (file) => {
      const response = { setHeader: vi.fn() };

      setStaticAssetCacheHeaders(response, file, assetsDirectory);

      expect(response.setHeader).toHaveBeenCalledWith(
        'Cache-Control',
        'no-cache',
      );
    },
  );
});
