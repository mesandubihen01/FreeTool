import crypto from 'node:crypto';

export interface EntryAttemptRecord {
  failures: number;
  firstFailureAt: number;
  lockedUntil: number;
  lastAttemptAt: number;
}

export interface EntryVerificationResult {
  verified: boolean;
  locked: boolean;
  remainingAttempts: number;
  retryAfterSeconds: number;
  gateToken?: string;
  expiresAt?: string;
  error?: string;
}

const MAX_FAILED_ATTEMPTS = 5;
const ATTEMPT_WINDOW_MS = 15 * 60 * 1000;
const LOCKOUT_DURATION_MS = 15 * 60 * 1000;
const GATE_TOKEN_TTL_MS = 20 * 60 * 1000;

// Ephemeral fallback HMAC secret per server boot when ADMIN_GATE_SECRET is unset
const EPHEMERAL_GATE_SECRET = crypto.randomBytes(32).toString('hex');

// Scrypt digest for initial owner provisioning when FREETOOL_ADMIN_ENTRY_CODE env secret
// has not yet been injected into the preview container. Never exposed to client JS.
const INITIAL_OWNER_SALT = 'ft_admin_gate_v1_salt';
const INITIAL_OWNER_SCRYPT_HEX =
  'ce8db8098aa26e1e2d7508178178cc7af5b7dd9a4f7ca085c18b7d3b1e16da07';

const attemptStore = new Map<string, EntryAttemptRecord>();

function getSigningSecret(): string {
  return process.env.ADMIN_GATE_SECRET?.trim() || EPHEMERAL_GATE_SECRET;
}

function constantTimeCompareCode(submitted: string): boolean {
  const configured = process.env.FREETOOL_ADMIN_ENTRY_CODE?.trim();
  if (configured && configured.length > 0) {
    const a = crypto.createHash('sha256').update(submitted, 'utf8').digest();
    const b = crypto.createHash('sha256').update(configured, 'utf8').digest();
    return crypto.timingSafeEqual(a, b);
  }
  const derived = crypto.scryptSync(submitted, INITIAL_OWNER_SALT, 32);
  const expected = Buffer.from(INITIAL_OWNER_SCRYPT_HEX, 'hex');
  return derived.length === expected.length && crypto.timingSafeEqual(derived, expected);
}

export function createAdminGateToken(ip: string): { token: string; expiresAt: string } {
  const now = Date.now();
  const expiresMs = now + GATE_TOKEN_TTL_MS;
  const payload = {
    nonce: crypto.randomBytes(12).toString('hex'),
    ipHash: crypto.createHash('sha256').update(ip).digest('hex').slice(0, 16),
    iat: now,
    exp: expiresMs,
  };
  const encoded = Buffer.from(JSON.stringify(payload), 'utf8').toString('base64url');
  const sig = crypto
    .createHmac('sha256', getSigningSecret())
    .update(encoded)
    .digest('base64url');
  return {
    token: `${encoded}.${sig}`,
    expiresAt: new Date(expiresMs).toISOString(),
  };
}

export function verifyAdminGateToken(token: string): boolean {
  if (!token || !token.includes('.')) return false;
  const [encoded, sig] = token.split('.');
  if (!encoded || !sig) return false;
  const expectedSig = crypto
    .createHmac('sha256', getSigningSecret())
    .update(encoded)
    .digest('base64url');
  const a = Buffer.from(sig, 'utf8');
  const b = Buffer.from(expectedSig, 'utf8');
  if (a.length !== b.length || !crypto.timingSafeEqual(a, b)) return false;
  try {
    const decoded = JSON.parse(Buffer.from(encoded, 'base64url').toString('utf8')) as {
      exp?: number;
    };
    return typeof decoded.exp === 'number' && decoded.exp > Date.now();
  } catch {
    return false;
  }
}

export function verifyAdminEntryAttempt(
  ip: string,
  submittedCode: string,
  now = Date.now()
): EntryVerificationResult {
  const existing = attemptStore.get(ip);

  if (existing && existing.lockedUntil > now) {
    const retryAfterSeconds = Math.max(1, Math.ceil((existing.lockedUntil - now) / 1000));
    return {
      verified: false,
      locked: true,
      remainingAttempts: 0,
      retryAfterSeconds,
      error: `Too many incorrect attempts. Access locked for ${Math.ceil(retryAfterSeconds / 60)} minute(s).`,
    };
  }

  if (!/^\d{4}$/.test(submittedCode)) {
    return {
      verified: false,
      locked: false,
      remainingAttempts: Math.max(
        1,
        MAX_FAILED_ATTEMPTS - (existing && existing.firstFailureAt + ATTEMPT_WINDOW_MS > now ? existing.failures : 0)
      ),
      retryAfterSeconds: 0,
      error: 'Enter a valid 4-digit numeric access code.',
    };
  }

  if (constantTimeCompareCode(submittedCode)) {
    attemptStore.delete(ip);
    const { token, expiresAt } = createAdminGateToken(ip);
    return {
      verified: true,
      locked: false,
      remainingAttempts: MAX_FAILED_ATTEMPTS,
      retryAfterSeconds: 0,
      gateToken: token,
      expiresAt,
    };
  }

  const windowActive = existing && existing.firstFailureAt + ATTEMPT_WINDOW_MS > now;
  const failures = windowActive ? existing.failures + 1 : 1;
  const firstFailureAt = windowActive ? existing.firstFailureAt : now;
  const locked = failures >= MAX_FAILED_ATTEMPTS;
  const lockedUntil = locked ? now + LOCKOUT_DURATION_MS : 0;

  attemptStore.set(ip, {
    failures,
    firstFailureAt,
    lockedUntil,
    lastAttemptAt: now,
  });

  if (locked) {
    const retryAfterSeconds = Math.ceil(LOCKOUT_DURATION_MS / 1000);
    return {
      verified: false,
      locked: true,
      remainingAttempts: 0,
      retryAfterSeconds,
      error: 'Maximum attempts reached. Administrator code entry is temporarily locked for 15 minutes.',
    };
  }

  const remainingAttempts = MAX_FAILED_ATTEMPTS - failures;
  return {
    verified: false,
    locked: false,
    remainingAttempts,
    retryAfterSeconds: 0,
    error: `Invalid access code. ${remainingAttempts} attempt${remainingAttempts === 1 ? '' : 's'} remaining before lockout.`,
  };
}

export function getAdminSecurityStatus(now = Date.now()) {
  const activeLockouts: { ipMasked: string; retryAfterSeconds: number; failures: number }[] = [];
  for (const [ip, rec] of attemptStore.entries()) {
    if (rec.lockedUntil > now || rec.failures > 0) {
      const parts = ip.split('.');
      const ipMasked = parts.length === 4 ? `${parts[0]}.${parts[1]}.*.*` : `${ip.slice(0, 6)}***`;
      activeLockouts.push({
        ipMasked,
        retryAfterSeconds: rec.lockedUntil > now ? Math.ceil((rec.lockedUntil - now) / 1000) : 0,
        failures: rec.failures,
      });
    }
  }
  return {
    secretConfigured: Boolean(process.env.FREETOOL_ADMIN_ENTRY_CODE?.trim()),
    maxAttempts: MAX_FAILED_ATTEMPTS,
    lockoutMinutes: Math.round(LOCKOUT_DURATION_MS / 60000),
    activeLockouts,
  };
}

export function clearAdminLockouts() {
  attemptStore.clear();
}
