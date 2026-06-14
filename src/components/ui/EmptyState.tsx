'use client';

import { motion } from 'framer-motion';

interface EmptyStateProps {
  emoji?: string;
  title: string;
  description?: string;
  action?: { label: string; onClick: () => void };
}

export function EmptyState({ emoji = '📭', title, description, action }: EmptyStateProps) {
  return (
    <motion.div
      initial={{ opacity: 0, scale: 0.92 }}
      animate={{ opacity: 1, scale: 1 }}
      transition={{ type: 'spring', stiffness: 200, damping: 22 }}
      className="card flex flex-col items-center justify-center py-14 px-8 text-center"
    >
      <motion.div
        animate={{ y: [0, -8, 0] }}
        transition={{ duration: 3.5, repeat: Infinity, ease: 'easeInOut' }}
        className="text-5xl mb-4"
      >
        {emoji}
      </motion.div>

      <p className="text-lg font-bold mb-1.5" style={{ color: 'var(--text-primary)', fontFamily: 'var(--font-display)' }}>
        {title}
      </p>

      {description && (
        <p className="text-sm leading-relaxed mb-5" style={{ color: 'var(--text-muted)' }}>
          {description}
        </p>
      )}

      {action && (
        <motion.button
          whileTap={{ scale: 0.95 }}
          whileHover={{ scale: 1.03 }}
          onClick={action.onClick}
          className="btn btn-primary text-sm px-5 py-2.5"
        >
          {action.label}
        </motion.button>
      )}
    </motion.div>
  );
}
