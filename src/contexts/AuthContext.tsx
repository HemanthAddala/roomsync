'use client';

import React, { createContext, useContext, useEffect, useState } from 'react';
import { Session, User as SupabaseUser } from '@supabase/supabase-js';
import { createClient } from '@/lib/supabase/client';
import type { User } from '@/types';

interface AuthContextType {
  session: Session | null;
  supabaseUser: SupabaseUser | null;
  user: User | null;
  loading: boolean;
  signInWithGoogle: () => Promise<void>;
  signOut: () => Promise<void>;
  refreshUser: () => Promise<void>;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [session, setSession] = useState<Session | null>(null);
  const [supabaseUser, setSupabaseUser] = useState<SupabaseUser | null>(null);
  const [user, setUser] = useState<User | null>(null);
  const [loading, setLoading] = useState(true);
  const supabase = createClient();

  /**
   * Fetch user profile from public.users table.
   * If not found (trigger may have a race condition), upsert it from the auth user metadata.
   */
  const fetchUserProfile = async (supabaseAuthUser: SupabaseUser) => {
    const userId = supabaseAuthUser.id;

    try {
      // Try fetching existing profile
      const { data: existing, error: fetchError } = await supabase
        .from('users')
        .select('*')
        .eq('id', userId)
        .single();

      if (existing) {
        setUser(existing);
        return;
      }

      // Profile not found (trigger race condition or first sign-in) — create it
      const name =
        supabaseAuthUser.user_metadata?.full_name ||
        supabaseAuthUser.user_metadata?.name ||
        supabaseAuthUser.email?.split('@')[0] ||
        'User';

      const avatar = supabaseAuthUser.user_metadata?.avatar_url || null;
      const email = supabaseAuthUser.email || '';

      const { data: created, error: insertError } = await supabase
        .from('users')
        .upsert(
          { id: userId, name, email, avatar },
          { onConflict: 'id' }
        )
        .select()
        .single();

      if (created) {
        setUser(created);
      } else {
        // Fallback: set user from auth metadata even if DB insert failed
        setUser({
          id: userId,
          name,
          email,
          avatar,
          created_at: new Date().toISOString(),
          updated_at: new Date().toISOString(),
        });
        if (insertError) {
          console.error('RoomSync: could not upsert user profile:', insertError.message);
        }
      }
    } catch (err) {
      console.error('RoomSync: Error fetching or upserting user profile:', err);
      // Fallback
      setUser({
        id: userId,
        name: supabaseAuthUser.user_metadata?.full_name || supabaseAuthUser.email?.split('@')[0] || 'User',
        email: supabaseAuthUser.email || '',
        avatar: supabaseAuthUser.user_metadata?.avatar_url || null,
        created_at: new Date().toISOString(),
        updated_at: new Date().toISOString(),
      });
    }
  };

  const refreshUser = async () => {
    if (supabaseUser) {
      await fetchUserProfile(supabaseUser);
    }
  };

  useEffect(() => {
    let active = true;

    async function initializeAuth() {
      try {
        const { data: { session }, error } = await supabase.auth.getSession();
        if (error) throw error;
        
        if (!active) return;
        setSession(session);
        setSupabaseUser(session?.user ?? null);
        if (session?.user) {
          await fetchUserProfile(session.user);
        } else {
          setUser(null);
        }
      } catch (err) {
        console.error('RoomSync: Auth initialization failed:', err);
      } finally {
        if (active) setLoading(false);
      }
    }

    initializeAuth();

    // Listen for auth state changes (sign in, sign out, token refresh)
    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange(async (event: any, session: Session | null) => {
      try {
        if (!active) return;
        setSession(session);
        setSupabaseUser(session?.user ?? null);

        if (session?.user) {
          await fetchUserProfile(session.user);
        } else {
          setUser(null);
        }
      } catch (err) {
        console.error('RoomSync: Auth state change handling failed:', err);
      } finally {
        if (active) setLoading(false);
      }
    });

    return () => {
      active = false;
      subscription.unsubscribe();
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const signInWithGoogle = async () => {
    const redirectTo = typeof window !== 'undefined'
      ? `${window.location.origin}/auth/callback`
      : `${process.env.NEXT_PUBLIC_APP_URL}/auth/callback`;

    const { error } = await supabase.auth.signInWithOAuth({
      provider: 'google',
      options: {
        redirectTo,
        queryParams: {
          access_type: 'offline',
          prompt: 'consent',
        },
      },
    });
    if (error) throw error;
  };

  const signOut = async () => {
    await supabase.auth.signOut();
    setUser(null);
    setSession(null);
    setSupabaseUser(null);
    if (typeof window !== 'undefined') {
      window.location.href = '/';
    }
  };

  return (
    <AuthContext.Provider
      value={{
        session,
        supabaseUser,
        user,
        loading,
        signInWithGoogle,
        signOut,
        refreshUser,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const context = useContext(AuthContext);
  if (context === undefined) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
}
