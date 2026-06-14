'use client';

import Link from 'next/link';
import { usePathname, useParams } from 'next/navigation';
import { Home, Receipt, CheckSquare, User } from 'lucide-react';
import { motion } from 'framer-motion';

const tabs = [
  { label: 'Home',     icon: Home,        id: 'home' },
  { label: 'Expenses', icon: Receipt,     id: 'expenses' },
  { label: 'Tasks',    icon: CheckSquare, id: 'tasks' },
  { label: 'Profile',  icon: User,        id: 'profile' },
];

export function BottomNav() {
  const pathname = usePathname();
  const params = useParams();
  const roomId = params?.id as string | undefined;

  // Show on room pages, dashboard, profile, notifications
  const isVisible =
    !!roomId ||
    pathname === '/dashboard' ||
    pathname === '/profile' ||
    pathname === '/notifications';

  if (!isVisible) return null;

  const getHref = (id: string) => {
    switch (id) {
      case 'home':     return roomId ? `/room/${roomId}` : '/dashboard';
      case 'expenses': return roomId ? `/room/${roomId}/expenses` : '/dashboard';
      case 'tasks':    return roomId ? `/room/${roomId}/tasks`    : '/dashboard';
      case 'profile':  return '/profile';
      default:         return '/dashboard';
    }
  };

  const isActive = (id: string) => {
    switch (id) {
      case 'home':
        return pathname === '/dashboard' ||
               (!!roomId && (pathname === `/room/${roomId}` || pathname === `/room/${roomId}/settings` || pathname.includes('/join-requests') || pathname.includes('/balances')));
      case 'expenses':
        return !!roomId && pathname === `/room/${roomId}/expenses`;
      case 'tasks':
        return !!roomId && pathname === `/room/${roomId}/tasks`;
      case 'profile':
        return pathname === '/profile';
      default:
        return false;
    }
  };

  return (
    <nav className="bottom-nav">
      <div className="flex items-center justify-around h-[68px] px-3">
        {tabs.map(tab => {
          const href = getHref(tab.id);
          const active = isActive(tab.id);

          return (
            <Link
              key={tab.id}
              href={href}
              className="flex flex-col items-center gap-1 py-2 px-3 rounded-2xl transition-all duration-200 min-w-[60px] relative"
            >
              {/* Active background pill */}
              {active && (
                <motion.div
                  layoutId="nav-active-bg"
                  className="absolute inset-0 rounded-2xl"
                  style={{
                    background: 'linear-gradient(135deg, rgba(34,197,94,0.18), rgba(34,197,94,0.08))',
                    border: '1px solid rgba(34,197,94,0.25)',
                  }}
                  transition={{ type: 'spring', stiffness: 350, damping: 35 }}
                />
              )}

              {/* Icon */}
              <div className="relative z-10">
                <tab.icon
                  size={22}
                  strokeWidth={active ? 2.5 : 1.7}
                  style={{ color: active ? '#4ade80' : 'var(--text-muted)', transition: 'all 0.2s' }}
                />
                {/* Active glow dot */}
                {active && (
                  <motion.div
                    layoutId="nav-glow-dot"
                    className="absolute -bottom-1 left-1/2 -translate-x-1/2 w-1 h-1 rounded-full"
                    style={{ background: '#4ade80', boxShadow: '0 0 6px #4ade80' }}
                  />
                )}
              </div>

              {/* Label */}
              <span
                className="text-xs font-semibold relative z-10 transition-all duration-200"
                style={{ color: active ? '#4ade80' : 'var(--text-muted)' }}
              >
                {tab.label}
              </span>
            </Link>
          );
        })}
      </div>
    </nav>
  );
}
