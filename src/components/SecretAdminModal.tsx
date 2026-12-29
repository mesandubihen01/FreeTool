import { useEffect, useRef, useState, type FormEvent } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  AlertTriangle,
  ArrowRight,
  Eye,
  EyeOff,
  Lock,
  ShieldCheck,
  X,
} from 'lucide-react';
import { usePlatform } from '../context/PlatformContext.tsx';
import { loginWithEmail, signInWithGoogle } from '../lib/firebase.ts';

interface VerifyResponse {
  verified?: boolean;
  locked?: boolean;
  remainingAttempts?: number;
  retryAfterSeconds?: number;
  gateToken?: string;
  error?: string;
}

export function SecretAdminModal() {
  const {
    user,
    isAdmin,
    secretModalOpen,
    setSecretModalOpen,
    setAdminGateToken,
    notifyToast,
  } = usePlatform();
  const navigate = useNavigate();

  const [step, setStep] = useState<'code' | 'auth'>('code');
  const [code, setCode] = useState('');
  const [showCode, setShowCode] = useState(false);
  const [verifying, setVerifying] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');
  const [lockSeconds, setLockSeconds] = useState(0);

  // Step 2: Administrator Firebase Auth state
  const [authEmail, setAuthEmail] = useState('');
  const [authPassword, setAuthPassword] = useState('');
  const [authBusy, setAuthBusy] = useState(false);

  const inputRef = useRef<HTMLInputElement | null>(null);

  useEffect(() => {
    if (secretModalOpen) {
      setStep('code');
      setCode('');
      setShowCode(false);
      setErrorMsg('');
      setTimeout(() => inputRef.current?.focus(), 60);
    }
  }, [secretModalOpen]);

  useEffect(() => {
    if (lockSeconds <= 0) return;
    const timer = setInterval(() => {
      setLockSeconds((prev) => (prev <= 1 ? 0 : prev - 1));
    }, 1000);
    return () => clearInterval(timer);
  }, [lockSeconds]);

  if (!secretModalOpen) return null;

  const closeModal = () => {
    setSecretModalOpen(false);
    setCode('');
    setErrorMsg('');
  };

  const handleCodeSubmit = async (e: FormEvent) => {
    e.preventDefault();
    if (lockSeconds > 0 || verifying) return;
    if (!/^\d{4}$/.test(code)) {
      setErrorMsg('Enter the 4-digit numeric access code.');
      return;
    }

    setVerifying(true);
    setErrorMsg('');
    try {
      const res = await fetch('/api/admin/verify-entry-code', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ code }),
      });
      const json = (await res.json()) as VerifyResponse;

      if (!res.ok || !json.verified || !json.gateToken) {
        if (json.locked && json.retryAfterSeconds) {
          setLockSeconds(json.retryAfterSeconds);
        }
        setErrorMsg(json.error || 'Access code verification failed.');
        setCode('');
        return;
      }

      setAdminGateToken(json.gateToken);
      setStep('auth');
    } catch {
      setErrorMsg('Unable to reach verification server. Try again.');
    } finally {
      setVerifying(false);
    }
  };

  const handleGoogleAdminAuth = async () => {
    setAuthBusy(true);
    setErrorMsg('');
    try {
      await signInWithGoogle();
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Google sign-in failed.');
    } finally {
      setAuthBusy(false);
    }
  };

  const handleEmailAdminAuth = async (e: FormEvent) => {
    e.preventDefault();
    setAuthBusy(true);
    setErrorMsg('');
    try {
      await loginWithEmail(authEmail.trim(), authPassword);
    } catch {
      setErrorMsg('Invalid administrator email or password.');
    } finally {
      setAuthBusy(false);
    }
  };

  const enterAdminDashboard = () => {
    closeModal();
    navigate('/admin');
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="secret-admin-title"
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/75 backdrop-blur-sm p-4"
    >
      <div className="relative w-full max-w-md rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0B1221] shadow-2xl overflow-hidden">
        <div className="h-1 w-full bg-gradient-to-r from-blue-600 via-cyan-500 to-orange-500" />

        <button
          type="button"
          onClick={closeModal}
          aria-label="Close admin access dialog"
          className="absolute top-4 right-4 p-1.5 rounded-lg text-slate-400 hover:text-slate-700 dark:hover:text-white hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors"
        >
          <X className="w-4 h-4" />
        </button>

        <div className="p-6 sm:p-8 space-y-6">
          <div className="space-y-2 text-center">
            <div className="w-12 h-12 mx-auto rounded-xl bg-slate-900 dark:bg-blue-950/80 border border-slate-800 dark:border-blue-800/60 flex items-center justify-center text-cyan-400">
              <ShieldCheck className="w-6 h-6" />
            </div>
            <h2
              id="secret-admin-title"
              className="font-display text-xl font-extrabold tracking-tight text-slate-900 dark:text-white"
            >
              FREETOOL ADMIN ACCESS
            </h2>
            <p className="text-sm text-slate-600 dark:text-slate-400">
              {step === 'code'
                ? 'Enter your administrator access code.'
                : 'Continue with verified Firebase administrator authentication.'}
            </p>
          </div>

          {errorMsg && (
            <div
              role="alert"
              className="flex items-start gap-2.5 p-3 rounded-xl border border-rose-300 dark:border-rose-900/80 bg-rose-50 dark:bg-rose-950/40 text-xs text-rose-700 dark:text-rose-300"
            >
              <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5" />
              <div className="space-y-0.5">
                <p>{errorMsg}</p>
                {lockSeconds > 0 && (
                  <p className="font-mono font-semibold">
                    Retry available in {Math.floor(lockSeconds / 60)}:
                    {String(lockSeconds % 60).padStart(2, '0')}
                  </p>
                )}
              </div>
            </div>
          )}

          {step === 'code' ? (
            <form onSubmit={handleCodeSubmit} className="space-y-4">
              <div>
                <label htmlFor="admin-entry-code" className="sr-only">
                  4-digit administrator access code
                </label>
                <div className="relative">
                  <Lock className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                  <input
                    ref={inputRef}
                    id="admin-entry-code"
                    aria-label="Administrator 4-digit access code"
                    type={showCode ? 'text' : 'password'}
                    inputMode="numeric"
                    pattern="[0-9]{4}"
                    maxLength={4}
                    autoComplete="off"
                    disabled={lockSeconds > 0 || verifying}
                    value={code}
                    onChange={(e) => {
                      const digits = e.target.value.replace(/\D/g, '').slice(0, 4);
                      setCode(digits);
                      if (errorMsg) setErrorMsg('');
                    }}
                    placeholder="••••"
                    className="w-full pl-10 pr-11 py-3 rounded-xl border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-900/90 text-center font-mono text-xl tracking-[0.5em] text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-blue-600 disabled:opacity-50"
                  />
                  <button
                    type="button"
                    onClick={() => setShowCode((s) => !s)}
                    aria-label={showCode ? 'Hide access code' : 'Show access code'}
                    className="absolute right-3 top-1/2 -translate-y-1/2 p-1 text-slate-400 hover:text-slate-700 dark:hover:text-slate-200"
                  >
                    {showCode ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                  </button>
                </div>
              </div>

              <button
                type="submit"
                disabled={verifying || lockSeconds > 0 || code.length !== 4}
                className="w-full py-3 px-4 rounded-xl bg-blue-700 hover:bg-blue-600 text-white text-sm font-semibold transition-colors inline-flex items-center justify-center gap-2 disabled:opacity-50"
              >
                <span>{verifying ? 'Verifying Code...' : 'Verify Access Code'}</span>
                <ArrowRight className="w-4 h-4" />
              </button>
            </form>
          ) : (
            <div className="space-y-4">
              {user && isAdmin ? (
                <div className="space-y-4 text-center">
                  <div className="p-4 rounded-xl border border-emerald-200 dark:border-emerald-900 bg-emerald-50 dark:bg-emerald-950/30 text-xs text-emerald-800 dark:text-emerald-200">
                    Authenticated as verified administrator{' '}
                    <strong className="font-semibold">{user.email}</strong>.
                  </div>
                  <button
                    type="button"
                    onClick={() => {
                      notifyToast('Administrator session unlocked.', 'success');
                      enterAdminDashboard();
                    }}
                    className="w-full py-3 px-4 rounded-xl bg-gradient-to-r from-blue-700 to-cyan-600 hover:opacity-95 text-white text-sm font-semibold inline-flex items-center justify-center gap-2"
                  >
                    <span>Open Admin Dashboard</span>
                    <ArrowRight className="w-4 h-4" />
                  </button>
                </div>
              ) : (
                <div className="space-y-4">
                  {user && !isAdmin && (
                    <div className="p-3 rounded-xl border border-amber-300 dark:border-amber-800 bg-amber-50 dark:bg-amber-950/40 text-xs text-amber-800 dark:text-amber-200">
                      Signed in as <strong>{user.email}</strong>, which does not hold an authorized owner/admin role. Sign in with an administrator account.
                    </div>
                  )}

                  <button
                    type="button"
                    onClick={handleGoogleAdminAuth}
                    disabled={authBusy}
                    className="w-full py-2.5 px-4 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-sm font-semibold text-slate-900 dark:text-white hover:bg-slate-50 dark:hover:bg-slate-800 transition-colors"
                  >
                    Continue with Administrator Google Account
                  </button>

                  <div className="relative flex items-center">
                    <div className="flex-grow border-t border-slate-200 dark:border-slate-800" />
                    <span className="px-3 text-xs text-slate-400">or email sign-in</span>
                    <div className="flex-grow border-t border-slate-200 dark:border-slate-800" />
                  </div>

                  <form onSubmit={handleEmailAdminAuth} className="space-y-3">
                    <input
                      type="email"
                      required
                      value={authEmail}
                      onChange={(e) => setAuthEmail(e.target.value)}
                      placeholder="Administrator email"
                      className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 text-sm"
                    />
                    <input
                      type="password"
                      required
                      value={authPassword}
                      onChange={(e) => setAuthPassword(e.target.value)}
                      placeholder="Password"
                      className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 text-sm"
                    />
                    <button
                      type="submit"
                      disabled={authBusy}
                      className="w-full py-2.5 px-4 rounded-xl bg-blue-700 hover:bg-blue-600 text-white text-sm font-semibold transition-colors disabled:opacity-50"
                    >
                      {authBusy ? 'Authenticating...' : 'Authenticate & Verify Role'}
                    </button>
                  </form>
                </div>
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
