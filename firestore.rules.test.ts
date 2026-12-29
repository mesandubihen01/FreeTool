import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';

const rulesPath = path.resolve(import.meta.dirname, 'firestore.rules');
const storageRulesPath = path.resolve(import.meta.dirname, 'storage.rules');
const blueprintPath = path.resolve(import.meta.dirname, 'firebase-blueprint.json');

const firestoreRules = fs.readFileSync(rulesPath, 'utf8');
const storageRules = fs.readFileSync(storageRulesPath, 'utf8');
const blueprint = JSON.parse(fs.readFileSync(blueprintPath, 'utf8'));

test('Firestore rules enforce zero-trust global default deny', () => {
  assert.match(firestoreRules, /match \/\{document=\*\*\}\s*\{\s*allow read, write: if false;\s*\}/);
  assert.doesNotMatch(firestoreRules, /allow read, write:\s*if true/);
});

test('Firestore rules isolate private user PII from publicProfiles', () => {
  assert.match(firestoreRules, /match \/users\/\{userId\}\s*\{[\s\S]*allow get:\s*if isOwner\(userId\) \|\| isAdmin\(\)/);
  assert.match(firestoreRules, /match \/publicProfiles\/\{userId\}\s*\{[\s\S]*allow get:\s*if true;/);
  const publicProfileFn = firestoreRules.match(/function isValidPublicProfile\(data\)\s*\{[\s\S]*?\n\s*\}/)?.[0] || '';
  assert.ok(publicProfileFn.length > 0, 'isValidPublicProfile function must exist');
  assert.ok(
    !publicProfileFn.includes("'email'"),
    'publicProfiles must never expose email PII'
  );
});

test('Firestore rules restrict admin registry mutations to bootstrapped owner and enforce RBAC', () => {
  assert.match(firestoreRules, /function isBootstrappedOwner\(\)\s*\{\s*return isVerifiedUser\(\) && request\.auth\.token\.email == 'mesandub@gmail\.com';/);
  assert.match(firestoreRules, /match \/admins\/\{userId\}[\s\S]*allow create: if isBootstrappedOwner\(\)/);
  assert.match(firestoreRules, /incoming\(\)\.role == 'user'/);
});

test('Firestore rules enforce quarantine-first state on uploadedFiles and hosted releases', () => {
  assert.match(firestoreRules, /match \/uploadedFiles\/\{fileId\}[\s\S]*incoming\(\)\.scanState == 'quarantined'/);
  assert.match(
    firestoreRules,
    /match \/releases\/\{releaseId\}[\s\S]*\(incoming\(\)\.downloadMethod != 'hosted' \|\| incoming\(\)\.scanState == 'quarantined'\)/
  );
});

test('Firestore rules enforce immutable audit logs and protected donation config gating', () => {
  assert.match(firestoreRules, /match \/auditLogs\/\{logId\}[\s\S]*allow update, delete: if false;/);
  assert.match(
    firestoreRules,
    /match \/siteConfig\/\{configId\}[\s\S]*\(configId != 'donations' \|\| existing\(\)\.enabled == true\)/
  );
});

test('Storage rules enforce default deny, path ownership, and quarantine isolation', () => {
  assert.match(storageRules, /match \/\{allPaths=\*\*\}\s*\{\s*allow read, write: if false;\s*\}/);
  assert.match(storageRules, /match \/quarantine\/\{userId\}\/\{listingId\}\/\{fileName\}/);
  assert.match(storageRules, /match \/releases\/\{userId\}\/\{listingId\}\/\{fileName\}[\s\S]*request\.auth\.token\.email == 'mesandub@gmail\.com'/);
});

test('Firebase blueprint covers all primary Firestore collections', () => {
  const entities = Object.keys(blueprint.entities || {});
  for (const required of [
    'UserPrivate',
    'PublicProfile',
    'AdminRoleRecord',
    'Category',
    'Listing',
    'Release',
    'Review',
    'Comment',
    'Report',
    'UploadedFile',
    'AuditLog',
  ]) {
    assert.ok(entities.includes(required), `Missing entity ${required} in firebase-blueprint.json`);
  }
});
