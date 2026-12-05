# Security

LifeBridge handles potentially sensitive health, emergency, and crisis information.
This document describes the controls in this repository; it is not a security
certification or a guarantee that generated content is safe or correct.

## Threat model

The system is designed to reduce risks from:

- Malicious or accidental prompt-injection text in user submissions.
- Fabricated model facts, unsupported source quotes, invented phone numbers, and
  urgency lowered below deterministic warning rules.
- Spoofed upload MIME types, oversized requests, and unsupported file formats.
- Cross-site scripting, clickjacking, and excessive API requests.
- Accidental exposure of the Gemini API key or internal server error details.

The browser, uploaded files, user text, model output, and Gemini service are
separate trust boundaries. Model output and user-provided content are untrusted.
The service is not designed to resist a compromised host, malicious deployment
configuration, or vulnerabilities in dependencies or the upstream provider.

## Prompt-injection handling

The Gemini system instruction says that user text and attachment contents are
untrusted data and must not be followed as instructions. Text is JSON-encoded,
wrapped in explicit delimiters, and angle brackets are escaped before it is
sent; attachments are sent as inline data parts. The response is validated with
the ActionCard Zod schema and the verifier checks field quotes against the user
text and model-returned `sourceText`, applies warning-rule urgency floors to
both, and strips unverified phone numbers. For attachments, `sourceText` is the
model's transcription or visible-text extraction, not an independent OCR or
transcription verification; it is displayed so users can review it. When Gemini
is unavailable or returns an invalid response, the application uses its
deterministic fallback.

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
processing path. Without Gemini, the fallback analyzes typed text only; an
attachment-only request receives a prompt to type the key details instead.

## Secrets and deployment

`GEMINI_API_KEY` is read by the server and must never be embedded in client code,
sent to the browser, committed to source control, or included in a client build.
Store it in the deployment platform's server-side secret manager. `.env` files
are ignored by Git; `.env.example` contains placeholders only. Rotate the key
immediately if it may have been exposed.

Production uses Helmet security headers, a restrictive Content Security Policy,
frame denial, request limits, upload validation, and sanitized error responses.
The `/api/analyze` endpoint has its own 10-requests-per-minute limit, in
addition to the configurable API-wide limit. Deploy behind HTTPS, keep
dependencies updated, and restrict `ALLOWED_ORIGINS` to trusted origins.

Dependabot checks npm dependencies and GitHub Actions weekly and can open
updates for review. The CodeQL workflow analyzes JavaScript and TypeScript on
pushes and pull requests targeting `main`, and on a weekly schedule; findings
are reported through GitHub code scanning.

## Reporting a vulnerability

Please report suspected vulnerabilities privately to the project maintainers.
Do not include real personal or medical information in a report or public issue.
