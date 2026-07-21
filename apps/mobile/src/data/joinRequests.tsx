/**
 * Join-request store — the persistent list of public crews you've asked to join.
 * Explore reads it to render the "Requested to join" section, relabel/disable the
 * join button, and exclude requested crews from "Recommended for you". Kept in a
 * context provider mounted above the navigator so the state survives navigating
 * away from Explore and back (section 6).
 *
 * In-memory for now — the demo has no backend. TODO: back this with a `join_requests`
 * table + AsyncStorage so requests also survive a cold app restart.
 */
import { createContext, useCallback, useContext, useMemo, useState, type ReactNode } from 'react';

type JoinRequestsValue = {
  /** Crew ids the user has requested to join (session-persistent). */
  requested: string[];
  isRequested: (id: string) => boolean;
  request: (id: string) => void;
};

const JoinRequestsContext = createContext<JoinRequestsValue | null>(null);

export function JoinRequestsProvider({ children }: { children: ReactNode }) {
  const [requested, setRequested] = useState<string[]>([]);

  const request = useCallback((id: string) => {
    setRequested((prev) => (prev.includes(id) ? prev : [...prev, id]));
  }, []);

  const isRequested = useCallback((id: string) => requested.includes(id), [requested]);

  const value = useMemo(
    () => ({ requested, isRequested, request }),
    [requested, isRequested, request],
  );

  return <JoinRequestsContext.Provider value={value}>{children}</JoinRequestsContext.Provider>;
}

export function useJoinRequests(): JoinRequestsValue {
  const ctx = useContext(JoinRequestsContext);
  if (!ctx) throw new Error('useJoinRequests must be used within a JoinRequestsProvider');
  return ctx;
}
