# Architecture

## Data flow

```text
Browser intake
  -> POST /api/analyze (multipart text, lens, language, optional file)
  -> request schema, configured size/rate limits, MIME + signature checks
  -> eligible crisis (no attachment): stateless Search-grounded Gemini interaction
  -> other requests: schema-constrained Gemini with delimited text and optional file
  -> Gemini unavailable or failed: deterministic fallback
  -> ActionCard schema validation and verifier
  -> JSON card + diagnostics + optional cited evidence and source URLs
  -> editable result, source review, and explicit copy/print/download
```

Images are resized in the browser before upload. The route checks file signatures
instead of trusting the browser MIME header. When Gemini is enabled, attachment
bytes are sent inline and its `sourceText` is displayed alongside the returned
card; the fallback processes typed text only and explains when it could not read
an attachment.

For crisis requests without attachments, the analyzer may combine Google Search
grounding and the structured response schema in one Interactions API call with
`store: false`. Search citations and their HTTPS URLs are returned as optional
evidence; if grounding fails, the ordinary Gemini path and then deterministic
fallback remain available. Grounded evidence is checked alongside user text and
`sourceText`, and contributes to—but cannot lower—the rule-based urgency floor.

## Module responsibilities

| Area                            | Responsibility                                                                                           |
| ------------------------------- | -------------------------------------------------------------------------------------------------------- |
| `src/App.tsx`, `src/pages/`     | Lazy routes, page shell, intake composition, and page metadata.                                          |
| `src/components/`               | Accessible intake controls and result units, including urgency, warnings, actions, and sources.          |
| `src/hooks/`                    | Recording lifecycle, cancellable analysis requests, and page metadata.                                   |
| `src/lib/`                      | Image preparation and user-triggered plain-text exports.                                                 |
| `shared/schemas.ts`             | Zod contracts and inferred types shared by the browser and server.                                       |
| `server/app.ts`                 | `createApp` composes security middleware, API routes, static assets, and SPA fallback.                   |
| `server/config.ts`, `config/`   | Public settings API plus focused security, upload, Gemini, limits, and shared-value readers.             |
| `server/routes/`, `server/lib/` | Health and analysis endpoints, multipart parsing, signature checks, safe errors, and cache policy.       |
| `server/ai/gemini/`             | Gemini client, prompts, response schemas, inline attachments, and crisis grounding; root path reexports. |
| `server/ai/`                    | Named mode selection, Gemini/fallback execution, verification, and deterministic extraction.             |
| `server/domain/`                | Lens-specific rules, source verification, urgency floors, and trusted emergency contacts.                |
| `tests/`                        | Client accessibility and flow, domain and AI unit tests, server integration, and golden fixtures.        |

## Trust boundaries

The API does not persist submissions. Gemini output is untrusted: the verifier
validates its shape, keeps only fields grounded in typed text, returned
`sourceText`, or cited crisis `groundedEvidence`, warns on low confidence,
reapplies red-flag urgency floors, and removes model-provided phone numbers.
Emergency contacts come from the server's
static table. Client-side edits stay in the current page; exports occur only
after the user selects an export action.
