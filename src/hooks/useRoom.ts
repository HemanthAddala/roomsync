'use client';

import { useState, useEffect, useCallback } from 'react';
import { createClient } from '@/lib/supabase/client';
import type { RoomWithMembers, JoinRequest } from '@/types';

export function useRoom(roomId: string | null) {
  const [room, setRoom] = useState<RoomWithMembers | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const supabase = createClient();

  const fetchRoom = useCallback(async () => {
    if (!roomId) {
      setLoading(false);
      return;
    }

    try {
      setLoading(true);
      const { data: roomData, error: roomError } = await supabase
        .from('rooms')
        .select('*')
        .eq('id', roomId)
        .single();

      if (roomError) throw roomError;

      const { data: membersData, error: membersError } = await supabase
        .from('room_members')
        .select('*, user:users(*)')
        .eq('room_id', roomId)
        .eq('status', 'active');

      if (membersError) throw membersError;

      const { data: adminData } = await supabase
        .from('users')
        .select('*')
        .eq('id', roomData.admin_id)
        .single();

      setRoom({
        ...roomData,
        admin: adminData,
        members: membersData || [],
        member_count: membersData?.length || 0,
      });
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to fetch room');
    } finally {
      setLoading(false);
    }
  }, [roomId]);

  useEffect(() => {
    fetchRoom();
  }, [fetchRoom]);

  return { room, loading, error, refetch: fetchRoom };
}

export function useUserRooms(userId: string | null) {
  const [rooms, setRooms] = useState<RoomWithMembers[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const supabase = createClient();

  const fetchRooms = useCallback(async () => {
    if (!userId) {
      setLoading(false);
      return;
    }

    try {
      setLoading(true);
      const { data: membershipData, error } = await supabase
        .from('room_members')
        .select('room_id')
        .eq('user_id', userId)
        .eq('status', 'active');

      if (error) throw error;

      const roomIds = membershipData?.map((m: any) => m.room_id) || [];
      if (roomIds.length === 0) {
        setRooms([]);
        return;
      }

      const { data: roomsData } = await supabase
        .from('rooms')
        .select('*')
        .in('id', roomIds)
        .order('created_at', { ascending: false });

      const roomsWithDetails = await Promise.all(
        (roomsData || []).map(async (room: any) => {
          const { data: members } = await supabase
            .from('room_members')
            .select('*, user:users(*)')
            .eq('room_id', room.id)
            .eq('status', 'active');

          const { data: admin } = await supabase
            .from('users')
            .select('*')
            .eq('id', room.admin_id)
            .single();

          return {
            ...room,
            admin: admin,
            members: members || [],
            member_count: members?.length || 0,
          };
        })
      );

      setRooms(roomsWithDetails);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to fetch rooms');
    } finally {
      setLoading(false);
    }
  }, [userId]);

  useEffect(() => {
    fetchRooms();
  }, [fetchRooms]);

  return { rooms, loading, error, refetch: fetchRooms };
}

export function usePendingJoinRequests(roomId: string | null, isAdmin: boolean) {
  const [requests, setRequests] = useState<(JoinRequest & { user: { id: string; name: string; email: string; avatar: string | null } })[]>([]);
  const [loading, setLoading] = useState(false);
  const supabase = createClient();

  const fetchRequests = useCallback(async () => {
    if (!roomId || !isAdmin) return;
    setLoading(true);
    const { data } = await supabase
      .from('join_requests')
      .select('*, user:users(id, name, email, avatar)')
      .eq('room_id', roomId)
      .eq('status', 'pending')
      .order('created_at', { ascending: false });
    setRequests((data as any) || []);
    setLoading(false);
  }, [roomId, isAdmin]);

  useEffect(() => {
    fetchRequests();

    if (!roomId || !isAdmin) return;

    // Realtime: watch for new join requests and status changes
    const channel = supabase
      .channel(`join_requests:${roomId}`)
      .on(
        'postgres_changes',
        {
          event: '*',
          schema: 'public',
          table: 'join_requests',
          filter: `room_id=eq.${roomId}`,
        },
        () => {
          // Re-fetch on any change (insert, update, delete)
          fetchRequests();
        }
      )
      .subscribe();

    return () => {
      supabase.removeChannel(channel);
    };
  }, [fetchRequests, roomId, isAdmin]);

  return { requests, loading, refetch: fetchRequests };
}

// ── Fetches pending join requests for ALL rooms where user is admin ──
export function useAdminPendingRequests(userId: string | null) {
  const [requestsByRoom, setRequestsByRoom] = useState<
    Record<string, {
      room_id: string;
      room_name: string;
      count: number;
      requests: (JoinRequest & { user: { id: string; name: string; email: string; avatar: string | null } })[];
    }>
  >({});
  const [totalPending, setTotalPending] = useState(0);
  const supabase = createClient();

  const fetchAll = useCallback(async () => {
    if (!userId) return;

    // Find all rooms where user is admin
    const { data: adminRooms } = await supabase
      .from('rooms').select('id, name').eq('admin_id', userId);

    if (!adminRooms?.length) { setRequestsByRoom({}); setTotalPending(0); return; }

    const roomIds = adminRooms.map((r: any) => r.id);
    const { data: allRequests } = await supabase
      .from('join_requests')
      .select('*, user:users(id, name, email, avatar)')
      .in('room_id', roomIds)
      .eq('status', 'pending')
      .order('created_at', { ascending: false });

    const grouped: typeof requestsByRoom = {};
    let total = 0;
    for (const room of adminRooms) {
      const roomReqs = (allRequests || []).filter((r: any) => r.room_id === room.id);
      if (roomReqs.length > 0) {
        grouped[room.id] = { room_id: room.id, room_name: room.name, count: roomReqs.length, requests: roomReqs as any };
        total += roomReqs.length;
      }
    }
    setRequestsByRoom(grouped);
    setTotalPending(total);
  }, [userId]);

  useEffect(() => {
    fetchAll();
    if (!userId) return;

    const channel = supabase
      .channel(`admin_requests:${userId}`)
      .on('postgres_changes', { event: '*', schema: 'public', table: 'join_requests' }, fetchAll)
      .subscribe();

    return () => { supabase.removeChannel(channel); };
  }, [fetchAll, userId]);

  return { requestsByRoom, totalPending, refetch: fetchAll };
}
