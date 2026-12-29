# Deployment Guide

## Prerequisites

- Node.js 22+
- Firebase project (`gen-lang-client-0031692218`) with Firestore Database (`ai-studio-9289718b-4ab0-4985-86ed-cddbab132bd8`), Storage, and Google / Email-Password Authentication enabled.

## Build Steps

1. Install dependencies:
   ```bash
   npm install
   ```
2. Validate rules, types, unit tests, and production bundle:
   ```bash
   npx eslint firestore.rules
   npx tsc --noEmit
   npx tsx --test src/lib/freetool.test.ts firestore.rules.test.ts
   npm run build
   ```
3. Deploy Firestore & Storage rules if deploying from CLI:
   ```bash
   firebase deploy --only firestore:rules,storage
   ```
4. Start the production Express server on port `3000`:
   ```bash
   NODE_ENV=production npm start
   ```

`server.ts` serves the built `dist/` SPA bundle, handles client-side routing fallback, exposes `/api/*` security/contact endpoints, and dynamically serves `/sitemap.xml`.
