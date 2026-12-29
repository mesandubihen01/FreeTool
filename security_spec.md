# FREETOOL Security Rules Specification (`security_spec.md`)

## 1. Master Source of Truth & Data Invariants
1. **Identity & Privilege Isolation**: Authoritative admin/moderator roles live strictly in `/admins/{uid}` and are enforced via `isAdmin()` / `isModerator()` checking `/admins/$(request.auth.uid)` or verified owner bootstrap email (`mesandub@gmail.com` with `request.auth.token.email_verified == true`). Client-supplied `role` or `isAdmin` fields on `/users/{uid}` or `/publicProfiles/{uid}` are ignored and locked against escalation.
2. **PII Isolation**: Email addresses, account status, and private preferences live in `/users/{uid}`, readable ONLY by `isOwner(userId)` or `isAdmin()`. Public profiles live in `/publicProfiles/{uid}` with no private email exposure.
3. **Quarantine-by-Default File Integrity**: Uploaded files start in `scanState == 'quarantined'` under `/uploadedFiles/{fileId}`. Ordinary users CANNOT transition `scanState` to `'clean'` or `'manual_approved'` — only verified admins/moderators (or trusted backend pipelines) may do so.
4. **Listing Integrity & Anti-Update-Gap**: Listings require `rightConfirmed == true`, `ownerId == request.auth.uid`, valid `status`, and strict `hasAll` / `hasOnly` + `affectedKeys().hasOnly(...)` guards so users cannot self-promote `isFeatured`, `isSponsored`, or spoof `ratingAvg`.
5. **Immutable Audit Trail**: `/auditLogs/{logId}` is append-only (`create` by admin/moderator, `read` by admin, `update`/`delete` denied globally).
6. **Temporal Integrity**: `createdAt == request.time` on creation and `updatedAt == request.time` on update, with `createdAt` immutable after creation.

## 2. The "Dirty Dozen" Adversarial Payloads (Must Return PERMISSION_DENIED)
1. **Self-Privilege Escalation on Registration**: User creates `/users/attacker` with `role: "admin"` -> DENIED.
2. **Self-Privilege Escalation via Profile Update**: User updates `/users/user1` changing `role` to `"owner"` -> DENIED.
3. **Admin Registry Poisoning**: Non-owner user writes `/admins/attacker` -> DENIED.
4. **Email Spoofing Admin Bypass**: Token has `email: "mesandub@gmail.com"` with `email_verified: false` -> DENIED.
5. **PII Blanket Read**: Signed-in user reads `/users/otherUser` -> DENIED.
6. **Shadow Update on Listing**: Owner updates `/listings/tool1` adding ghost field `isSponsored: true` or `isFeatured: true` -> DENIED.
7. **Identity Spoofing on Listing Create**: Signed-in user creates `/listings/toolX` with `ownerId: "victimUid"` -> DENIED.
8. **Quarantine Bypass**: Uploader updates `/uploadedFiles/file1` setting `scanState: "clean"` -> DENIED.
9. **Resource Exhaustion / ID Poisoning**: User writes `/listings/<200-char-invalid-id!@#>` -> DENIED by `isValidId()`.
10. **Terminal State Violation**: User modifies `/reports/rep1` after `status == "resolved"` -> DENIED.
11. **Timestamp Spoofing**: User creates `/listings/tool2` with `createdAt: "2020-01-01T00:00:00Z"` instead of server timestamp -> DENIED.
12. **Audit Log Tampering**: Even an admin attempts to `delete` or `update` `/auditLogs/log1` -> DENIED.
