# Environment Variables

FREETOOL keeps all secrets server-side in `server.ts`. Client-side Firebase configuration resides in `/firebase-applet-config.json`.

| Variable | Scope | Required | Default | Description |
| :--- | :--- | :--- | :--- | :--- |
| `PORT` | Server | No | `3000` | Port bound by Express server (`server.ts`) |
| `NODE_ENV` | Server | No | `development` | Set to `production` to serve static `dist/` instead of Vite dev middleware |
| `APP_URL` | Server | No | Request host | Canonical base URL used by `/sitemap.xml` |
| `VIRUSTOTAL_API_KEY` | Server | Optional | — | VirusTotal v3 API key used by `/api/security/scan-file`. When omitted, uploaded releases remain safely in `manual_review` quarantine. |
| `GEMINI_API_KEY` | Server | Optional | — | Injected by AI Studio environment for optional server-side extensions; never exposed to client JS |
| `VITE_FIREBASE_RECAPTCHA_SITE_KEY` | Client | Optional | — | Public reCAPTCHA v3 site key for Firebase App Check initialization |

Client variables (if added later) must use the `VITE_` prefix and never contain secret credentials.
