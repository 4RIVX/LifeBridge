# LifeBridge

[![CI](https://github.com/4RIVX/LifeBridge/actions/workflows/ci.yml/badge.svg?branch=main)](https://github.com/4RIVX/LifeBridge/actions/workflows/ci.yml)

## Live Demo

Live URL: https://lifebridge-zi8j.onrender.com

**Demo mode works with no key.** Set `DEMO_MODE=true` to use deterministic fallback analysis without a Gemini API key. The server also falls back automatically when the key is missing or blank.

When Gemini is enabled, the server defaults to `gemini-3.5-flash`; set
`GEMINI_MODEL` to use a different model.

## Chosen Vertical

LifeBridge is a **universal bridge between human intent and complex systems**.
People often have the information they need scattered across notes, voice
recordings, photos, and documents, but still need help turning it into a clear
next step. The initial lenses—medical, emergency, and crisis—exercise this idea
in situations where clarity, caution, and traceable evidence matter.

## Approach

LifeBridge accepts typed text and optional photo, audio, or PDF attachments,
then returns a structured, prioritized action card in the selected lens and
language. Gemini provides multimodal analysis when configured. A deterministic
fallback keeps text analysis available without an API key; it does not analyze
attachment contents offline. Extracted or transcribed attachment text and
uncertainty remain visible for the user to review.

## How It Works

```text
Text + lens + language + optional file
                  |
                  v
POST /api/analyze -> request validation, configured upload limit, MIME and signature checks
                  |
          +-------+--------+
          |                |
          v                v
 Gemini configured?     No key / demo mode
 text + inline file     deterministic text fallback
          |                |
          +-------+--------+
                  v
          Zod ActionCard schema
                  |
                  v
       Verification layer (see below)
                  |
                  v
 Editable action card + reviewable source text
```

The analyze endpoint defaults to 10 requests per rate-limit window, in addition
to the general API limit. Set `ANALYZE_RATE_LIMIT_PER_MIN` or
`RATE_LIMIT_PER_MIN` to override each limit; see [DEPLOYMENT.md](DEPLOYMENT.md)
for the validated runtime settings.

`ANALYZE_DAILY_GLOBAL_LIMIT` defaults to `500` Gemini analyses per UTC day.
When reached, the server skips Gemini and shows a notice on its deterministic
fallback card. The in-memory counter is shared by requests handled by one server
process; process restarts reset it, and separate instances have separate caps.

For crisis requests without an attachment, configured Gemini uses a stateless
Interactions API request that combines Google Search grounding with the
structured response schema (`store: false`). Cited excerpts and source URLs are
shown on the result card. If grounding fails or returns no usable citations,
the pipeline retries through ordinary Gemini generation, then uses the existing
deterministic fallback if needed. Other lenses and requests with attachments do
not use Search grounding.

### Verification layer

The model's output is treated as untrusted. Zod checks the card's structure;
the verifier drops fields whose source quote cannot be found in the user's text,
the attachment's returned `sourceText`, or cited crisis evidence, and warns
about fields with confidence below 0.5. Rule-based red-flag checks run on every
available evidence source and enforce an urgency floor the model cannot lower.
Grounded evidence can raise that floor but cannot lower it. Model-provided phone
numbers are not trusted; emergency contact numbers come from the server's
static regional table. These checks improve traceability and consistency, but
do not establish that a statement is true or that an action is medically
appropriate.

The client displays extracted or transcribed `sourceText` so it can be checked
against the original attachment. Without Gemini, fallback analysis uses typed
text only; an attachment-only request explains this limitation and asks the
user to type the key details.

## Assumptions

- **Not medical advice; no diagnosis.** LifeBridge provides organizational
  suggestions, not professional assessment or emergency services. Do not delay
  seeking qualified or emergency help to use the app.
- Generated cards can be incomplete or wrong. Review the source text and every
  suggested action; “verified” means checked against the safeguards above, not
  independently confirmed as fact.
- LifeBridge does not persist submissions in an application database or
  browser storage. When Gemini is enabled, submitted text and validated
  attachments are sent to Google's Gemini API, where Google's terms and
  retention practices apply. See [SECURITY.md](SECURITY.md).
- The Gemini API key is configured server-side and is never placed in the
  client bundle. No Firebase service is used.
- Emergency numbers are static regional references and may not apply to every
  location; confirm the correct local number. The client limits uploads to 5 MB
  and accepts only supported file types; the server also applies a configurable
  upload limit.

## Challenge Expectations Mapping

| Challenge expectation                         | LifeBridge feature                                                                                    |
| --------------------------------------------- | ----------------------------------------------------------------------------------------------------- |
| Turn messy real-world input into next steps   | Text, voice, photo, and PDF intake; Gemini multimodal analysis; text-only offline fallback            |
| Produce a structured, prioritized action card | Shared ActionCard schema, lens-specific guidance, urgency, grounded fields, red flags, and actions    |
| Make output reviewable and safer              | Source text display, quote grounding, confidence warnings, rule-based urgency floors, trusted numbers |
| Support people using different devices        | Responsive client, keyboard access, skip link, focus management, reduced motion, and accessible UI    |
| Provide a deployable service                  | Express API, health check, security middleware, CI workflow, and Render deployment configuration      |

## Architecture

See [ARCHITECTURE.md](ARCHITECTURE.md) for the request data flow, module
responsibilities, and trust boundaries.

```text
LifeBridge/
├── ARCHITECTURE.md          # Request flow, module responsibilities, trust boundaries
├── .github/workflows/ci.yml
├── public/                 # robots.txt, favicon.svg
├── src/                    # Vite + React + TypeScript + Tailwind client
│   ├── hooks/
│   ├── lib/
│   └── pages/              # Home, About, Privacy (lazy loaded)
├── server/                 # Express API
│   ├── ai/                 # Gemini, fallback, analysis pipeline
│   ├── domain/
│   │   ├── lenses/          # Medical, emergency, crisis configuration
│   │   └── rules/           # Red flags and matching
│   ├── lib/                 # Error handling and static caching
│   └── routes/              # Analyze and health endpoints
├── tests/
│   ├── ai/                  # Pipeline and golden-fixture tests
│   ├── client/
│   ├── domain/
│   ├── fixtures/            # Ten lens-specific golden inputs
│   └── server/
├── dist/                    # Production client build
├── dist-server/server.js    # Bundled production server
├── render.yaml
└── package.json
```

## Production Assets

Measured from the production build on 2026-12-05, the client `dist/` directory
contains 349,801 bytes (341.6 KiB) of uncompressed files. The bundled server
entry point is 31,371 bytes (30.64 KiB). Vite emits separate lazy chunks for the
Home, About, and Privacy routes. The client build contains four DM Sans Latin
subset WOFF2 files (weights 400, 500, 600, and 700); the project currently ships
no raster images. Fingerprinted files under `dist/assets/` receive
`Cache-Control: public, max-age=31536000, immutable`; the HTML shell and
unfingerprinted public files are revalidated with `Cache-Control: no-cache`.

Dependencies are reviewed manually. All direct dependencies are referenced by
application code, tests, project configuration, or npm scripts; the review found
no unused direct packages to remove.

Production dependency audit: `npm audit --omit=dev` reported zero
vulnerabilities on 2026-12-05. Full `npm audit` reports no high or critical
advisories; six moderate advisories remain in development dependencies
(`@vitest/mocker`, `glob`, and `minimatch`). The critical Tinypool advisory was
addressed with a `tinypool@2.1.2` npm override. npm's proposed full remediation
requires major upgrades to Vitest and its coverage provider; those upgrades
were not applied, preserving the existing test toolchain and thresholds.

## Coverage

Coverage includes production TypeScript and TSX files under `src/`, `server/`,
and `shared/`; generated bundles and build configuration are excluded. The latest
`npx vitest run --coverage` measurement is:

| Metric     | Measured | Threshold |
| ---------- | -------: | --------: |
| Statements |   98.96% |    96.96% |
| Branches   |  100.00% |    98.00% |
| Functions  |   96.73% |    94.73% |
| Lines      |   98.96% |    96.96% |

Each global threshold is at least two percentage points below its measured
coverage.

The initial report's uncovered arms included wrong-lens and empty-input
fallbacks; blank-model, incomplete-grounding, and empty Gemini responses;
missing response-schema properties; CORS decisions; multipart body, size,
parser, and MIME-alias paths; static-file error forwarding and server startup;
clipboard and non-`Error` upload failures; analysis cancellation, cleanup, and
unchanged-field paths; recorder permission, error, unsupported-format, empty
recording, and cleanup paths; image canvas/blob fallbacks; and `PrivacyPage`.
Regression tests now exercise these cases; the current report has no uncovered
branch arms.

## Run/Test/Deploy

Requires Node.js `>=20.19.0`.

1. Install dependencies: `npm ci`.
2. Copy `.env.example` to `.env` and optionally set `GEMINI_API_KEY` to enable
   Gemini. `DEMO_MODE=true` uses the deterministic fallback without a key.
3. Start the client and API in development: `npm run dev`.
4. Run checks: `npm run typecheck`, `npm run lint`,
   `npm run test:coverage`, and `npx prettier --check .`.
5. Build and run the production server: `npm run build`, then `npm start`.
   Configure `PORT`, `ALLOWED_ORIGINS`, and `RATE_LIMIT_PER_MIN` as needed.
6. Deploy the free Render web service from `render.yaml`; provide
   `GEMINI_API_KEY` privately in Render to enable Gemini. See
   [DEPLOYMENT.md](DEPLOYMENT.md) for the complete deployment steps and
   environment-variable reference.

GitHub Actions runs typecheck, lint, coverage tests, formatting, build, and
`npm audit --omit=dev` for pushes and pull requests targeting `main`.
