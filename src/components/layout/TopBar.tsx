'use client';

import { ArrowLeft, Bell } from 'lucide-react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { motion } from 'framer-motion';

interface TopBarProps {
  title: string;
  subtitle?: string;
  showBack?: boolean;
  backHref?: string;
  rightElement?: React.ReactNode;
  notificationCount?: number;
  notificationHref?: string;
}

export function TopBar({
  title,
  subtitle,
  showBack = false,
  backHref,
  rightElement,
  notificationCount = 0,
  notificationHref,
}: TopBarProps) {
  const router = useRouter();

  const handleBack = () => {
    if (backHref) router.push(backHref);
    else router.back();
  };

  return (
    <header
      className="sticky top-0 z-30 safe-top"
      style={{
        background: 'rgba(10,15,30,0.85)',
        backdropFilter: 'blur(30px)',
        WebkitBackdropFilter: 'blur(30px)',
        borderBottom: '1px solid rgba(255,255,255,0.07)',
      }}
    >
      <div className="flex items-center px-4 h-14 gap-3">
        {/* Back button */}
        {showBack && (
          <motion.button
            whileTap={{ scale: 0.88 }}
            whileHover={{ scale: 1.05 }}
            onClick={handleBack}
            className="w-9 h-9 rounded-xl flex items-center justify-center flex-shrink-0"
            style={{
              background: 'rgba(255,255,255,0.06)',
              border: '1px solid rgba(255,255,255,0.1)',
            }}
          >
            <ArrowLeft size={18} style={{ color: 'var(--text-secondary)' }} />
          </motion.button>
        )}

        {/* Title */}
        <div className="flex-1 min-w-0">
          <h1
            className="font-bold truncate text-base leading-tight"
            style={{ fontFamily: 'var(--font-display)', color: 'var(--text-primary)' }}
          >
            {title}
          </h1>
          {subtitle && (
            <p className="text-xs truncate" style={{ color: 'var(--text-muted)' }}>
              {subtitle}
            </p>
          )}
        </div>

        {/* Right elements */}
        <div className="flex items-center gap-2 flex-shrink-0">
          {rightElement}
          {notificationHref && (
            <Link href={notificationHref}>
              <motion.div
                whileTap={{ scale: 0.88 }}
                whileHover={{ scale: 1.08 }}
                className="relative w-9 h-9 rounded-xl flex items-center justify-center"
                style={{
                  background: 'rgba(255,255,255,0.06)',
                  border: '1px solid rgba(255,255,255,0.1)',
                }}
              >
                <Bell size={18} style={{ color: 'var(--text-secondary)' }} />
                {notificationCount > 0 && (
                  <motion.span
                    initial={{ scale: 0 }}
                    animate={{ scale: 1 }}
                    transition={{ type: 'spring', stiffness: 400, damping: 15 }}
                    className="absolute -top-1.5 -right-1.5 min-w-[18px] h-[18px] rounded-full text-white text-xs font-black flex items-center justify-center px-1"
                    style={{
                      background: 'linear-gradient(135deg, #22c55e, #16a34a)',
                      boxShadow: '0 0 10px rgba(34,197,94,0.6)',
                    }}
                  >
                    {notificationCount > 9 ? '9+' : notificationCount}
                  </motion.span>
                )}
              </motion.div>
            </Link>
          )}
        </div>
      </div>
    </header>
  );
}
