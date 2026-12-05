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

| Variable             | Required        | Description                                                                                                 |
| -------------------- | --------------- | ----------------------------------------------------------------------------------------------------------- |
| `NODE_VERSION`       | Render          | Set to `20`; the project requires Node.js `>=20.19.0`.                                                      |
| `NODE_ENV`           | Render          | Set to `production` for production security headers and behavior.                                           |
| `DEMO_MODE`          | Render          | Set to `false` to allow Gemini when configured; without a key, analysis still falls back deterministically. |
| `GEMINI_MODEL`       | No              | Gemini model name; defaults to `gemini-3.5-flash`.                                                          |
| `GEMINI_API_KEY`     | For Gemini      | Server-side secret from Google AI Studio; leave unset to use fallback analysis.                             |
| `PORT`               | Render-assigned | Render provides this automatically. Locally it defaults to `3000`.                                          |
| `ALLOWED_ORIGINS`    | No              | Comma-separated trusted origins for cross-origin requests; same-origin hosting does not require it.         |
| `RATE_LIMIT_PER_MIN` | No              | API request limit per minute; defaults to `60`.                                                             |

## Free-tier considerations

- Free web services may spin down after inactivity. The first request afterward
  can take longer while the service starts (a cold start).
- Free services do not include a persistent disk. Files written to the local
  filesystem are not durable across restarts or redeploys.
- LifeBridge does not persist submissions in an application database or browser
  storage. Do not rely on the hosting filesystem for user data or secrets.
- Free-tier availability and limits can change; consult Render's current plan
  details before relying on a particular uptime or resource allowance.
