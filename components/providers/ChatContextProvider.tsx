'use client';

import React, {
  createContext,
  useContext,
  useMemo,
  useState,
} from 'react';

export interface ActiveChatListingContext {
  name: string;
  category?: string;
  quantity?: number | string;
  unit?: string;
  city?: string;
}

interface ChatContextValue {
  activeListingContext: ActiveChatListingContext | null;
  setActiveListingContext: (ctx: ActiveChatListingContext | null) => void;
}

const ChatContext = createContext<ChatContextValue | null>(null);

export function ChatContextProvider({ children }: { children: React.ReactNode }) {
  const [activeListingContext, setActiveListingContext] =
    useState<ActiveChatListingContext | null>(null);

  const value = useMemo(
    () => ({ activeListingContext, setActiveListingContext }),
    [activeListingContext]
  );

  return <ChatContext.Provider value={value}>{children}</ChatContext.Provider>;
}

export function useChatListingContext(): ChatContextValue {
  const ctx = useContext(ChatContext);
  if (!ctx) {
    throw new Error('useChatListingContext must be used inside ChatContextProvider');
  }
  return ctx;
}
