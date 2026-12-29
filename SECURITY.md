# Security Architecture

FREETOOL implements defense-in-depth across Firestore Security Rules, Storage Rules, Express API endpoints, and client validation.

## Core Safeguards

1. **Zero-Trust Firestore & Storage Rules**:
   - Global default deny (`allow read, write: if false`) on both Firestore and Firebase Storage.
   - Strict schema validation (`hasOnly`, `hasAll`, string length bounds, URL regex `^https?://.*`, server timestamp equality).
   - PII isolation: private emails and account status remain inside `/users/{userId}`; `/publicProfiles/{userId}` exposes zero PII.
   - Verified email check (`isVerifiedUser()`) required before publishing listings, reviews, comments, follows, or abuse reports.

2. **RBAC & Admin Escalation Prevention**:
   - Regular signup creates `/users/{uid}` with `role: 'user'` and `accountStatus: 'active'`. Users cannot self-elevate roles or clear account suspensions.
   - Only verified owner `mesandub@gmail.com` can create, update, or delete `/admins/{uid}` role grants.
   - Moderation and customization changes write immutable entries to `/auditLogs`.

3. **Quarantine-First Release Uploads**:
   - Direct release uploads are written to `/quarantine/{uid}/{listingId}/{fileName}` with strict extension allowlisting (`.exe`, `.msi`, `.zip`, `.apk`, `.deb`, `.rpm`, `.appimage`, `.dmg`, `.tar.gz`, `.gz`, `.pdf`, `.txt`, `.md`) and filename traversal sanitization.
   - Both `/uploadedFiles` and hosted `/releases` enforce `scanState == 'quarantined'` on creation.
   - `isReleaseDownloadable()` blocks downloads for `quarantined`, `manual_review`, `scanning`, `flagged`, and `rejected` states.
   - `/api/security/scan-file` queries VirusTotal v3 by SHA-256 when `VIRUSTOTAL_API_KEY` is configured and returns `manual_review` honestly when unconfigured—never faking a clean scan.

4. **XSS & Origin Isolation**:
   - `isSafeHttpUrl()` rejects `javascript:`, `data:`, and `vbscript:` links before rendering or saving.
   - Third-party web apps open in isolated external browser tabs (`rel="noopener noreferrer"`), never inside FREETOOL's origin.
   - Express sets `X-Content-Type-Options: nosniff`, `Referrer-Policy: strict-origin-when-cross-origin`, and strict `Permissions-Policy`, with per-IP rate limiting on `/api/*`.
