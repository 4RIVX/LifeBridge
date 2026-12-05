import { isAbsolute, relative, sep } from 'node:path';
import type { Response } from 'express';
import { getServerConfig } from '../config.js';

const fingerprintedAssetPattern = /-[a-z\d_-]{8,}\.[^./\\]+$/i;

/** Applies immutable caching only to fingerprinted files inside the assets directory.
 * @param response Response whose cache policy should be set.
 * @param filePath Absolute path of the file being served.
 * @param assetsDirectory Absolute root of fingerprinted build assets.
 * @param maxAgeSeconds Validated immutable-asset lifetime in seconds.
 */
export function setStaticAssetCacheHeaders(
  response: Pick<Response, 'setHeader'>,
  filePath: string,
  assetsDirectory: string,
  maxAgeSeconds = getServerConfig().staticAssetMaxAgeSeconds,
) {
  const relativeAssetPath = relative(assetsDirectory, filePath);
  const isInsideAssetsDirectory =
    relativeAssetPath !== '' &&
    relativeAssetPath !== '..' &&
    !relativeAssetPath.startsWith(`..${sep}`) &&
    !isAbsolute(relativeAssetPath);
  const isFingerprintedAsset =
    isInsideAssetsDirectory &&
    fingerprintedAssetPattern.test(relativeAssetPath);

  response.setHeader(
    'Cache-Control',
    isFingerprintedAsset
      ? `public, max-age=${maxAgeSeconds}, immutable`
      : 'no-cache',
  );
}
