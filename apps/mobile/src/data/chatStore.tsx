/**
 * Chat store — ONE shared message store, keyed by crew id, used by both the
 * Crews-tab crew chat and the quest-detail "Crew chat" tab (section 6). Because
 * both read and write the same keyed thread, a message sent in one shows up in the
 * other and they can never drift apart.
 *
 * Seeded once from the demo crew data. In-memory + session-persistent (lives above
 * the navigator), so sent messages survive leaving a chat and coming back.
 * TODO: swap for Supabase Realtime on `messages`.
 */
import { createContext, useCallback, useContext, useMemo, useState, type ReactNode } from 'react';
import { CREWS, type ChatMsg } from '@/data/crews';

type ChatValue = {
  messagesFor: (crewId: string) => ChatMsg[];
  send: (crewId: string, text: string) => void;
};

const ChatContext = createContext<ChatValue | null>(null);

/** Initial threads: every crew's seed chat, keyed by crew id. */
function seedThreads(): Record<string, ChatMsg[]> {
  const threads: Record<string, ChatMsg[]> = {};
  for (const c of CREWS) threads[c.id] = [...c.chat];
  return threads;
}

export function ChatProvider({ children }: { children: ReactNode }) {
  const [threads, setThreads] = useState<Record<string, ChatMsg[]>>(seedThreads);

  const send = useCallback((crewId: string, text: string) => {
    const body = text.trim();
    if (!body) return; // block empty messages (section 8)
    setThreads((prev) => {
      const thread = prev[crewId] ?? [];
      const msg: ChatMsg = {
        id: `local-${Date.now()}`,
        initials: 'ZM',
        name: 'Zaydaan',
        text: body,
        at: 'now',
        you: true,
      };
      return { ...prev, [crewId]: [...thread, msg] };
    });
  }, []);

  const messagesFor = useCallback((crewId: string) => threads[crewId] ?? [], [threads]);

  const value = useMemo(() => ({ messagesFor, send }), [messagesFor, send]);

  return <ChatContext.Provider value={value}>{children}</ChatContext.Provider>;
}

export function useChat(): ChatValue {
  const ctx = useContext(ChatContext);
  if (!ctx) throw new Error('useChat must be used within a ChatProvider');
  return ctx;
}
