# Testing & Verification Guide

## Automated Unit & Security Invariant Tests

Run the TypeScript unit tests and Firestore/Storage security rule invariant tests with Node's native test runner:

```bash
npx tsx --test src/lib/freetool.test.ts firestore.rules.test.ts
```

These suites verify:
- XSS URL blocking (`javascript:`, `data:`) and safe HTTP/HTTPS validation
- Filename traversal stripping and release extension/size limits
- Quarantine-first `isReleaseDownloadable()` download blocking
- Server/client submission screening rules (malware keywords & URL shorteners)
- Hybrid search filtering, sorting, and non-published visibility exclusion
- Firestore & Storage zero-trust default deny, PII isolation, RBAC gating, and immutable audit log invariants

## Static Analysis & Compilation

```bash
npx eslint firestore.rules
npx tsc --noEmit
npm run build
```

## Local Firebase Emulator Rules Testing (Optional Local Setup)

Because Java JRE is required to execute the Firestore Local Emulator, live emulator rule tests can be run on any workstation with Java 17+ and Firebase CLI installed:

```bash
firebase emulators:exec --only firestore "npx tsx --test firestore.rules.test.ts"
```
