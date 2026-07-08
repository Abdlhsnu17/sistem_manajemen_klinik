"use client"

import type { SafeUser } from '@/lib/auth-types';
import { getCurrentUser } from '@/lib/auth-utils';
import { createContext, ReactNode, useCallback, useContext, useEffect, useState } from 'react';

type UserContextType = {
  currentUser: (SafeUser & { avatarUrl?: string }) | null;
  refetchUser: () => void;
};

const UserContext = createContext<UserContextType | undefined>(undefined);

export function UserProvider({ children }: { children: ReactNode }) {
  const [currentUser, setCurrentUser] = useState<(SafeUser & { avatarUrl?: string }) | null>(null);

  const refetchUser = useCallback(() => {
    const user = getCurrentUser(); // Mengambil data terbaru dari localStorage
    setCurrentUser(user as (SafeUser & { avatarUrl?: string }) | null);
  }, []);

  useEffect(() => {
    refetchUser();
  }, [refetchUser]);

  return (
    <UserContext.Provider value={{ currentUser, refetchUser }}>
      {children}
    </UserContext.Provider>
  );
}

export function useUser() {
  const context = useContext(UserContext);
  if (context === undefined) {
    throw new Error('useUser must be used within a UserProvider');
  }
  return context;
}