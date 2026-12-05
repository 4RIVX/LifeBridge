# LifeBridge

## Live Demo

Live URL: `https://<your-service>.onrender.com` (replace this placeholder after deployment).

**Demo mode works with no key.** Set `DEMO_MODE=true` to use deterministic fallback analysis without a Gemini API key. The server also falls back automatically when the key is missing or blank.

## Chosen Vertical

LifeBridge focuses on life administration: turning scattered notes, forms,
appointments, and notices into a manageable set of next steps.

## Approach

LifeBridge provides a text-analysis path that organizes user-provided
information into a structured action card. Source details, uncertainty, and
priority remain visible so people can review suggestions before acting. The
client also supports voice recording and file selection, but those attachments
are not yet transcribed or analyzed.

## How It Works

Typed text is submitted to `POST /api/analyze`. The server validates the request,
uses Gemini when configured (or a deterministic fallback), validates the
structured response with Zod, and verifies source quotes and urgency floors
before returning an action card. Optional uploads are size- and signature-
validated in memory, but their contents are not yet sent for inference or
transcribed. The client presents editable results and supports copy, print, and
text download.

## Assumptions

- People choose what information to provide and review generated actions before
  relying on them.
- Generated suggestions are organizational aids, not professional or emergency
  advice.
- The Gemini API key stays on the server and is supplied through environment
  configuration; no Firebase service is used.
- LifeBridge does not persist submissions in an application database or browser
  storage. When Gemini is enabled, submitted text is sent to Google's Gemini API;
  see [SECURITY.md](SECURITY.md) for the processing and retention caveat.

## Challenge Expectations Mapping

| Expectation                                   | Planned implementation                                                     | Current status                                                              |
| --------------------------------------------- | -------------------------------------------------------------------------- | --------------------------------------------------------------------------- |
| Messy text, voice, photo, and PDF input       | Text analysis plus capture and server-side extraction                      | Text analysis implemented; attachments captured and validated, not analyzed |
| Structured, verified, prioritized action card | Gemini/fallback generation with Zod validation and visible uncertainties   | Implemented                                                                 |
| Accessible experience                         | Skip link, page landmarks, lazy routes, title and focus updates            | Implemented                                                                 |
| Safe service foundation                       | Express security headers, rate limiting, bounded uploads, sanitized errors | Implemented                                                                 |

## Architecture

- `src/`: Vite, React, TypeScript, Tailwind, and the accessible client shell.
- `server/`: Express app, API routes, domain and AI integration areas, and shared
  error handling.
- `tests/`: server endpoint/security tests and client accessibility/navigation
  tests.
- Production assets are built into `dist/`; the bundled Express entry point is
  `dist-server/server.js`.

## Production Assets

Measured from the production build on 2026-12-05, the client `dist/` directory
contains 349,801 bytes (341.6 KiB) of uncompressed files. The bundled server
entry point is 31,371 bytes (30.64 KiB). Vite emits separate lazy chunks for the
Home, About, and Privacy routes. The client build contains four DM Sans Latin
subset WOFF2 files (weights 400, 500, 600, and 700); the project currently ships
no raster images. Fingerprinted files under `dist/assets/` receive
`Cache-Control: public, max-age=31536000, immutable`; the HTML shell and
unfingerprinted public files are revalidated with `Cache-Control: no-cache`.

All direct dependencies are referenced by application code, tests, project
configuration, or npm scripts; the dependency review found no unused direct
packages to remove.

Production dependency audit: `npm audit --omit=dev` reported zero
vulnerabilities on 2026-12-05.

## Coverage

Coverage includes production TypeScript and TSX files under `src/` and
`server/`; generated bundles and build configuration are excluded. The latest
`npx vitest run --coverage --passWithNoTests` measurement is:

| Metric     | Measured | Threshold |
| ---------- | -------: | --------: |
| Statements |   87.11% |    85.11% |
| Branches   |   77.17% |    75.17% |
| Functions  |   77.04% |    75.04% |
| Lines      |   87.11% |    85.11% |

Each global threshold is two percentage points below its measured coverage.

## Run/Test/Deploy

Requires Node.js `>=20.19.0`.

1. Install dependencies with `npm ci`.
2. Copy `.env.example` to `.env` and set `GEMINI_API_KEY` to enable Gemini;
   `DEMO_MODE=true` uses the deterministic fallback.
3. Run the development servers with `npm run dev`.
4. Validate with `npm run typecheck`, `npm run lint`, and
   `npm run test:coverage`.
5. Build with `npm run build`, then serve the production bundle with `npm start`.
6. Configure `PORT`, `ALLOWED_ORIGINS`, and `RATE_LIMIT_PER_MIN` for deployment.
   CI also runs `npm audit --omit=dev`.
