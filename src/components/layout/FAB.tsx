'use client';

import { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Plus } from 'lucide-react';

interface FABProps {
  onClick: () => void;
  label?: string;
  icon?: React.ReactNode;
}

export function FAB({ onClick, label = 'Add Expense', icon }: FABProps) {
  const [scrolled, setScrolled] = useState(false);

  useEffect(() => {
    const handleScroll = () => {
      setScrolled(window.scrollY > 40);
    };
    window.addEventListener('scroll', handleScroll, { passive: true });
    return () => window.removeEventListener('scroll', handleScroll);
  }, []);

  return (
    <motion.button
      className="fixed bottom-[88px] right-5 z-40 flex items-center justify-center gap-1.5 h-14 rounded-full px-4 text-white font-bold cursor-pointer"
      style={{
        background: 'linear-gradient(135deg, #22c55e, #16a34a)',
        boxShadow: '0 8px 30px rgba(34,197,94,0.4)',
        border: '1px solid rgba(255,255,255,0.1)',
      }}
      onClick={onClick}
      whileHover={{ scale: 1.05, y: -2 }}
      whileTap={{ scale: 0.95 }}
      initial={{ scale: 0 }}
      animate={{ scale: 1 }}
      transition={{ type: 'spring', stiffness: 300, damping: 22 }}
      layout
      aria-label={label}
    >
      {icon || <Plus size={20} className="text-white" strokeWidth={2.5} />}
      <AnimatePresence>
        {!scrolled && (
          <motion.span
            initial={{ width: 0, opacity: 0 }}
            animate={{ width: 'auto', opacity: 1 }}
            exit={{ width: 0, opacity: 0 }}
            transition={{ duration: 0.2 }}
            className="overflow-hidden whitespace-nowrap text-xs tracking-wider uppercase font-black"
          >
            {label}
          </motion.span>
        )}
      </AnimatePresence>
    </motion.button>
  );
}
