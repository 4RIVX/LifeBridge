const allowedOriginsEnvironmentVariable = 'ALLOWED_ORIGINS';

/** Reads and validates the comma-separated HTTP(S) origins trusted by CORS. */
export function readAllowedOrigins(): string[] {
  const configuredOrigins =
    process.env[allowedOriginsEnvironmentVariable] ?? '';
  return [
    ...new Set(
      configuredOrigins
        .split(',')
        .map((origin) => origin.trim())
        .filter(Boolean)
        .map(validateOrigin),
    ),
  ];
}

function validateOrigin(value: string): string {
  let url: URL;
  try {
    url = new URL(value);
  } catch {
    return invalidOrigin();
  }

  const isHttpProtocol = url.protocol === 'http:' || url.protocol === 'https:';
  const hasForbiddenComponent = [
    value.includes('*'),
    url.origin === 'null',
    url.username !== '',
    url.password !== '',
    url.pathname !== '/',
    url.search !== '',
    url.hash !== '',
    /[?#]/.test(value),
  ].some(Boolean);
  if (!isHttpProtocol || hasForbiddenComponent) {
    return invalidOrigin();
  }

  return url.origin;
}

function invalidOrigin(): never {
  throw new Error(
    `${allowedOriginsEnvironmentVariable} must contain only valid HTTP(S) origins without wildcards, paths, credentials, queries, or fragments`,
  );
}
