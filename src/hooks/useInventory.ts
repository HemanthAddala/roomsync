'use client';

import { useState, useEffect, useCallback } from 'react';
import { createClient } from '@/lib/supabase/client';

export interface InventoryItem {
  id: string;
  room_id: string;
  name: string;
  unit: string;
  total_purchased: number;
  total_consumed: number;
  total_cost: number;
  cost_per_unit: number;
  remaining: number;
  paid_by: string;
  paid_by_user: { id: string; name: string; avatar: string | null };
  notes: string | null;
  created_at: string;
  updated_at: string;
}

export interface ConsumptionLog {
  id: string;
  item_id: string;
  room_id: string;
  member_id: string;
  quantity: number;
  logged_at: string;
  notes: string | null;
  member: { id: string; name: string; avatar: string | null };
}

export interface InventoryItemDetail extends InventoryItem {
  logs: ConsumptionLog[];
  member_summary: {
    id: string;
    name: string;
    avatar: string | null;
    qty_consumed: number;
    cost_share: number;
  }[];
}

// ── useInventory: list all items for a room ──────────────────
export function useInventory(roomId: string | null) {
  const [items, setItems] = useState<InventoryItem[]>([]);
  const [loading, setLoading] = useState(true);

  const fetchItems = useCallback(async () => {
    if (!roomId) { setLoading(false); return; }
    setLoading(true);
    try {
      const res = await fetch(`/api/inventory?room_id=${roomId}`);
      const data = await res.json();
      setItems(data.data || []);
    } catch { /* silent */ }
    finally { setLoading(false); }
  }, [roomId]);

  useEffect(() => { fetchItems(); }, [fetchItems]);

  // Realtime: re-fetch when inventory_items changes for this room
  useEffect(() => {
    if (!roomId) return;
    const supabase = createClient();
    const channel = supabase
      .channel(`inventory:${roomId}`)
      .on('postgres_changes', { event: '*', schema: 'public', table: 'inventory_items', filter: `room_id=eq.${roomId}` }, fetchItems)
      .on('postgres_changes', { event: '*', schema: 'public', table: 'consumption_logs',  filter: `room_id=eq.${roomId}` }, fetchItems)
      .subscribe();
    return () => { supabase.removeChannel(channel); };
  }, [roomId, fetchItems]);

  return { items, loading, refetch: fetchItems };
}

// ── useInventoryItem: single item detail ─────────────────────
export function useInventoryItem(itemId: string | null) {
  const [item, setItem] = useState<InventoryItemDetail | null>(null);
  const [loading, setLoading] = useState(true);

  const fetchItem = useCallback(async () => {
    if (!itemId) { setLoading(false); return; }
    setLoading(true);
    try {
      const res = await fetch(`/api/inventory/${itemId}`);
      const data = await res.json();
      setItem(data.data || null);
    } catch { /* silent */ }
    finally { setLoading(false); }
  }, [itemId]);

  useEffect(() => { fetchItem(); }, [fetchItem]);

  // Realtime: re-fetch when consumption_logs changes for this item
  useEffect(() => {
    if (!itemId) return;
    const supabase = createClient();
    const channel = supabase
      .channel(`inv_item:${itemId}`)
      .on('postgres_changes', { event: '*', schema: 'public', table: 'consumption_logs', filter: `item_id=eq.${itemId}` }, fetchItem)
      .on('postgres_changes', { event: '*', schema: 'public', table: 'inventory_items',  filter: `id=eq.${itemId}` }, fetchItem)
      .subscribe();
    return () => { supabase.removeChannel(channel); };
  }, [itemId, fetchItem]);

  return { item, loading, refetch: fetchItem };
}
