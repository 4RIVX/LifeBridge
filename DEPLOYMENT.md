# Deployment

## Deploy to Render

1. Push the `main` branch to a Git provider connected to Render.
2. In the Render dashboard, create a Blueprint from the repository and select
   `main`. Render reads `render.yaml` and configures one Node web service.
3. During Blueprint setup, provide `GEMINI_API_KEY` as a secret to enable Gemini.
   Do not commit the key or add it to client-side settings. If Gemini is not
   configured, the server uses its deterministic fallback.
4. Apply the Blueprint and deploy. Render runs `npm ci && npm run build`, then
   starts the service with `npm start`. Render assigns `PORT` automatically.
5. After deployment, open `https://lifebridge-zi8j.onrender.com/api/health` and
   confirm it returns `{"status":"ok"}`. Open the service root URL to check the
   client. Render also uses `/api/health` for its health check.
6. For later releases, push changes to the connected branch and let Render
   deploy the updated commit.

The repository's `render.yaml` sets `NODE_VERSION=20`, `NODE_ENV=production`,
`DEMO_MODE=false`, and `GEMINI_MODEL=gemini-3.5-flash`. Its
`GEMINI_API_KEY` entry uses `sync: false` so the value is supplied privately in
Render rather than stored in the repository.

## Environment variables

| Variable                       | Required        | Description                                                                                                 |
| ------------------------------ | --------------- | ----------------------------------------------------------------------------------------------------------- |
| `NODE_VERSION`                 | Render          | Set to `20`; the project requires Node.js `>=20.19.0`.                                                      |
| `NODE_ENV`                     | Render          | Set to `production` for production security headers and behavior.                                           |
| `DEMO_MODE`                    | Render          | Set to `false` to allow Gemini when configured; without a key, analysis still falls back deterministically. |
| `GEMINI_MODEL`                 | No              | Gemini model name; defaults to `gemini-3.5-flash`.                                                          |
| `GEMINI_API_KEY`               | For Gemini      | Server-side secret from Google AI Studio; leave unset to use fallback analysis.                             |
| `PORT`                         | Render-assigned | Render provides this automatically. Locally it defaults to `3000`.                                          |
| `ALLOWED_ORIGINS`              | No              | Comma-separated HTTP(S) origins only; wildcards, credentials, paths, queries, and fragments are rejected.   |
| `TRUST_PROXY_HOPS`             | No              | Number of trusted proxy hops; defaults to `1` for the Render service.                                       |
| `RATE_LIMIT_PER_MIN`           | No              | General API request limit per window; defaults to `60`.                                                     |
| `ANALYZE_RATE_LIMIT_PER_MIN`   | No              | `/api/analyze` request limit per window; defaults to `10`.                                                  |
| `ANALYZE_DAILY_GLOBAL_LIMIT`   | No              | Shared per-process daily Gemini analysis cap; defaults to `500`, resets at midnight UTC.                    |
| `RATE_LIMIT_WINDOW_MS`         | No              | Shared API rate-limit window in milliseconds; defaults to `60000`.                                          |
| `JSON_BODY_LIMIT_BYTES`        | No              | JSON request body limit; defaults to `1048576` bytes.                                                       |
| `MAX_ANALYZE_TEXT_CHARS`       | No              | Maximum typed analysis text; defaults to `8000` characters.                                                 |
| `MAX_UPLOAD_BYTES`             | No              | Maximum attachment size; defaults to `5242880` bytes.                                                       |
| `MULTIPART_FIELD_SIZE_BYTES`   | No              | Maximum size of each multipart text field; defaults to `1048576` bytes.                                     |
| `MULTIPART_MAX_FIELDS`         | No              | Multipart field-count ceiling; defaults to `3` and must include all required fields.                        |
| `MULTIPART_MAX_PARTS`          | No              | Multipart part-count ceiling; defaults to `4` and must allow all fields plus one file.                      |
| `GEMINI_TIMEOUT_MS`            | No              | Gemini request timeout; defaults to `20000` milliseconds.                                                   |
| `GEMINI_MAX_ATTEMPTS`          | No              | Gemini attempts including the first request; defaults to `2` (one retry).                                   |
| `LOW_CONFIDENCE_THRESHOLD`     | No              | Field scores below this value produce a warning; defaults to `0.5`.                                         |
| `FALLBACK_MAX_FIELDS`          | No              | Maximum details extracted by offline fallback; defaults to `3`.                                             |
| `FALLBACK_SUMMARY_MAX_CHARS`   | No              | Maximum fallback summary length; defaults to `240` characters.                                              |
| `FALLBACK_PATTERN_CONFIDENCE`  | No              | Confidence assigned to pattern-matched details; defaults to `0.8`.                                          |
| `FALLBACK_GENERIC_CONFIDENCE`  | No              | Confidence assigned to a generic extracted detail; defaults to `0.6`.                                       |
| `STATIC_ASSET_MAX_AGE_SECONDS` | No              | Immutable fingerprinted-asset cache lifetime; defaults to one year.                                         |

Numeric settings are validated when the server starts; invalid values or
invalid `ALLOWED_ORIGINS` entries or inconsistent multipart field/part ceilings
prevent startup. Same-origin hosting does not require `ALLOWED_ORIGINS`.
`.env.example` lists the defaults for local development.

The daily Gemini counter is in-memory and shared by requests handled by one
server process. It resets at midnight UTC, but a process restart also resets it;
separate server instances maintain independent counters.

## Free-tier considerations

- Free web services may spin down after inactivity. The first request afterward
  can take longer while the service starts (a cold start).
- Free services do not include a persistent disk. Files written to the local
  filesystem are not durable across restarts or redeploys.
- LifeBridge does not persist submissions in an application database or browser
  storage. Do not rely on the hosting filesystem for user data or secrets.
- Free-tier availability and limits can change; consult Render's current plan
  details before relying on a particular uptime or resource allowance.
