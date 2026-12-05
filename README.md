# LifeBridge

## Chosen Vertical

LifeBridge focuses on life administration: turning scattered notes, forms,
appointments, and notices into a manageable set of next steps.

## Approach

The product is intended to accept text, voice, photos, and PDFs, then use Gemini
to organize the information into a structured action card. Source details,
uncertainty, and priority should remain visible so people can review suggestions
before acting.

## How It Works

The planned flow is to collect real-world input, extract or transcribe its
content, ask Gemini to identify actionable details, validate the response with
Zod, and present a prioritized card with supporting context and unknowns. The
current repository is a scaffold; input capture and Gemini processing are not
implemented yet.

## Assumptions

- People choose what information to provide and review generated actions before
  relying on them.
- Generated suggestions are organizational aids, not professional or emergency
  advice.
- The Gemini API key stays on the server and is supplied through environment
  configuration; no Firebase service is used.
- The scaffold is not yet configured to retain, store, or process submitted
  documents.

## Challenge Expectations Mapping

| Expectation                                   | Planned implementation                                                      | Current status  |
| --------------------------------------------- | --------------------------------------------------------------------------- | --------------- |
| Messy text, voice, photo, and PDF input       | Client capture and server-side extraction                                   | Not implemented |
| Structured, verified, prioritized action card | Gemini generation with Zod validation and visible uncertainties             | Not implemented |
| Accessible experience                         | Skip link, page landmarks, lazy routes, title and focus updates             | Scaffolded      |
| Safe service foundation                       | Express security headers, rate limiting, bounded JSON, and sanitized errors | Scaffolded      |

## Architecture

- `src/`: Vite, React, TypeScript, Tailwind, and the accessible client shell.
- `server/`: Express app, API routes, domain and AI integration areas, and shared
  error handling.
- `tests/`: server endpoint/security tests and client accessibility/navigation
  tests.
- Production assets are built into `dist/`; the bundled Express entry point is
  `dist-server/server.js`.

## Run/Test/Deploy

Requires Node.js `>=20.19.0`.

1. Install dependencies with `npm ci`.
2. Copy `.env.example` to `.env` and set `GEMINI_API_KEY` when implementing the
   Gemini integration.
3. Run the development servers with `npm run dev`.
4. Validate with `npm run typecheck`, `npm run lint`, and
   `npm run test:coverage`.
5. Build with `npm run build`, then serve the production bundle with `npm start`.
6. Configure `PORT`, `ALLOWED_ORIGINS`, and `RATE_LIMIT_PER_MIN` for deployment.
   CI also runs `npm audit --omit=dev`.
