# Security

LifeBridge handles potentially sensitive health, emergency, and crisis information.
This document describes the controls in this repository; it is not a security
certification or a guarantee that generated content is safe or correct.

## Threat model

The system is designed to reduce risks from:

- Malicious or accidental prompt-injection text in user submissions or retrieved
  Search pages.
- Fabricated model facts, unsupported source quotes, invented phone numbers, and
  urgency lowered below deterministic warning rules.
- Spoofed upload MIME types, oversized requests, and unsupported file formats.
- Cross-site scripting, clickjacking, and excessive API requests.
- Accidental exposure of the Gemini API key or internal server error details.

The browser, uploaded files, user text, retrieved web pages, model output, and
Gemini service are separate trust boundaries. Model output and user-provided
content are untrusted. The service is not designed to resist a compromised host,
malicious deployment configuration, or vulnerabilities in dependencies or the
upstream provider.

## Prompt-injection handling

The Gemini system instruction says that user text and attachment contents are
untrusted data and must not be followed as instructions. Text is JSON-encoded,
wrapped in explicit delimiters, and angle brackets are escaped before it is
sent; attachments are sent as inline data parts. The response is validated with
the ActionCard Zod schema and the verifier checks field quotes against the user
text, model-returned `sourceText`, and, for crisis Search results, cited
`groundedEvidence`. Red-flag urgency floors run on all available evidence and
remain monotonic; grounded content cannot lower a floor. Model-provided phone
numbers are stripped. For attachments, `sourceText` is the model's transcription
or visible-text extraction, not independent OCR or transcription verification;
it is displayed so users can review it.

The requested response language is allow-listed to `en`, `ta`, and `hi`. The
server maps these codes to English, Tamil, and Hindi before constructing prompts
and rejects all other values, so arbitrary language text cannot inject prompt
instructions.

For crisis requests without attachments, the app may use Google Search grounding
with the structured response schema in one Interactions API call. The request
sets `store: false`; retrieved pages remain untrusted data and are never treated
as instructions. Only HTTPS URLs attached as Search citation annotations are
shown as sources. If grounding fails or yields no citations, analysis continues
through the existing Gemini path and then the deterministic fallback if needed.
Other lenses and attachment requests do not use Search grounding.

These are defense-in-depth measures, not a proof that prompt injection or
hallucinations are impossible. Review every generated card; do not treat it as a
diagnosis, emergency dispatch, or substitute for official instructions.

## User data and retention

LifeBridge currently has no database or application-level persistence for
submissions. Uploaded files are held in memory during validation and inference;
the application does not write submissions to disk or log their contents. The
client does not store submissions in browser storage. Data is processed in
memory for the duration of the request and response, subject to normal runtime
and hosting behavior.

When Gemini is enabled, submitted **text and validated attachments** (images,
audio, or PDFs up to 5 MB) are sent to Google's Gemini API as inline data for
inference. Google's processing and retention are governed by the applicable
Google service terms and configuration, not by LifeBridge. Do not submit
information unless you have reviewed those terms and are comfortable with this
processing path. Crisis Search interactions set `store: false` to disable
Interactions API conversation storage; this does not change the provider's
applicable processing terms. Without Gemini, the fallback analyzes typed text
only; an attachment-only request receives a prompt to type the key details
instead.

## Secrets and deployment

`GEMINI_API_KEY` is read by the server and must never be embedded in client code,
sent to the browser, committed to source control, or included in a client build.
Store it in the deployment platform's server-side secret manager. `.env` files
are ignored by Git; `.env.example` contains placeholders only. Rotate the key
immediately if it may have been exposed.

Production uses Helmet security headers, a restrictive Content Security Policy,
frame denial, request limits, upload validation, and sanitized error responses.
The `/api/analyze` endpoint has its own 10-requests-per-minute limit, in
addition to the configurable API-wide limit. Rate limits and the daily Gemini
cap are in-memory, per-process, and best-effort: restarts reset them, and each
server instance enforces independent limits rather than a hard aggregate quota.
Deploy behind HTTPS, keep dependencies updated, and restrict `ALLOWED_ORIGINS`
to trusted HTTP(S) origins.

Dependencies are reviewed manually. The CI workflow runs `npm audit --omit=dev`
for production dependencies. The CodeQL workflow analyzes JavaScript and
TypeScript on pushes and pull requests targeting `main`, and on a weekly
schedule; findings are reported through GitHub code scanning.

## Reporting a vulnerability

Report suspected vulnerabilities privately through GitHub's private vulnerability
reporting page: https://github.com/4RIVX/LifeBridge/security/advisories/new
Do not include real personal or medical information in a report or public issue.
