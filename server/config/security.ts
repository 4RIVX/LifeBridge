import type { ServerConfig } from './types.js';
import { readAllowedOrigins } from './origins.js';
import { MAX_PROXY_HOPS, readInteger } from './shared.js';

/** Reads network-facing server security settings. */
export function readSecurityConfig(): Pick<
  ServerConfig,
  'port' | 'trustProxyHops' | 'allowedOrigins'
> {
  return {
    port: readInteger('PORT', 3000, 1, 65_535),
    trustProxyHops: readInteger('TRUST_PROXY_HOPS', 1, 0, MAX_PROXY_HOPS),
    allowedOrigins: readAllowedOrigins(),
  };
}
