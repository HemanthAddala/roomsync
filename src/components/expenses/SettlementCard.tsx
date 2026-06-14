'use client';

import { useState } from 'react';
import { motion } from 'framer-motion';
import { toast } from 'sonner';
import { Loader2, CheckCircle, ArrowRight } from 'lucide-react';
import { Avatar } from '@/components/ui/Avatar';
import { formatCurrency } from '@/lib/utils';
import type { SettlementSuggestion } from '@/types';

interface SettlementCardProps {
  settlement: SettlementSuggestion;
  currentUserId: string;
  roomId: string;
  onSettled: () => void;
}

export function SettlementCard({ settlement, currentUserId, roomId, onSettled }: SettlementCardProps) {
  const [loading, setLoading] = useState(false);
  const [settled, setSettled] = useState(false);
  const isMyPayment = settlement.payer_id === currentUserId;
  const isMyReceive = settlement.receiver_id === currentUserId;

  const handleSettle = async () => {
    setLoading(true);
    try {
      const res = await fetch('/api/settlements', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          room_id: roomId,
          payer_id: settlement.payer_id,
          receiver_id: settlement.receiver_id,
          amount: settlement.amount,
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error);
      setSettled(true);
      toast.success('Settlement marked! 🤝');
      setTimeout(onSettled, 1000);
    } catch {
      toast.error('Failed to mark settlement');
    } finally {
      setLoading(false);
    }
  };

  if (settled) {
    return (
      <motion.div
        initial={{ opacity: 1 }}
        animate={{ opacity: 0.5 }}
        className="card p-4 flex items-center gap-3"
        style={{ border: '1px solid rgba(34,197,94,0.15)' }}
      >
        <CheckCircle size={18} style={{ color: '#4ade80' }} />
        <p className="text-sm font-semibold" style={{ color: 'var(--text-muted)' }}>
          Settlement marked!
        </p>
      </motion.div>
    );
  }

  return (
    <motion.div
      initial={{ opacity: 0, y: 8 }}
      animate={{ opacity: 1, y: 0 }}
      className="card p-4"
      style={{
        border: isMyPayment
          ? '1px solid rgba(239,68,68,0.2)'
          : isMyReceive
          ? '1px solid rgba(34,197,94,0.2)'
          : '1px solid rgba(255,255,255,0.06)',
        background: isMyPayment
          ? 'rgba(239,68,68,0.04)'
          : isMyReceive
          ? 'rgba(34,197,94,0.04)'
          : 'rgba(255,255,255,0.03)',
      }}
    >
      <div className="flex items-center gap-3">
        {/* Payer → Receiver */}
        <div className="flex items-center gap-2 flex-1 min-w-0">
          <Avatar src={settlement.payer.avatar} name={settlement.payer.name} size="sm" />
          <div className="min-w-0">
            <p className="text-sm font-semibold truncate" style={{ color: 'var(--text-primary)' }}>
              <span>{isMyPayment ? 'You' : settlement.payer.name}</span>
              <span style={{ color: 'var(--text-muted)', fontWeight: 'normal' }}> owes </span>
              <span>{isMyReceive ? 'you' : settlement.receiver.name}</span>
            </p>
            <p className="text-base font-black"
              style={{ color: isMyPayment ? '#f87171' : isMyReceive ? '#4ade80' : 'var(--text-secondary)' }}>
              {formatCurrency(settlement.amount)}
            </p>
          </div>
        </div>

        <ArrowRight size={14} style={{ color: 'var(--text-muted)' }} />
        <Avatar src={settlement.receiver.avatar} name={settlement.receiver.name} size="sm" />

        {(isMyPayment || isMyReceive) && (
          <motion.button
            whileTap={{ scale: 0.94 }}
            onClick={handleSettle}
            disabled={loading}
            className="btn btn-accept text-xs py-2 px-3 ml-1 flex-shrink-0"
          >
            {loading ? <Loader2 size={13} className="animate-spin" /> : 'Settled ✓'}
          </motion.button>
        )}
      </div>
    </motion.div>
  );
}
