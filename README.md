# FREETOOL

FREETOOL is a bilingual (**English** and **Sinhala**) discovery and publishing platform for AI Tools, Software, Applications, Web Apps, Open-Source Projects, and Developer Communities.

## Core Capabilities

- **Multi-Type Discovery Directory**: Browse and filter AI Tools, Desktop Software, Applications, Web Apps, and Open-Source Projects across 20 curated categories.
- **Bilingual UI & Theme Controls**: Instant English (`en`) and Sinhala (`si`) language switching plus Light, Dark, and System theme modes persisted across sessions.
- **Tool & Project Detail Views**: Versioned releases table with SHA-256 checksum display/copy, system requirements, installation instructions, changelogs, reviews, threaded comments, favorites/wishlists, and abuse reporting.
- **Quarantine-First Software Uploads**: Hosted release files enter `quarantined` state in Firebase Storage (`quarantine/{uid}/{listingId}/{file}`) until automated scanning or moderator approval completes.
- **Developer Dashboards & Public Profiles**: Manage published tools, track downloads and favorites, edit public profiles without exposing private emails, and follow creators.
- **Admin Dashboard & Customization Studio**: Protected RBAC workspace (`/admin`) for listing moderation, report triage, quarantine release review, user role management, live branding/theme/homepage/navigation/SEO customization, and ad/announcement controls.
- **Installable PWA**: Service worker caching, Web App Manifest, offline catalog banner, and install prompt integration.

## Quick Start

```bash
npm install
npm run dev
```

Visit `http://localhost:3000`.

## Production Build & Start

```bash
npm run build
npm start
```

> **Licensing Notice**: Source distribution terms are currently reserved by the FREETOOL owner (`mesandub@gmail.com`). No open-source license has been assigned to this repository yet.
