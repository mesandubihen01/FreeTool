# Database Schema (Firestore)

All Firestore collections and validation structures are defined in `/firebase-blueprint.json` and enforced server-side in `/firestore.rules`.

## Collections Overview

| Path | Access Model | Purpose |
| :--- | :--- | :--- |
| `/users/{userId}` | Owner read/limited update; Admin full | Private user account metadata (`email`, `role`, `accountStatus`, language/theme preferences) |
| `/users/{userId}/favorites/{listingId}` | Owner only | User favorites and wishlists |
| `/users/{userId}/downloadHistory/{entryId}` | Owner read/create/delete | Per-user download log |
| `/users/{userId}/notifications/{notificationId}` | Owner read/mark-read; Admin create | Account and moderation notifications |
| `/publicProfiles/{userId}` | Public read; Owner limited update | Public developer profile (`username`, `displayName`, `bio`, links — zero PII) |
| `/admins/{userId}` | Owner read; Bootstrapped owner write | Authoritative RBAC role assignments (`moderator`, `admin`, `owner`) |
| `/categories/{categoryId}` | Public read; Admin write | Bilingual (`nameEn`, `nameSi`) directory categories |
| `/listings/{listingId}` | Public read when `published`; Owner/Moderator write | Unified catalog for AI tools, software, apps, web apps, and open-source projects |
| `/listings/{listingId}/releases/{releaseId}` | Public read if parent published; Owner create (quarantined if hosted) | Versioned binaries/links with SHA-256 checksum and `scanState` |
| `/listings/{listingId}/reviews/{reviewId}` | Public read when `published`; Verified user 1-per-user create | 1–5 star ratings and written reviews |
| `/listings/{listingId}/comments/{commentId}` | Public read when `published`; Verified user create | Community discussion threads |
| `/follows/{followId}` | Follower/Admin read; Verified user write | Developer and listing follow relationships |
| `/reports/{reportId}` | Reporter/Moderator read; Verified create (`pending`); Moderator update | Abuse, malware, and copyright moderation reports |
| `/uploadedFiles/{fileId}` | Owner/Moderator read (or public if `clean`/`manual_approved`) | Quarantine registry tracking storage path, SHA-256, and scan state |
| `/siteConfig/{configId}` | Public read (except `privateAdminNotes` and disabled `donations`); Admin write | Live Branding, Theme, Homepage Sections, Navigation, SEO, Donations |
| `/advertisements/{adId}` | Public read when `enabled`; Admin write | Sponsored placement banners |
| `/announcements/{announcementId}` | Public read when `enabled`; Admin write | Global sitewide announcements |
| `/staticPages/{pageId}` | Public read; Admin write | Admin-editable static documentation pages |
| `/auditLogs/{logId}` | Admin read; Moderator create; immutable | Immutable security and moderation action log |
