'use client';

import { motion } from 'framer-motion';

interface ConfettiProps {
  active: boolean;
}

export function Confetti({ active }: ConfettiProps) {
  if (!active) return null;

  const colors = ['#f87171', '#60a5fa', '#34d399', '#fbbf24', '#c084fc', '#f472b6', '#22c55e', '#a855f7'];
  const particles = Array.from({ length: 80 });

  return (
    <div className="fixed inset-0 pointer-events-none z-50 overflow-hidden">
      {particles.map((_, i) => {
        // Spread starting positions across the width of screen
        const startX = Math.random() * 100; 
        const size = Math.random() * 8 + 4; 
        const color = colors[Math.floor(Math.random() * colors.length)];
        const delay = Math.random() * 0.3;
        const duration = Math.random() * 2.5 + 1.8;
        
        // Random shapes: squares, circles, triangles
        const isCircle = Math.random() > 0.5;

        return (
          <motion.div
            key={i}
            initial={{ 
              opacity: 1, 
              x: `${startX}vw`, 
              y: '-20px', 
              scale: 0.5, 
              rotate: 0 
            }}
            animate={{ 
              opacity: [1, 1, 0], 
              y: '105dvh', 
              x: `${startX + (Math.random() * 20 - 10)}vw`,
              scale: [0.5, 1.2, 0.3],
              rotate: Math.random() * 1080 - 540
            }}
            transition={{ 
              duration, 
              delay, 
              ease: 'easeOut'
            }}
            className="absolute"
            style={{
              width: size,
              height: size,
              background: color,
              borderRadius: isCircle ? '50%' : '2px',
              boxShadow: `0 0 10px ${color}40`,
            }}
          />
        );
      })}
    </div>
  );
}
