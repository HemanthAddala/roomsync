'use client';

import { Suspense, useEffect, useState } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import { motion, AnimatePresence } from 'framer-motion';
import { useAuth } from '@/contexts/AuthContext';
import { Loader2, AlertCircle } from 'lucide-react';
import { toast } from 'sonner';

function SplashContent() {
  const { session, loading, signInWithGoogle } = useAuth();
  const router = useRouter();
  const searchParams = useSearchParams();
  const [splashDone, setSplashDone] = useState(false);
  const [signingIn, setSigningIn] = useState(false);
  const [authError, setAuthError] = useState(false);

  useEffect(() => {
    const timer = setTimeout(() => setSplashDone(true), 2200);
    return () => clearTimeout(timer);
  }, []);

  useEffect(() => {
    if (!loading && session) router.replace('/dashboard');
  }, [loading, session, router]);

  useEffect(() => {
    if (searchParams.get('auth_error') === 'true') {
      setAuthError(true);
      setSplashDone(true);
      toast.error('Sign in failed. Please try again.');
    }
  }, [searchParams]);

  const handleGoogleLogin = async () => {
    try {
      setSigningIn(true);
      setAuthError(false);
      await signInWithGoogle();
    } catch (err) {
      setSigningIn(false);
      toast.error(err instanceof Error ? err.message : 'Sign in failed');
    }
  };

  return (
    <div
      className="min-h-dvh flex flex-col items-center justify-center overflow-hidden relative"
      style={{ background: 'var(--background)' }}
    >
      {/* Animated background orbs */}
      <div className="fixed inset-0 overflow-hidden pointer-events-none">
        <motion.div
          animate={{ scale: [1, 1.2, 1], opacity: [0.15, 0.3, 0.15] }}
          transition={{ duration: 8, repeat: Infinity, ease: 'easeInOut' }}
          className="absolute -top-32 -right-32 w-96 h-96 rounded-full"
          style={{ background: 'radial-gradient(circle, rgba(34,197,94,0.5) 0%, transparent 70%)', filter: 'blur(60px)' }}
        />
        <motion.div
          animate={{ scale: [1, 1.15, 1], opacity: [0.1, 0.2, 0.1] }}
          transition={{ duration: 10, repeat: Infinity, ease: 'easeInOut', delay: 3 }}
          className="absolute -bottom-32 -left-32 w-96 h-96 rounded-full"
          style={{ background: 'radial-gradient(circle, rgba(99,102,241,0.5) 0%, transparent 70%)', filter: 'blur(60px)' }}
        />
        <motion.div
          animate={{ scale: [1, 1.3, 1], opacity: [0.05, 0.12, 0.05] }}
          transition={{ duration: 12, repeat: Infinity, ease: 'easeInOut', delay: 5 }}
          className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-64 h-64 rounded-full"
          style={{ background: 'radial-gradient(circle, rgba(168,85,247,0.4) 0%, transparent 70%)', filter: 'blur(40px)' }}
        />
      </div>

      <AnimatePresence mode="wait">
        {!splashDone ? (
          /* ── Splash Screen ──────────────────────────────────── */
          <motion.div
            key="splash"
            initial={{ opacity: 0, scale: 0.85 }}
            animate={{ opacity: 1, scale: 1 }}
            exit={{ opacity: 0, scale: 1.1, y: -20 }}
            transition={{ duration: 0.6, ease: [0.22, 1, 0.36, 1] }}
            className="flex flex-col items-center gap-8 relative z-10"
          >
            {/* Logo */}
            <motion.div
              initial={{ y: 30, opacity: 0 }}
              animate={{ y: 0, opacity: 1 }}
              transition={{ delay: 0.2, type: 'spring', stiffness: 200, damping: 22 }}
              className="relative"
            >
              <motion.div
                className="w-28 h-28 rounded-[32px] flex items-center justify-center relative"
                style={{ background: 'linear-gradient(135deg, #22c55e, #16a34a)' }}
                animate={{
                  boxShadow: [
                    '0 8px 30px rgba(34,197,94,0.4)',
                    '0 16px 60px rgba(34,197,94,0.7)',
                    '0 8px 30px rgba(34,197,94,0.4)',
                  ],
                }}
                transition={{ duration: 2, repeat: Infinity, ease: 'easeInOut' }}
              >
                <span className="text-6xl">🏠</span>
              </motion.div>
              {/* Pulse rings */}
              {[1, 2, 3].map(i => (
                <motion.div
                  key={i}
                  className="absolute inset-0 rounded-[32px]"
                  style={{ border: '2px solid rgba(34,197,94,0.4)' }}
                  initial={{ scale: 1, opacity: 0.6 }}
                  animate={{ scale: 1.6 + i * 0.4, opacity: 0 }}
                  transition={{ duration: 2, repeat: Infinity, delay: i * 0.5, ease: 'easeOut' }}
                />
              ))}
            </motion.div>

            {/* App name */}
            <motion.div
              initial={{ y: 20, opacity: 0 }}
              animate={{ y: 0, opacity: 1 }}
              transition={{ delay: 0.5, duration: 0.6 }}
              className="text-center"
            >
              <h1
                className="text-5xl font-black tracking-tight"
                style={{ fontFamily: 'var(--font-display)', color: 'white' }}
              >
                Room<span className="gradient-text">Sync</span>
              </h1>
              <motion.p
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                transition={{ delay: 1 }}
                className="mt-2 text-base font-medium"
                style={{ color: 'rgba(255,255,255,0.5)' }}
              >
                Pay Equally. Settle Fairly.
              </motion.p>
            </motion.div>

            {/* Loading dots */}
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              transition={{ delay: 1.2 }}
              className="flex gap-1.5"
            >
              {[0, 1, 2].map(i => (
                <motion.div
                  key={i}
                  className="w-2 h-2 rounded-full"
                  style={{ background: '#22c55e' }}
                  animate={{ scale: [1, 1.6, 1], opacity: [0.4, 1, 0.4] }}
                  transition={{ duration: 0.9, repeat: Infinity, delay: i * 0.2 }}
                />
              ))}
            </motion.div>
          </motion.div>
        ) : (
          /* ── Login Screen ───────────────────────────────────── */
          <motion.div
            key="login"
            initial={{ opacity: 0, y: 40 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.6, ease: [0.22, 1, 0.36, 1] }}
            className="w-full max-w-sm mx-auto px-6 flex flex-col items-center gap-8 relative z-10"
          >
            {/* Logo small */}
            <motion.div
              initial={{ scale: 0.7, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              transition={{ delay: 0.1, type: 'spring', stiffness: 300, damping: 22 }}
              className="text-center"
            >
              <div
                className="w-20 h-20 rounded-[24px] flex items-center justify-center mx-auto mb-4"
                style={{
                  background: 'linear-gradient(135deg, #22c55e, #16a34a)',
                  boxShadow: '0 0 40px rgba(34,197,94,0.4)',
                }}
              >
                <span className="text-4xl">🏠</span>
              </div>
              <h1 className="text-3xl font-black tracking-tight" style={{ fontFamily: 'var(--font-display)', color: 'white' }}>
                Room<span className="gradient-text">Sync</span>
              </h1>
              <p className="mt-1 text-sm font-medium" style={{ color: 'rgba(255,255,255,0.45)' }}>
                Pay Equally. Settle Fairly.
              </p>
            </motion.div>

            {/* Hero text */}
            <motion.div
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.2 }}
              className="text-center"
            >
              <h2 className="text-2xl font-bold leading-tight" style={{ color: 'white' }}>
                Split bills with your{' '}
                <span className="gradient-text">roommates</span>{' '}
                effortlessly
              </h2>
              <p className="text-sm mt-3 leading-relaxed" style={{ color: 'rgba(255,255,255,0.5)' }}>
                Track expenses, manage tasks, and settle up — all in one place.
                Learn it in 30 seconds.
              </p>
            </motion.div>

            {/* Feature highlights */}
            <motion.div
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.3 }}
              className="grid grid-cols-3 gap-3 w-full"
            >
              {[
                { emoji: '💸', label: 'Split Bills',  color: 'rgba(34,197,94,0.15)',  border: 'rgba(34,197,94,0.25)'  },
                { emoji: '✅', label: 'Task Mgmt',   color: 'rgba(168,85,247,0.15)', border: 'rgba(168,85,247,0.25)' },
                { emoji: '🤝', label: 'Settle Up',   color: 'rgba(99,102,241,0.15)', border: 'rgba(99,102,241,0.25)' },
              ].map(item => (
                <motion.div
                  key={item.label}
                  whileHover={{ scale: 1.05, y: -2 }}
                  whileTap={{ scale: 0.97 }}
                  className="flex flex-col items-center gap-2 p-3 rounded-2xl"
                  style={{ background: item.color, border: `1px solid ${item.border}` }}
                >
                  <span className="text-2xl">{item.emoji}</span>
                  <span className="text-xs font-semibold text-center" style={{ color: 'rgba(255,255,255,0.7)' }}>
                    {item.label}
                  </span>
                </motion.div>
              ))}
            </motion.div>

            {/* Google Login */}
            <motion.div
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.4 }}
              className="w-full space-y-3"
            >
              <motion.button
                whileTap={{ scale: 0.97 }}
                whileHover={{ scale: 1.01 }}
                onClick={handleGoogleLogin}
                disabled={signingIn}
                className="w-full flex items-center justify-center gap-3 rounded-2xl px-6 py-4 font-bold text-base transition-all duration-200 disabled:opacity-60 disabled:cursor-not-allowed"
                style={{
                  background: 'rgba(255,255,255,0.08)',
                  border: '1.5px solid rgba(255,255,255,0.15)',
                  color: 'white',
                  backdropFilter: 'blur(10px)',
                }}
              >
                {signingIn ? (
                  <Loader2 className="w-5 h-5 animate-spin" style={{ color: '#4ade80' }} />
                ) : (
                  <svg className="w-5 h-5" viewBox="0 0 24 24">
                    <path fill="#4285F4" d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z"/>
                    <path fill="#34A853" d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z"/>
                    <path fill="#FBBC05" d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l2.85-2.22.81-.62z"/>
                    <path fill="#EA4335" d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z"/>
                  </svg>
                )}
                {signingIn ? 'Signing in...' : 'Continue with Google'}
              </motion.button>

              {authError && (
                <motion.div
                  initial={{ opacity: 0, y: 8 }}
                  animate={{ opacity: 1, y: 0 }}
                  className="flex items-center gap-2 p-3 rounded-xl"
                  style={{ background: 'rgba(239,68,68,0.1)', border: '1px solid rgba(239,68,68,0.2)' }}
                >
                  <AlertCircle className="w-4 h-4 flex-shrink-0" style={{ color: '#f87171' }} />
                  <p className="text-xs font-medium" style={{ color: '#f87171' }}>
                    Sign in failed. Make sure Google OAuth is enabled in Supabase.
                  </p>
                </motion.div>
              )}

              <p className="text-center text-xs" style={{ color: 'rgba(255,255,255,0.3)' }}>
                By continuing, you agree to our Terms of Service
              </p>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}

export default function SplashPage() {
  return (
    <Suspense
      fallback={
        <div
          className="min-h-dvh flex items-center justify-center"
          style={{ background: 'var(--background)' }}
        >
          <div className="w-8 h-8 rounded-full border-2 border-t-transparent animate-spin"
            style={{ borderColor: 'rgba(34,197,94,0.6)', borderTopColor: 'transparent' }} />
        </div>
      }
    >
      <SplashContent />
    </Suspense>
  );
}
