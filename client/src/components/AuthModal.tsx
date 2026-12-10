import { useState } from 'react';
import { Loader2, ShieldCheck, X } from 'lucide-react';
import { isFirebaseConfigured, signInWithGoogle } from '../services/firebase';
import { BrieflyLogo } from './Navbar';

interface AuthModalProps {
  open: boolean;
  onClose: () => void;
}

function mapFirebaseError(err: unknown): string {
  const code =
    err && typeof err === 'object' && 'code' in err ? String(err.code) : '';

  if (code === 'auth/popup-closed-by-user') {
    return 'Sign-in was cancelled. Click "Continue with Google" to try again.';
  }
  if (code === 'auth/popup-blocked') {
    return 'Pop-up was blocked by your browser. Please allow pop-ups and try again.';
  }
  if (code === 'auth/operation-not-allowed') {
    return 'Google Sign-In is not enabled yet in Firebase Console (Authentication → Sign-in method → Google).';
  }
  if (code === 'auth/unauthorized-domain') {
    return 'This domain is not authorized in Firebase Console (Authentication → Settings → Authorized domains).';
  }
  return err instanceof Error ? err.message : 'Unable to sign in with Google.';
}

export function AuthModal({ open, onClose }: AuthModalProps) {
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  if (!open) return null;

  async function handleGoogleLogin() {
    setLoading(true);
    setError(null);
    try {
      await signInWithGoogle();
      onClose();
    } catch (err) {
      setError(mapFirebaseError(err));
    } finally {
      setLoading(false);
    }
  }

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="auth-modal-title"
      className="fixed inset-0 z-50 flex items-center justify-center bg-[#0B1020]/75 p-4 backdrop-blur-md"
    >
      <div className="relative w-full max-w-md overflow-hidden rounded-3xl border border-white/15 bg-[#171B3A] p-7 text-white shadow-2xl shadow-black/50">
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -right-16 -top-16 h-48 w-48 rounded-full bg-[#7965FF]/25 blur-3xl"
        />

        <div className="relative flex items-center justify-between">
          <BrieflyLogo />
          <button
            type="button"
            onClick={onClose}
            aria-label="Close sign in portal"
            className="rounded-xl p-2 text-[#8991A8] transition-colors hover:bg-white/10 hover:text-white cursor-pointer"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="relative mt-6">
          <h2 id="auth-modal-title" className="font-heading text-2xl font-extrabold">
            Sign in to Briefly
          </h2>
          <p className="mt-2 text-sm leading-relaxed text-[#B6A9FF]/85">
            Continue with your Google account to personalize your workspace.
          </p>
        </div>

        {error && (
          <div
            role="alert"
            className="mt-4 rounded-xl border border-red-400/30 bg-red-500/10 px-4 py-3 text-xs leading-relaxed text-red-200"
          >
            {error}
          </div>
        )}

        <div className="mt-6">
          <button
            type="button"
            disabled={loading || !isFirebaseConfigured}
            onClick={handleGoogleLogin}
            className="flex w-full items-center justify-center gap-3 rounded-2xl border border-white/15 bg-white px-5 py-3.5 text-sm font-semibold text-[#0B1020] shadow-lg transition-all hover:bg-[#F6F7FC] disabled:cursor-not-allowed disabled:opacity-60 cursor-pointer"
          >
            {loading ? (
              <>
                <Loader2 className="h-4 w-4 animate-spin text-[#7965FF]" />
                <span>Connecting to Google...</span>
              </>
            ) : (
              <>
                <svg width="18" height="18" viewBox="0 0 24 24" aria-hidden="true">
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
                <span>Continue with Google</span>
              </>
            )}
          </button>
        </div>

        <p className="mt-5 flex items-center justify-center gap-1.5 text-xs text-[#8991A8]">
          <ShieldCheck className="h-3.5 w-3.5 text-[#55D6E8]" />
          <span>Secured by Firebase Authentication</span>
        </p>
      </div>
    </div>
  );
}
