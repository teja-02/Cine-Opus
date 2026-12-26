import React, { useEffect, useState } from 'react';
import {
  onAuthStateChanged,
  signInWithEmailAndPassword,
  signInWithPopup,
  signOut,
  type User,
} from 'firebase/auth';
import { Film, Lock, LogIn } from 'lucide-react';
import { auth, googleProvider } from '../services/firebase';

interface AuthGateProps {
  children: (user: User, handleSignOut: () => Promise<void>) => React.ReactNode;
}

export function AuthGate({ children }: AuthGateProps) {
  const [user, setUser] = useState<User | null>(null);
  const [loading, setLoading] = useState(true);
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  // Optional extra client-side guard (real security is in Firestore Rules)
  const allowedEmail = import.meta.env.VITE_ALLOWED_EMAIL?.trim().toLowerCase();

  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, async (currentUser) => {
      if (
        currentUser &&
        allowedEmail &&
        currentUser.email?.toLowerCase() !== allowedEmail
      ) {
        await signOut(auth);
        setUser(null);
        setError('This account is not authorized to access Cine Opus.');
      } else {
        setUser(currentUser);
      }
      setLoading(false);
    });
    return () => unsubscribe();
  }, [allowedEmail]);

  const handleEmailLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setSubmitting(true);
    try {
      await signInWithEmailAndPassword(auth, email.trim(), password);
    } catch {
      setError('Invalid email or password.');
    } finally {
      setSubmitting(false);
    }
  };

  const handleGoogleLogin = async () => {
    setError('');
    setSubmitting(true);
    try {
      await signInWithPopup(auth, googleProvider);
    } catch {
      setError('Google sign-in failed or was cancelled.');
    } finally {
      setSubmitting(false);
    }
  };

  const handleSignOut = async () => {
    await signOut(auth);
  };

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-[#F8F9FA] dark:bg-[#121212] text-[#808080]">
        <div className="flex items-center gap-2 text-sm tracking-widest uppercase">
          <Film className="w-4 h-4 text-[#F5B400] animate-pulse" />
          <span>Cine Opus</span>
        </div>
      </div>
    );
  }

  if (!user) {
    return (
      <div className="min-h-screen flex items-center justify-center px-4 bg-[#F8F9FA] dark:bg-[#121212] transition-colors">
        <div className="w-full max-w-sm rounded-2xl border border-[#E0E0E0] dark:border-[#2C2C2E] bg-white dark:bg-[#1C1C1E] p-8 shadow-sm">
          {/* Header */}
          <div className="flex flex-col items-center text-center mb-7">
            <div className="w-11 h-11 rounded-full bg-[#F8F9FA] dark:bg-[#121212] border border-[#E0E0E0] dark:border-[#2C2C2E] flex items-center justify-center mb-4">
              <Lock className="w-5 h-5 text-[#F5B400]" />
            </div>
            <h1 className="text-lg font-semibold tracking-[0.22em] uppercase text-[#545454] dark:text-[#F5F5F5]">
              Cine Opus
            </h1>
            <p className="text-xs text-[#808080] mt-1">
              Private screening archive
            </p>
          </div>

          {error && (
            <div className="mb-4 rounded-lg border border-red-200 dark:border-red-900/50 bg-red-50 dark:bg-red-950/30 px-3 py-2 text-xs text-red-700 dark:text-red-300">
              {error}
            </div>
          )}

          {/* Email / Password Form */}
          <form onSubmit={handleEmailLogin} className="space-y-3">
            <div>
              <label className="block text-xs font-medium text-[#808080] mb-1">
                Email
              </label>
              <input
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="you@example.com"
                className="w-full rounded-lg border border-[#D4D4D4] dark:border-[#3A3A3C] bg-[#F8F9FA] dark:bg-[#121212] px-3 py-2 text-sm text-[#545454] dark:text-[#F5F5F5] focus:outline-none focus:border-[#F5B400]"
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-[#808080] mb-1">
                Password
              </label>
              <input
                type="password"
                required
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="••••••••"
                className="w-full rounded-lg border border-[#D4D4D4] dark:border-[#3A3A3C] bg-[#F8F9FA] dark:bg-[#121212] px-3 py-2 text-sm text-[#545454] dark:text-[#F5F5F5] focus:outline-none focus:border-[#F5B400]"
              />
            </div>

            <button
              type="submit"
              disabled={submitting}
              className="w-full mt-2 flex items-center justify-center gap-2 rounded-lg bg-[#545454] hover:bg-[#3F3F3F] dark:bg-[#F5F5F5] dark:hover:bg-[#E5E5E5] text-white dark:text-[#121212] py-2.5 text-sm font-medium transition-colors disabled:opacity-60"
            >
              <LogIn className="w-4 h-4" />
              <span>{submitting ? 'Signing in...' : 'Sign In'}</span>
            </button>
          </form>

          {/* Divider */}
          <div className="my-5 flex items-center gap-3">
            <div className="h-px flex-1 bg-[#E0E0E0] dark:bg-[#2C2C2E]" />
            <span className="text-[11px] uppercase tracking-wider text-[#808080]">
              or
            </span>
            <div className="h-px flex-1 bg-[#E0E0E0] dark:bg-[#2C2C2E]" />
          </div>

          {/* Google Sign-In */}
          <button
            type="button"
            onClick={handleGoogleLogin}
            disabled={submitting}
            className="w-full rounded-lg border border-[#D4D4D4] dark:border-[#3A3A3C] bg-transparent hover:bg-[#F8F9FA] dark:hover:bg-[#2C2C2E] py-2.5 text-sm font-medium text-[#545454] dark:text-[#F5F5F5] transition-colors disabled:opacity-60"
          >
            Continue with Google
          </button>
        </div>
      </div>
    );
  }

  return <>{children(user, handleSignOut)}</>;
}