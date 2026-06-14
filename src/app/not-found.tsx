'use client';

import { motion } from 'framer-motion';
import { HelpCircle, ArrowLeft } from 'lucide-react';
import Link from 'next/link';

export const dynamic = 'force-dynamic';

export default function NotFound() {
  return (
    <div
      className="min-h-dvh flex flex-col items-center justify-center p-6 overflow-hidden relative"
      style={{ background: 'var(--background)' }}
    >
      {/* Glow orb */}
      <div className="fixed inset-0 pointer-events-none overflow-hidden z-0">
        <motion.div
          animate={{ scale: [1, 1.2, 1], opacity: [0.15, 0.25, 0.15] }}
          transition={{ duration: 8, repeat: Infinity, ease: 'easeInOut' }}
          className="glow-orb w-80 h-80 top-1/4 left-1/2 -translate-x-1/2"
          style={{ background: 'radial-gradient(circle, rgba(99,102,241,0.4) 0%, transparent 70%)', filter: 'blur(50px)' }}
        />
      </div>

      <div className="relative z-10 w-full max-w-sm space-y-6 text-center">
        {/* Animated icon */}
        <motion.div
          initial={{ scale: 0.8, opacity: 0 }}
          animate={{ scale: 1, opacity: 1 }}
          transition={{ type: 'spring', stiffness: 200, damping: 20 }}
          className="w-20 h-20 rounded-[28px] mx-auto flex items-center justify-center relative"
          style={{
            background: 'linear-gradient(135deg, rgba(99,102,241,0.2), rgba(99,102,241,0.05))',
            border: '1.5px solid rgba(99,102,241,0.3)',
            boxShadow: '0 0 30px rgba(99,102,241,0.25)',
          }}
        >
          <HelpCircle size={36} style={{ color: '#818cf8' }} />
        </motion.div>

        <div className="space-y-2">
          <h1
            className="text-4xl font-black tracking-tight"
            style={{ fontFamily: 'var(--font-display)', color: 'white' }}
          >
            404
          </h1>
          <h2 className="text-xl font-bold" style={{ color: 'var(--text-primary)' }}>
            Page Not Found
          </h2>
          <p className="text-xs leading-relaxed" style={{ color: 'var(--text-secondary)' }}>
            The path you are trying to access does not exist or has been moved.
          </p>
        </div>

        {/* Action */}
        <motion.div
          initial={{ opacity: 0, y: 15 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.15 }}
        >
          <Link href="/dashboard" className="w-full">
            <motion.button
              whileTap={{ scale: 0.95 }}
              className="btn btn-primary w-full flex items-center justify-center gap-2"
            >
              <ArrowLeft size={16} />
              Back to Safety
            </motion.button>
          </Link>
        </motion.div>
      </div>
    </div>
  );
}
