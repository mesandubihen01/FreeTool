# Firebase Setup Guide

FREETOOL is provisioned against Firebase Project `gen-lang-client-0031692218` with named Firestore Database ID `ai-studio-9289718b-4ab0-4985-86ed-cddbab132bd8`.

## Client Configuration

`/firebase-applet-config.json` stores the active Web SDK configuration (`projectId`, `appId`, `apiKey`, `authDomain`, `firestoreDatabaseId`, `storageBucket`, `messagingSenderId`). `/src/lib/firebase.ts` passes `firebaseConfig.firestoreDatabaseId` explicitly into `getFirestore(app, firebaseConfig.firestoreDatabaseId)`.

## Deploying Security Rules

Security rules are tracked in `/firestore.rules` and `/storage.rules` and validated via `@firebase/eslint-plugin-security-rules`:

```bash
npx eslint firestore.rules
```

In AI Studio, Firestore rules are deployed via the Firebase integration tool. For standalone CLI deployments:

```bash
firebase deploy --only firestore:rules,storage
```

## Firebase Authentication Sign-In Providers

1. **Google Sign-In**: Enabled during initial Firebase provisioning. Works out of the box via `signInWithPopup`.
2. **Email / Password**: Supported in `AuthPage.tsx` (`createUserWithEmailAndPassword` / `signInWithEmailAndPassword` + verification email). Requires **Email/Password** to be toggled **Enabled** under **Firebase Console -> Authentication -> Sign-in method**.

## Bootstrapped Super Admin

The owner account `mesandub@gmail.com` (requiring verified email token) is granted bootstrapped super-admin privileges inside `firestore.rules` and can assign/revoke `moderator` and `admin` roles in `/admin`.
