import { useState, type FormEvent } from 'react';
import { useNavigate } from 'react-router-dom';
import { Mail, Lock, User as UserIcon } from 'lucide-react';
import { usePlatform } from '../context/PlatformContext.tsx';
import {
  loginWithEmail,
  registerWithEmail,
  sendResetEmail,
  signInWithGoogle,
} from '../lib/firebase.ts';
import { SeoHead } from '../components/PlatformUI.tsx';

function mapAuthError(err: unknown): string {
  const msg = err instanceof Error ? err.message : String(err);
  if (msg.includes('auth/invalid-credential') || msg.includes('auth/wrong-password')) {
    return 'Incorrect email or password.';
  }
  if (msg.includes('auth/user-not-found')) {
    return 'No account found with that email address.';
  }
  if (msg.includes('auth/email-already-in-use')) {
    return 'An account with this email already exists.';
  }
  if (msg.includes('auth/weak-password')) {
    return 'Password should be at least 6 characters.';
  }
  if (msg.includes('auth/operation-not-allowed')) {
    return 'Email/Password sign-in must be enabled in Firebase Console -> Authentication -> Sign-in method. Google Sign-In is ready right away.';
  }
  if (msg.includes('auth/popup-closed-by-user')) {
    return 'Google sign-in popup was closed before completion.';
  }
  return msg;
}

