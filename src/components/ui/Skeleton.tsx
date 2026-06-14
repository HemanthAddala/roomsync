'use client';

import { motion } from 'framer-motion';

/* ── Single skeleton block ──────────────────────────────────── */
function Skel({ className }: { className?: string }) {
  return (
    <div
      className={`shimmer rounded-xl ${className || ''}`}
      style={{ background: 'rgba(255,255,255,0.06)' }}
    />
  );
}

/* ── List skeleton ──────────────────────────────────────────── */
export function SkeletonList({ count = 4 }: { count?: number }) {
  return (
    <div className="space-y-3">
      {Array.from({ length: count }).map((_, i) => (
        <motion.div
          key={i}
          initial={{ opacity: 0, y: 8 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: i * 0.07, duration: 0.3 }}
          className="card p-4 flex items-center gap-3"
        >
          <div className="w-11 h-11 rounded-2xl shimmer flex-shrink-0"
            style={{ background: 'rgba(255,255,255,0.07)' }} />
          <div className="flex-1 space-y-2">
            <Skel className="h-4 w-2/3" />
            <Skel className="h-3 w-1/2" />
          </div>
          <Skel className="w-12 h-4" />
        </motion.div>
      ))}
    </div>
  );
}

/* ── Dashboard hero skeleton ────────────────────────────────── */
export function SkeletonDashboard() {
  return (
    <div className="space-y-4">
      {/* Hero */}
      <div className="rounded-3xl p-6 shimmer" style={{ height: 140, background: 'rgba(255,255,255,0.05)' }} />
      {/* Grid */}
      <div className="grid grid-cols-3 gap-3">
        {[1, 2, 3].map(i => (
          <div key={i} className="card p-4" style={{ height: 80 }}>
            <Skel className="h-4 w-12 mx-auto mb-2" />
            <Skel className="h-6 w-8 mx-auto" />
          </div>
        ))}
      </div>
      {/* List */}
      <SkeletonList count={3} />
    </div>
  );
}

/* ── Card skeleton ──────────────────────────────────────────── */
export function SkeletonCard({ lines = 2 }: { lines?: number }) {
  return (
    <div className="card p-4 space-y-3">
      {Array.from({ length: lines }).map((_, i) => (
        <Skel key={i} className={`h-4 ${i === 0 ? 'w-3/4' : 'w-1/2'}`} />
      ))}
    </div>
  );
}
