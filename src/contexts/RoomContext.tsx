'use client';

import React, { createContext, useContext, useState } from 'react';
import type { RoomWithMembers, User } from '@/types';

interface RoomContextType {
  currentRoom: RoomWithMembers | null;
  setCurrentRoom: (room: RoomWithMembers | null) => void;
  isAdmin: boolean;
  currentUserId: string | null;
  setCurrentUserId: (id: string | null) => void;
}

const RoomContext = createContext<RoomContextType | undefined>(undefined);

export function RoomProvider({ children }: { children: React.ReactNode }) {
  const [currentRoom, setCurrentRoom] = useState<RoomWithMembers | null>(null);
  const [currentUserId, setCurrentUserId] = useState<string | null>(null);

  const isAdmin = currentRoom?.admin_id === currentUserId;

  return (
    <RoomContext.Provider
      value={{
        currentRoom,
        setCurrentRoom,
        isAdmin,
        currentUserId,
        setCurrentUserId,
      }}
    >
      {children}
    </RoomContext.Provider>
  );
}

export function useRoomContext() {
  const context = useContext(RoomContext);
  if (context === undefined) {
    throw new Error('useRoomContext must be used within a RoomProvider');
  }
  return context;
}
