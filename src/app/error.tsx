'use client';

import { useEffect } from 'react';
import { motion } from 'framer-motion';
import { AlertTriangle, RefreshCw, Home } from 'lucide-react';

export default function Error({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  useEffect(() => {
    // Log telemetry to console
    console.error('RoomSync Global Page Error Boundary caught:', error);
  }, [error]);

  return (
    <div
      className="min-h-dvh flex flex-col items-center justify-center p-6 overflow-hidden relative"
      style={{ background: 'var(--background)' }}
    >
      {/* Glow orb */}
      <div className="fixed inset-0 pointer-events-none overflow-hidden z-0">
        <motion.div
          animate={{ scale: [1, 1.15, 1], opacity: [0.15, 0.25, 0.15] }}
          transition={{ duration: 8, repeat: Infinity, ease: 'easeInOut' }}
          className="glow-orb w-80 h-80 top-1/4 left-1/2 -translate-x-1/2"
          style={{ background: 'radial-gradient(circle, rgba(239,68,68,0.45) 0%, transparent 70%)', filter: 'blur(50px)' }}
        />
      </div>

      <div className="relative z-10 w-full max-w-md space-y-6 text-center">
        {/* Animated warning sign */}
        <motion.div
          initial={{ scale: 0.8, opacity: 0 }}
          animate={{ scale: 1, opacity: 1 }}
          transition={{ type: 'spring', stiffness: 200, damping: 20 }}
          className="w-20 h-20 rounded-[28px] mx-auto flex items-center justify-center relative"
          style={{
            background: 'linear-gradient(135deg, rgba(239, 68, 68, 0.2), rgba(239, 68, 68, 0.05))',
            border: '1.5px solid rgba(239, 68, 68, 0.35)',
            boxShadow: '0 0 30px rgba(239,68,68,0.25)',
          }}
        >
          <AlertTriangle size={36} style={{ color: '#f87171' }} />
        </motion.div>

        <div className="space-y-2">
          <h1
            className="text-3xl font-black tracking-tight"
            style={{ fontFamily: 'var(--font-display)', color: 'white' }}
          >
            System Error
          </h1>
          <p className="text-sm leading-relaxed" style={{ color: 'var(--text-secondary)' }}>
            We encountered an unexpected error while rendering this page.
          </p>
        </div>

        {/* Glass card showing error snippet */}
        <motion.div
          initial={{ opacity: 0, y: 15 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.1 }}
          className="card p-4 text-left max-h-48 overflow-y-auto no-scrollbar"
          style={{
            background: 'rgba(239, 68, 68, 0.03)',
            borderColor: 'rgba(239, 68, 68, 0.15)',
          }}
        >
          <p className="text-xs font-bold uppercase tracking-wider mb-1" style={{ color: '#f87171' }}>
            Technical Info
          </p>
          <p className="text-xs font-mono break-all font-semibold" style={{ color: 'var(--text-muted)' }}>
            {error.message || 'Unknown runtime error'}
          </p>
          {error.digest && (
            <p className="text-[10px] font-mono mt-1.5" style={{ color: 'rgba(255,255,255,0.2)' }}>
              Digest: {error.digest}
            </p>
          )}
        </motion.div>

        {/* Actions */}
        <motion.div
          initial={{ opacity: 0, y: 15 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.15 }}
          className="grid grid-cols-2 gap-3"
        >
          <motion.button
            whileTap={{ scale: 0.95 }}
            onClick={() => reset()}
            className="btn btn-primary w-full flex items-center justify-center gap-2"
          >
            <RefreshCw size={16} />
            Try Again
          </motion.button>

          <motion.button
            whileTap={{ scale: 0.95 }}
            onClick={() => {
              if (typeof window !== 'undefined') {
                window.location.href = '/dashboard';
              }
            }}
            className="btn w-full flex items-center justify-center gap-2"
            style={{
              background: 'rgba(255, 255, 255, 0.05)',
              border: '1px solid rgba(255, 255, 255, 0.1)',
              color: 'white',
            }}
          >
            <Home size={16} />
            Dashboard
          </motion.button>
        </motion.div>
      </div>
    </div>
  );
}
