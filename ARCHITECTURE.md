# FREETOOL Architecture

## Technology Stack

- **Frontend**: React 19, TypeScript, Vite 8, React Router v7, Tailwind CSS v4, Lucide Icons, React Hook Form + Zod v4.
- **Backend / API Server**: Express (`server.ts`) running on port `3000`, serving Vite middlewares in development and `dist/` static assets in production.
- **Data, Auth & Storage**: Firebase Authentication, Cloud Firestore (`ai-studio-9289718b-4ab0-4985-86ed-cddbab132bd8`), and Firebase Storage.
- **PWA**: `vite-plugin-pwa` with Workbox precaching, runtime font caching, offline fallback page (`/offline.html`), and update prompt notifications.

## Folder Structure

```text
├── server.ts                  # Express API + Vite dev middleware / dist static server
├── firebase-applet-config.json # Provisioned Firebase Web SDK config
├── firebase-blueprint.json    # Canonical Firestore entity schema & collection map
├── firestore.rules            # Zero-trust Firestore RBAC & schema validation rules
├── storage.rules              # Firebase Storage quarantine & asset rules
├── public/                    # PWA icons, robots.txt, offline.html, SVG brand assets
└── src/
    ├── App.tsx                # Application router & maintenance/shell layout
    ├── main.tsx               # React entry point & Service Worker registration
    ├── context/PlatformContext.tsx # Auth, profile, theme, language, catalog & config state
    ├── data/seedCatalog.ts    # Default 20 categories, starter listings & fallback configs
    ├── hooks/usePWAInstall.ts # Install prompt & online/offline status hooks
    ├── lib/
    │   ├── firebase.ts        # Modular Firebase initialization & error handling
    │   ├── i18n.ts            # English & Sinhala translations + Intl formatters
    │   ├── search.ts          # Hybrid search, filtering, sorting & pagination adapter
    │   ├── security.ts        # Content screening & quarantine download gates
    │   └── validation.ts      # Zod form schemas, URL safety & filename sanitizer
    ├── components/            # Navbar, Footer, ListingCard, ErrorBoundary, PlatformUI
    └── pages/                 # Home, Directory, Detail, Submit, Dashboard, Admin, Community, Static
```

## API Endpoints (`server.ts`)

| Endpoint | Method | Purpose |
| :--- | :--- | :--- |
| `/api/health` | `GET` | Service health check and scanner configuration status |
| `/sitemap.xml` | `GET` | Dynamic XML sitemap for public directory and info routes |
| `/api/security/screen-submission` | `POST` | Server-side spam, URL-shortener, and disallowed keyword screening |
| `/api/security/scan-file` | `POST` | VirusTotal v3 SHA-256 lookup or honest `manual_review` fallback |
| `/api/contact` | `POST` | Rate-limited contact form validation endpoint |
