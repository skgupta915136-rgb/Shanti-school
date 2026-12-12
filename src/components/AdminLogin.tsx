import { useEffect, useState, type FormEvent } from 'react';
import {
  getRedirectResult,
  signInWithEmailAndPassword,
  signInWithPopup,
  signInWithRedirect,
} from 'firebase/auth';
import {
  AlertCircle,
  ArrowLeft,
  KeyRound,
  Loader2,
  Mail,
  ShieldAlert,
  ShieldCheck,
} from 'lucide-react';
import { auth, googleProvider } from '../firebase';
import type { Translations } from '../i18n/translations';
import { SchoolCrest } from './SchoolCrest';

interface AdminLoginProps {
  t: Translations;
  rejectedAccount: { email: string | null; uid: string } | null;
  onDismissRejected: () => void;
  onBackToPortal: () => void;
}

function mapAuthError(code: string): string {
  const host = typeof window !== 'undefined' ? window.location.hostname : 'this domain';
  switch (code) {
    case 'auth/invalid-credential':
    case 'auth/wrong-password':
    case 'auth/user-not-found':
      return 'Invalid administrator email or password. If your admin access is via Google (Gmail), use the "Sign in with Authorized Google Account" button above instead of entering a password.';
    case 'auth/invalid-email':
      return 'Please enter a valid email address.';
    case 'auth/user-disabled':
      return 'This administrator account has been disabled in Firebase Authentication.';
    case 'auth/too-many-requests':
      return 'Too many failed login attempts. Please wait a few minutes before trying again.';
    case 'auth/operation-not-allowed':
      return 'Email/Password sign-in is not enabled in Firebase Console (Authentication → Sign-in method). Please use "Sign in with Authorized Google Account" above.';
    case 'auth/unauthorized-domain':
      return `Google sign-in is blocked on "${host}" because it is not listed in Firebase Console → Authentication → Settings → Authorized domains. Add "${host}" there or sign in from an authorized domain.`;
    case 'auth/popup-blocked':
      return 'Sign-in popup was blocked by your browser. Please allow popups for this site and try again.';
    case 'auth/popup-closed-by-user':
      return 'Google sign-in window was closed before completing authentication.';
    case 'auth/cancelled-popup-request':
      return 'Another sign-in popup was already active. Please close any open login window and try again.';
    case 'auth/network-request-failed':
      return 'Network error while connecting to Firebase Authentication. Please check your internet connection and try again.';
    case 'auth/internal-error':
      return 'Authentication service returned an internal error. Please refresh the page and try Google Sign-In again.';
    default:
      return code
        ? `Authentication failed (${code}). Please check your credentials or Firebase Authorized Domains and try again.`
        : 'Authentication failed. Please check your credentials and try again.';
  }
}

