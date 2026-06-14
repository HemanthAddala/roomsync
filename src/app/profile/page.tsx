'use client';

import { useAuth } from '@/contexts/AuthContext';
import { useUserRooms } from '@/hooks/useRoom';
import { TopBar } from '@/components/layout/TopBar';
import { BottomNav } from '@/components/layout/BottomNav';
import { Avatar } from '@/components/ui/Avatar';
import { FadeIn, StaggerContainer, StaggerItem } from '@/components/ui/Animations';
import { LogOut, ChevronRight, Home, Info, ShieldCheck, Users } from 'lucide-react';
import Link from 'next/link';
import { motion } from 'framer-motion';
import { formatDate } from '@/lib/utils';

export default function ProfilePage() {
  const { user, signOut } = useAuth();
  const { rooms } = useUserRooms(user?.id || null);

  const adminRooms = rooms.filter(r => r.admin_id === user?.id);

  return (
    <div className="min-h-dvh" style={{ background: 'var(--background)' }}>
      {/* Ambient orbs */}
      <div className="fixed inset-0 pointer-events-none overflow-hidden z-0">
        <div className="glow-orb w-72 h-72 -top-24 -left-24 opacity-20"
          style={{ background: 'radial-gradient(circle, rgba(99,102,241,0.5) 0%, transparent 70%)' }} />
        <div className="glow-orb w-56 h-56 bottom-20 -right-16 opacity-15"
          style={{ background: 'radial-gradient(circle, rgba(34,197,94,0.5) 0%, transparent 70%)' }} />
      </div>

      <div className="relative z-10">
        <TopBar title="Profile" />

        <div className="page-content px-4 py-5 space-y-5">
          {/* Profile card */}
          <FadeIn>
            <div className="hero-gradient rounded-3xl p-6">
              <div className="flex items-center gap-4">
                <motion.div
                  whileHover={{ scale: 1.05, rotate: 3 }}
                  className="relative flex-shrink-0"
                >
                  <Avatar src={user?.avatar} name={user?.name || 'U'} size="xl" />
                  <div
                    className="absolute -bottom-1 -right-1 w-6 h-6 rounded-full flex items-center justify-center"
                    style={{
                      background: 'linear-gradient(135deg, #22c55e, #16a34a)',
                      boxShadow: '0 0 10px rgba(34,197,94,0.6)',
                    }}
                  >
                    <div className="w-2 h-2 bg-white rounded-full" />
                  </div>
                </motion.div>
                <div className="flex-1 min-w-0">
                  <h2 className="text-xl font-black truncate" style={{ color: 'white', fontFamily: 'var(--font-display)' }}>
                    {user?.name}
                  </h2>
                  <p className="text-sm truncate mt-0.5" style={{ color: 'rgba(255,255,255,0.6)' }}>
                    {user?.email}
                  </p>
                  <p className="text-xs mt-1.5" style={{ color: 'rgba(255,255,255,0.4)' }}>
                    Member since {user?.created_at ? formatDate(user.created_at) : '—'}
                  </p>
                </div>
              </div>
            </div>
          </FadeIn>

          {/* Stats */}
          <FadeIn delay={0.1}>
            <div className="grid grid-cols-3 gap-3">
              {[
                { label: 'Rooms', value: rooms.length, color: '#4ade80', icon: Home },
                { label: 'Managed', value: adminRooms.length, color: '#818cf8', icon: ShieldCheck },
                { label: 'Members', value: rooms.reduce((a, r) => a + r.member_count, 0), color: '#fb923c', icon: Users },
              ].map(({ label, value, color, icon: Icon }) => (
                <motion.div
                  key={label}
                  whileTap={{ scale: 0.96 }}
                  className="card p-4 text-center"
                >
                  <Icon size={16} className="mx-auto mb-2" style={{ color }} />
                  <p className="text-2xl font-black" style={{ color: 'var(--text-primary)', fontFamily: 'var(--font-display)' }}>
                    {value}
                  </p>
                  <p className="text-xs mt-0.5" style={{ color: 'var(--text-muted)' }}>{label}</p>
                </motion.div>
              ))}
            </div>
          </FadeIn>

          {/* My Rooms */}
          {rooms.length > 0 && (
            <FadeIn delay={0.2}>
              <h2 className="text-base font-bold mb-3" style={{ fontFamily: 'var(--font-display)', color: 'var(--text-primary)' }}>
                My Rooms
              </h2>
              <StaggerContainer>
                <div className="space-y-2">
                  {rooms.map((room, i) => {
                    const gradients = [
                      'linear-gradient(135deg, #22c55e, #16a34a)',
                      'linear-gradient(135deg, #6366f1, #4f46e5)',
                      'linear-gradient(135deg, #f59e0b, #d97706)',
                      'linear-gradient(135deg, #ec4899, #db2777)',
                      'linear-gradient(135deg, #14b8a6, #0d9488)',
                    ];
                    return (
                      <StaggerItem key={room.id}>
                        <Link href={`/room/${room.id}`}>
                          <motion.div
                            whileTap={{ scale: 0.97 }}
                            whileHover={{ x: 4 }}
                            className="card p-4 flex items-center gap-3"
                          >
                            <div
                              className="w-10 h-10 rounded-2xl flex items-center justify-center text-lg flex-shrink-0"
                              style={{ background: gradients[i % gradients.length] }}
                            >
                              🏠
                            </div>
                            <div className="flex-1 min-w-0">
                              <p className="font-semibold truncate" style={{ color: 'var(--text-primary)' }}>
                                {room.name}
                              </p>
                              <p className="text-xs" style={{ color: 'var(--text-muted)' }}>
                                {room.member_count}/{room.max_members} members ·{' '}
                                <span style={{ color: room.admin_id === user?.id ? '#4ade80' : 'var(--text-muted)' }}>
                                  {room.admin_id === user?.id ? 'Admin' : 'Member'}
                                </span>
                              </p>
                            </div>
                            <ChevronRight size={16} style={{ color: 'var(--text-muted)' }} />
                          </motion.div>
                        </Link>
                      </StaggerItem>
                    );
                  })}
                </div>
              </StaggerContainer>
            </FadeIn>
          )}

          {/* About */}
          <FadeIn delay={0.3}>
            <div className="card p-4 flex items-center gap-3">
              <div
                className="w-10 h-10 rounded-2xl flex items-center justify-center"
                style={{ background: 'rgba(99,102,241,0.12)', border: '1px solid rgba(99,102,241,0.2)' }}
              >
                <Info size={18} style={{ color: '#818cf8' }} />
              </div>
              <div>
                <p className="font-semibold" style={{ color: 'var(--text-primary)' }}>RoomSync</p>
                <p className="text-xs" style={{ color: 'var(--text-muted)' }}>Pay Equally. Settle Fairly. v1.0.0</p>
              </div>
            </div>
          </FadeIn>

          {/* Sign out */}
          <FadeIn delay={0.4}>
            <motion.button
              whileTap={{ scale: 0.97 }}
              whileHover={{ scale: 1.01 }}
              onClick={signOut}
              className="card w-full p-4 flex items-center gap-3"
              style={{ border: '1px solid rgba(239,68,68,0.2)', background: 'rgba(239,68,68,0.05)' }}
            >
              <div
                className="w-10 h-10 rounded-2xl flex items-center justify-center"
                style={{ background: 'rgba(239,68,68,0.1)', border: '1px solid rgba(239,68,68,0.2)' }}
              >
                <LogOut size={18} style={{ color: '#f87171' }} />
              </div>
              <p className="font-semibold flex-1 text-left" style={{ color: '#f87171' }}>
                Sign Out
              </p>
            </motion.button>
          </FadeIn>
        </div>
      </div>

      <BottomNav />
    </div>
  );
}
