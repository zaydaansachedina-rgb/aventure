import { useCallback, useEffect, useRef, useState } from "react";

/**
 * Minimal data-loading hook.
 *
 * Two things were added when the mock repo became real Supabase queries, both
 * because the mocks hid the need for them:
 *
 * - `refetch()`. Mock accepts mutated a module-scope constant, so the screen
 *   re-rendered with new data for free. A real accept writes to Postgres and
 *   leaves every cached read stale: the nav badge, the dashboard's "new
 *   request" row and the week grid's pending block all kept showing an answered
 *   booking until a hard reload.
 * - An error path the caller can actually see. Mocks never rejected, so a
 *   rejected promise had nowhere to go but the same empty state a legitimately
 *   empty result produces.
 *
 * Not a query cache. Deduping and shared caching across components belong to a
 * real library if this app grows; what is here is the smallest thing that makes
 * mutation-then-refresh correct.
 */
export function useAsync<T>(
  fn: () => Promise<T>,
  deps: unknown[] = [],
): {
  data: T | null;
  loading: boolean;
  error: string | null;
  refetch: () => void;
} {
  const [data, setData] = useState<T | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [nonce, setNonce] = useState(0);

  // The latest fn without making it a dependency. Callers pass inline arrows,
  // so depending on fn identity would re-run on every render; depending on
  // neither would call a stale closure after a refetch.
  const fnRef = useRef(fn);
  fnRef.current = fn;

  useEffect(() => {
    let active = true;
    setLoading(true);
    fnRef
      .current()
      .then((d) => {
        if (!active) return;
        setData(d);
        setError(null);
      })
      .catch((e) => {
        if (!active) return;
        // Leave `data` alone. A failed refetch should not blank a screen that
        // is already showing a good result; the caller decides whether stale
        // data plus an error banner beats an empty screen.
        setError(e instanceof Error ? e.message : String(e));
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [...deps, nonce]);

  const refetch = useCallback(() => setNonce((n) => n + 1), []);

  return { data, loading, error, refetch };
}
