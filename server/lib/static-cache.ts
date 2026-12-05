import { isAbsolute, relative, sep } from 'node:path';
import type { Response } from 'express';

const fingerprintedAssetPattern = /-[a-z\d_-]{8,}\.[^./\\]+$/i;

/** Applies immutable caching only to fingerprinted files inside the assets directory.
 * @param response Response whose cache policy should be set.
 * @param filePath Absolute path of the file being served.
 * @param assetsDirectory Absolute root of fingerprinted build assets.
 */
export function setStaticAssetCacheHeaders(
  response: Pick<Response, 'setHeader'>,
  filePath: string,
  assetsDirectory: string,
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
    isFingerprintedAsset ? 'public, max-age=31536000, immutable' : 'no-cache',
  );
}
