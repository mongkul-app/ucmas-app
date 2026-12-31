import { useState, type FormEvent } from 'react';
import { Navigate } from 'react-router-dom';
import { Calculator, User, Lock, Loader2, Eye, EyeOff, Send } from 'lucide-react';
import { useAuth, signInWithEmail, signInWithGoogle } from '../hooks/useAuth';
import { isSupabaseConfigured } from '../lib/supabaseClient';
import { toLoginEmail } from '../lib/loginId';

// Google sign-in isn't enabled in Supabase yet — flip this back to true once
// the Google provider is configured (Authentication -> Providers -> Google).
const SHOW_GOOGLE_LOGIN = false;

// Accounts are created by an admin (see the "Create Account" page), not by
// self-service sign-up — so this page only offers Sign In, plus a way to
// request an account over Telegram.
export default function Login() {
  const { session, loading } = useAuth();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  if (!isSupabaseConfigured) {
    // No Supabase env vars configured — accounts aren't available yet, just
    // continue straight into the local-only app instead of blocking anyone.
    return <Navigate to="/dashboard" replace />;
  }

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <Loader2 className="animate-spin text-brand-600" size={28} />
      </div>
    );
  }

  if (session) {
    return <Navigate to="/dashboard" replace />;
  }

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setError(null);
    setSubmitting(true);
    try {
      // Members type just their name; admins can still use a real email.
      await signInWithEmail(toLoginEmail(email), password);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Something went wrong. Please try again.');
    } finally {
      setSubmitting(false);
    }
  };

  const handleGoogle = async () => {
    setError(null);
    try {
      await signInWithGoogle();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Google sign-in failed.');
    }
  };

  return (
    <div className="min-h-screen flex flex-col items-center justify-center bg-slate-50 dark:bg-navy-950 px-4 py-8">
      <div className="w-full max-w-sm">
        <div className="flex flex-col items-center mb-6">
          <div className="h-12 w-12 rounded-2xl bg-brand-600 flex items-center justify-center mb-3">
            <Calculator size={26} className="text-white" />
          </div>
          <h1 className="text-xl font-extrabold text-slate-900 dark:text-white">UCMAS Trainer</h1>
          <p className="text-sm text-slate-500 dark:text-slate-400">Mental Math Practice</p>
        </div>

        <div className="card p-6">
          <h2 className="text-center font-bold text-slate-900 dark:text-white mb-5">Sign In</h2>

          {SHOW_GOOGLE_LOGIN && (
            <>
              <button
                onClick={handleGoogle}
                className="w-full flex items-center justify-center gap-2.5 rounded-xl border-2 border-slate-200 dark:border-navy-700 py-2.5 font-semibold text-sm text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-navy-700 transition-colors"
              >
                <GoogleIcon />
                Continue with Google
              </button>

              <div className="flex items-center gap-3 my-5">
                <div className="h-px bg-slate-200 dark:bg-navy-700 flex-1" />
                <span className="text-xs text-slate-400">or</span>
                <div className="h-px bg-slate-200 dark:bg-navy-700 flex-1" />
              </div>
            </>
          )}

          <form onSubmit={handleSubmit} className="space-y-3">
            <div className="relative">
              <User size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
              <input
                type="text"
                required
                autoCapitalize="none"
                autoCorrect="off"
                spellCheck={false}
                autoComplete="username"
                placeholder="Name or email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                className="w-full rounded-xl border border-slate-200 dark:border-navy-700 dark:bg-navy-800 pl-9 pr-3 py-2.5 text-sm"
              />
            </div>
            <div className="relative">
              <Lock size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
              <input
                type={showPassword ? 'text' : 'password'}
                required
                minLength={6}
                placeholder="Password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                className="w-full rounded-xl border border-slate-200 dark:border-navy-700 dark:bg-navy-800 pl-9 pr-10 py-2.5 text-sm"
              />
              <button
                type="button"
                onClick={() => setShowPassword((v) => !v)}
                className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600 dark:hover:text-slate-200"
                aria-label={showPassword ? 'Hide password' : 'Show password'}
                tabIndex={-1}
              >
                {showPassword ? <EyeOff size={16} /> : <Eye size={16} />}
              </button>
            </div>

            {error && <p className="text-xs text-rose-600 font-medium">{error}</p>}

            <button type="submit" disabled={submitting} className="btn-primary w-full mt-1">
              {submitting ? <Loader2 size={16} className="animate-spin" /> : 'Sign In'}
            </button>
          </form>

          <div className="flex items-center gap-3 my-5">
            <div className="h-px bg-slate-200 dark:bg-navy-700 flex-1" />
            <span className="text-xs text-slate-400">or</span>
            <div className="h-px bg-slate-200 dark:bg-navy-700 flex-1" />
          </div>

          <a
            href="https://t.me/kethsambo"
            target="_blank"
            rel="noopener noreferrer"
            className="w-full flex items-center justify-center gap-2.5 rounded-xl border-2 border-slate-200 dark:border-navy-700 py-2.5 font-semibold text-sm text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-navy-700 transition-colors"
          >
            <Send size={16} />
            Contact us on Telegram for an account
          </a>
        </div>
      </div>

      <p className="text-xs text-slate-400 mt-6">Copyright© Keth Sambo</p>
    </div>
  );
}

function GoogleIcon() {
  return (
    <svg width="18" height="18" viewBox="0 0 18 18">
      <path fill="#4285F4" d="M17.64 9.2c0-.64-.06-1.25-.16-1.84H9v3.48h4.84a4.14 4.14 0 0 1-1.8 2.72v2.26h2.9c1.7-1.57 2.7-3.88 2.7-6.62z" />
      <path fill="#34A853" d="M9 18c2.43 0 4.47-.8 5.96-2.18l-2.9-2.26c-.8.54-1.84.86-3.06.86-2.36 0-4.36-1.6-5.07-3.74H.9v2.33A9 9 0 0 0 9 18z" />
      <path fill="#FBBC05" d="M3.93 10.68A5.4 5.4 0 0 1 3.65 9c0-.58.1-1.15.28-1.68V4.99H.9A9 9 0 0 0 0 9c0 1.45.35 2.83.9 4.01l3.03-2.33z" />
      <path fill="#EA4335" d="M9 3.58c1.32 0 2.5.45 3.44 1.35l2.58-2.58C13.46.89 11.43 0 9 0A9 9 0 0 0 .9 4.99l3.03 2.33C4.64 5.18 6.64 3.58 9 3.58z" />
    </svg>
  );
}