export function AuthPage() {
  const { user, branding, t, notifyToast } = usePlatform();
  const navigate = useNavigate();

  const [mode, setMode] = useState<'login' | 'register' | 'forgot'>('login');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [displayName, setDisplayName] = useState('');
  const [errorMsg, setErrorMsg] = useState('');
  const [busy, setBusy] = useState(false);

  if (user) {
    return (
      <div className="max-w-md mx-auto px-4 py-16 text-center space-y-4">
        <SeoHead title="Account" noIndex />
        <h1 className="font-display text-2xl font-bold text-slate-900 dark:text-white">
          Signed in as {user.displayName || user.email}
        </h1>
        <button
          type="button"
          onClick={() => navigate('/dashboard')}
          className="px-5 py-2.5 rounded-lg bg-sky-600 text-white text-sm font-semibold hover:bg-sky-700"
        >
          Go to Dashboard
        </button>
      </div>
    );
  }

  const handleGoogle = async () => {
    setErrorMsg('');
    setBusy(true);
    try {
      await signInWithGoogle();
      notifyToast('Signed in with Google.', 'success');
      navigate('/dashboard');
    } catch (err) {
      setErrorMsg(mapAuthError(err));
    } finally {
      setBusy(false);
    }
  };

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setErrorMsg('');
    if (!email.trim()) {
      setErrorMsg('Please enter a valid email address.');
      return;
    }
    setBusy(true);
    try {
      if (mode === 'login') {
        await loginWithEmail(email.trim(), password);
        notifyToast('Signed in successfully.', 'success');
        navigate('/dashboard');
      } else if (mode === 'register') {
        if (!branding.allowRegistrations) {
          setErrorMsg('New account registrations are currently paused by the administrator.');
          setBusy(false);
          return;
        }
        if (displayName.trim().length < 2) {
          setErrorMsg('Display name must be at least 2 characters.');
          setBusy(false);
          return;
        }
        await registerWithEmail(email.trim(), password, displayName.trim());
        notifyToast('Account created. Check your inbox for email verification.', 'success');
        navigate('/dashboard');
      } else {
        await sendResetEmail(email.trim());
        notifyToast('Password reset email sent.', 'success');
        setMode('login');
      }
    } catch (err) {
      setErrorMsg(mapAuthError(err));
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="max-w-md mx-auto px-4 py-12">
      <SeoHead title="Sign In" noIndex />
      <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-6 sm:p-8 space-y-6">
        <div className="space-y-1.5">
          <h1 className="font-display text-2xl font-bold text-slate-900 dark:text-white">
            {t('auth.title')}
          </h1>
          <p className="text-sm text-slate-600 dark:text-slate-400">
            {t('auth.subtitle')}
          </p>
        </div>

        <button
          type="button"
          onClick={handleGoogle}
          disabled={busy}
          className="w-full py-2.5 px-4 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 hover:bg-slate-50 dark:hover:bg-slate-800 text-sm font-semibold text-slate-800 dark:text-slate-100 flex items-center justify-center gap-2.5 transition-colors disabled:opacity-50"
        >
          <span>{t('auth.google')}</span>
        </button>

        <div className="relative flex items-center">
          <div className="flex-grow border-t border-slate-200 dark:border-slate-800" />
          <span className="px-3 text-xs text-slate-400">or</span>
          <div className="flex-grow border-t border-slate-200 dark:border-slate-800" />
        </div>

        {/* Mode Tabs */}
        <div className="grid grid-cols-3 gap-1 p-1 rounded-lg bg-slate-100 dark:bg-slate-950 text-xs font-medium">
          <button
            type="button"
            onClick={() => {
              setMode('login');
              setErrorMsg('');
            }}
            className={`py-1.5 rounded-md transition-colors ${
              mode === 'login'
                ? 'bg-white dark:bg-slate-800 text-slate-900 dark:text-white shadow-sm'
                : 'text-slate-600 dark:text-slate-400'
            }`}
          >
            {t('auth.loginTab')}
          </button>
          <button
            type="button"
            onClick={() => {
              setMode('register');
              setErrorMsg('');
            }}
            className={`py-1.5 rounded-md transition-colors ${
              mode === 'register'
                ? 'bg-white dark:bg-slate-800 text-slate-900 dark:text-white shadow-sm'
                : 'text-slate-600 dark:text-slate-400'
            }`}
          >
            {t('auth.registerTab')}
          </button>
          <button
            type="button"
            onClick={() => {
              setMode('forgot');
              setErrorMsg('');
            }}
            className={`py-1.5 rounded-md transition-colors ${
              mode === 'forgot'
                ? 'bg-white dark:bg-slate-800 text-slate-900 dark:text-white shadow-sm'
                : 'text-slate-600 dark:text-slate-400'
            }`}
          >
            {t('auth.forgotTab')}
          </button>
        </div>

        {errorMsg && (
          <div
            role="alert"
            className="p-3 rounded-lg border border-rose-300 dark:border-rose-800 bg-rose-50 dark:bg-rose-950/40 text-xs text-rose-700 dark:text-rose-300"
          >
            {errorMsg}
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-4">
          {mode === 'register' && (
            <div>
              <label htmlFor="auth-name" className="block text-xs font-medium mb-1 text-slate-700 dark:text-slate-300">
                {t('auth.displayName')}
              </label>
              <div className="relative">
                <UserIcon className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                <input
                  id="auth-name"
                  type="text"
                  required
                  value={displayName}
                  onChange={(e) => setDisplayName(e.target.value)}
                  className="w-full pl-9 pr-3 py-2 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 text-sm"
                />
              </div>
            </div>
          )}

          <div>
            <label htmlFor="auth-email" className="block text-xs font-medium mb-1 text-slate-700 dark:text-slate-300">
              {t('auth.email')}
            </label>
            <div className="relative">
              <Mail className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                id="auth-email"
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                className="w-full pl-9 pr-3 py-2 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 text-sm"
              />
            </div>
          </div>

          {mode !== 'forgot' && (
            <div>
              <label htmlFor="auth-password" className="block text-xs font-medium mb-1 text-slate-700 dark:text-slate-300">
                {t('auth.password')}
              </label>
              <div className="relative">
                <Lock className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                <input
                  id="auth-password"
                  type="password"
                  required
                  minLength={6}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  className="w-full pl-9 pr-3 py-2 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 text-sm"
                />
              </div>
            </div>
          )}

          <button
            type="submit"
            disabled={busy}
            className="w-full py-2.5 px-4 rounded-lg bg-sky-600 hover:bg-sky-700 text-white text-sm font-semibold transition-colors disabled:opacity-50"
          >
            {busy
              ? 'Please wait...'
              : mode === 'login'
              ? t('auth.submitLogin')
              : mode === 'register'
              ? t('auth.submitRegister')
              : t('auth.submitReset')}
          </button>
        </form>
      </div>
    </div>
  );
}