export function AdminLogin({
  t,
  rejectedAccount,
  onDismissRejected,
  onBackToPortal,
}: AdminLoginProps) {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);

  useEffect(() => {
    getRedirectResult(auth).catch((err: unknown) => {
      const code =
        typeof err === 'object' && err !== null && 'code' in err
          ? String((err as { code: unknown }).code)
          : '';
      if (code) {
        setErrorMsg(mapAuthError(code));
      }
    });
  }, []);

  const handleGoogleLogin = async () => {
    setErrorMsg(null);
    setIsSubmitting(true);
    try {
      await signInWithPopup(auth, googleProvider);
    } catch (err: unknown) {
      const code =
        typeof err === 'object' && err !== null && 'code' in err
          ? String((err as { code: unknown }).code)
          : '';

      // On standalone tabs (outside iframe), gracefully fall back to redirect if popup is blocked
      const isTopFrame = typeof window !== 'undefined' && window.self === window.top;
      if (code === 'auth/popup-blocked' && isTopFrame) {
        try {
          await signInWithRedirect(auth, googleProvider);
          return;
        } catch (redirectErr: unknown) {
          const redirectCode =
            typeof redirectErr === 'object' &&
            redirectErr !== null &&
            'code' in redirectErr
              ? String((redirectErr as { code: unknown }).code)
              : '';
          setErrorMsg(mapAuthError(redirectCode || code));
          return;
        }
      }

      setErrorMsg(mapAuthError(code));
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleEmailLogin = async (e: FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);

    const trimmedEmail = email.trim();
    if (!trimmedEmail || !trimmedEmail.includes('@')) {
      setErrorMsg('Please enter a valid administrator email address.');
      return;
    }
    if (!password || password.length < 6) {
      setErrorMsg('Please enter your administrator password (minimum 6 characters).');
      return;
    }

    setIsSubmitting(true);
    try {
      await signInWithEmailAndPassword(auth, trimmedEmail, password);
    } catch (err: unknown) {
      const code =
        typeof err === 'object' && err !== null && 'code' in err
          ? String((err as { code: unknown }).code)
          : '';
      setErrorMsg(mapAuthError(code));
    } finally {
      setIsSubmitting(false);
    }
  };

  if (rejectedAccount) {
    return (
      <div className="max-w-lg mx-auto px-4 py-14">
        <div className="bg-white border border-slate-200 rounded-xl p-8 text-center shadow-sm">
          <div className="w-12 h-12 rounded-full bg-red-50 text-red-600 flex items-center justify-center mx-auto mb-4">
            <ShieldAlert className="w-6 h-6" />
          </div>
          <h1 className="font-display text-2xl font-bold text-[#0B1F3A]">
            {t.unauthorizedTitle}
          </h1>
          <p className="text-sm text-slate-600 mt-2 leading-relaxed">
            {t.unauthorizedDesc}
          </p>
          <div className="mt-4 rounded-lg bg-slate-50 border border-slate-200 px-4 py-3 text-left text-xs text-slate-600 space-y-1">
            <p>
              <span className="font-semibold text-slate-800">Attempted email:</span>{' '}
              {rejectedAccount.email || 'Unknown'}
            </p>
            <p className="font-mono break-all">
              <span className="font-sans font-semibold text-slate-800">User UID:</span>{' '}
              {rejectedAccount.uid}
            </p>
          </div>
          <div className="mt-6 flex flex-col sm:flex-row items-center justify-center gap-3">
            <button
              type="button"
              onClick={onDismissRejected}
              className="w-full sm:w-auto inline-flex items-center justify-center gap-2 px-5 py-2.5 rounded-lg bg-[#0B1F3A] text-white text-sm font-semibold hover:bg-[#132E54] transition-colors cursor-pointer"
            >
              <ShieldCheck className="w-4 h-4 text-amber-400" />
              <span>{t.tryDifferentAccountBtn}</span>
            </button>
            <button
              type="button"
              onClick={onBackToPortal}
              className="w-full sm:w-auto inline-flex items-center justify-center gap-2 px-5 py-2.5 rounded-lg border border-slate-300 bg-white text-slate-700 text-sm font-semibold hover:bg-slate-50 transition-colors cursor-pointer"
            >
              <ArrowLeft className="w-4 h-4" />
              <span>{t.backToStudentPortal}</span>
            </button>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="max-w-md mx-auto px-4 py-12 sm:py-16">
      <div className="bg-white border border-slate-200 rounded-xl overflow-hidden shadow-sm">
        {/* Top Navy Accent Header */}
        <div className="bg-[#0B1F3A] text-white px-6 py-6 border-b-4 border-amber-500 flex items-center gap-4">
          <SchoolCrest sizeClass="w-12 h-12" alt={t.schoolName} />
          <div>
            <p className="text-xs font-semibold uppercase tracking-wider text-amber-400">
              {t.schoolShortName}
            </p>
            <h1 className="font-display text-lg font-bold text-white leading-snug">
              {t.adminLoginTitle}
            </h1>
          </div>
        </div>

        <div className="p-6 sm:p-8">
          <p className="text-sm text-slate-600 mb-5 leading-relaxed">
            {t.adminLoginSubtitle}
          </p>

          {/* Primary Google Sign-In */}
          <button
            type="button"
            onClick={handleGoogleLogin}
            disabled={isSubmitting}
            className="w-full inline-flex items-center justify-center gap-2.5 px-4 py-3 rounded-lg border-2 border-[#0B1F3A] bg-[#0B1F3A] hover:bg-[#132E54] disabled:opacity-70 text-white text-sm font-semibold transition-colors cursor-pointer"
          >
            {isSubmitting ? (
              <>
                <Loader2 className="w-4 h-4 animate-spin text-amber-400" />
                <span>{t.signingInBtn}</span>
              </>
            ) : (
              <>
                <svg className="w-4 h-4 shrink-0" viewBox="0 0 24 24" aria-hidden="true">
                  <path
                    fill="#4285F4"
                    d="M23.745 12.27c0-.7-.06-1.4-.19-2.07H12v4.51h6.6c-.29 1.52-1.14 2.82-2.4 3.68v3.05h3.88c2.27-2.09 3.665-5.17 3.665-9.17Z"
                  />
                  <path
                    fill="#34A853"
                    d="M12 24c3.24 0 5.95-1.08 7.93-2.91l-3.88-3.05c-1.08.72-2.45 1.16-4.05 1.16-3.12 0-5.77-2.11-6.72-4.96H1.29v3.14C3.26 21.3 7.31 24 12 24Z"
                  />
                  <path
                    fill="#FBBC05"
                    d="M5.28 14.24c-.24-.72-.38-1.49-.38-2.24s.14-1.52.38-2.24V6.62H1.29C.47 8.24 0 10.06 0 12s.47 3.76 1.29 5.38l3.99-3.14Z"
                  />
                  <path
                    fill="#EA4335"
                    d="M12 4.75c1.77 0 3.35.61 4.6 1.8l3.42-3.42C17.95 1.19 15.24 0 12 0 7.31 0 3.26 2.7 1.29 6.62l3.99 3.14c.95-2.85 3.6-4.96 6.72-4.96Z"
                  />
                </svg>
                <span>{t.googleSignInBtn}</span>
              </>
            )}
          </button>

          {errorMsg && (
            <div
              role="alert"
              className="mt-4 rounded-lg border border-red-200 bg-red-50 p-3 flex items-start gap-2.5 text-xs sm:text-sm text-red-800"
            >
              <AlertCircle className="w-4 h-4 text-red-600 shrink-0 mt-0.5" />
              <span>{errorMsg}</span>
            </div>
          )}

          <div className="my-5 flex items-center gap-3">
            <div className="h-px flex-1 bg-slate-200" />
            <span className="text-xs font-semibold text-slate-400">{t.orDivider}</span>
            <div className="h-px flex-1 bg-slate-200" />
          </div>

          <form onSubmit={handleEmailLogin} noValidate className="space-y-4">
            <div>
              <label
                htmlFor="admin-email"
                className="block text-sm font-semibold text-[#0B1F3A] mb-1.5"
              >
                {t.emailLabel}
              </label>
              <div className="relative">
                <Mail className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                <input
                  id="admin-email"
                  type="email"
                  autoComplete="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="admin@shantischool.edu.in"
                  className="w-full pl-10 pr-4 py-2.5 rounded-lg border border-slate-300 bg-white text-slate-900 text-sm focus:outline-none focus:ring-2 focus:ring-amber-500 focus:border-amber-500"
                />
              </div>
            </div>

            <div>
              <label
                htmlFor="admin-password"
                className="block text-sm font-semibold text-[#0B1F3A] mb-1.5"
              >
                {t.passwordLabel}
              </label>
              <div className="relative">
                <KeyRound className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                <input
                  id="admin-password"
                  type="password"
                  autoComplete="current-password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="••••••••"
                  className="w-full pl-10 pr-4 py-2.5 rounded-lg border border-slate-300 bg-white text-slate-900 text-sm focus:outline-none focus:ring-2 focus:ring-amber-500 focus:border-amber-500"
                />
              </div>
            </div>

            <button
              type="submit"
              disabled={isSubmitting}
              className="w-full inline-flex items-center justify-center gap-2 px-5 py-2.5 rounded-lg border border-slate-300 bg-white hover:bg-slate-50 disabled:opacity-70 text-[#0B1F3A] text-sm font-semibold transition-colors cursor-pointer"
            >
              {isSubmitting ? (
                <>
                  <Loader2 className="w-4 h-4 animate-spin text-amber-600" />
                  <span>{t.signingInBtn}</span>
                </>
              ) : (
                <>
                  <ShieldCheck className="w-4 h-4 text-amber-600" />
                  <span>{t.signInBtn}</span>
                </>
              )}
            </button>
          </form>

          <p className="mt-5 text-xs text-slate-500 leading-relaxed">{t.securityNotice}</p>

          <button
            type="button"
            onClick={onBackToPortal}
            className="mt-5 inline-flex items-center gap-1.5 text-xs font-semibold text-[#0B1F3A] hover:text-amber-700 cursor-pointer"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            <span>{t.backToStudentPortal}</span>
          </button>
        </div>
      </div>
    </div>
  );
}
