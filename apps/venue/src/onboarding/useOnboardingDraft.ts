import { useCallback, useEffect, useRef, useState } from "react";
import { EMPTY_DRAFT, type OnboardingDraft } from "./types.js";

// Front-end stand-in for the backend venue_onboarding_draft row. When the API is
// wired this hook is the seam: swap localStorage for authenticated draft writes
// keyed to the venue account, with the magic-link resume restoring server state.
const STORAGE_KEY = "aventure.venue.onboarding.draft.v1";

interface Stored {
  draft: OnboardingDraft;
  stepIndex: number;
  savedAt: string;
}

function readStored(): Stored | null {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as Stored;
    if (!parsed?.draft) return null;
    // Merge over EMPTY_DRAFT so older drafts missing newer fields stay valid.
    return { ...parsed, draft: { ...EMPTY_DRAFT, ...parsed.draft } };
  } catch {
    return null;
  }
}

export function useOnboardingDraft() {
  const initial = useRef<Stored | null>(readStored());
  const [draft, setDraft] = useState<OnboardingDraft>(
    initial.current?.draft ?? EMPTY_DRAFT,
  );
  const [stepIndex, setStepIndex] = useState<number>(
    initial.current?.stepIndex ?? 0,
  );
  // True only at first mount, so the resume banner shows once.
  const [hadSavedDraft] = useState<boolean>(() => initial.current != null);
  const [savedAt, setSavedAt] = useState<string | null>(
    initial.current?.savedAt ?? null,
  );

  // Optimistic, silent-retry-friendly persistence on every change.
  useEffect(() => {
    const ts = new Date().toISOString();
    try {
      localStorage.setItem(
        STORAGE_KEY,
        JSON.stringify({ draft, stepIndex, savedAt: ts } satisfies Stored),
      );
      setSavedAt(ts);
    } catch {
      // Best effort. A real build surfaces this only if it blocks Next.
    }
  }, [draft, stepIndex]);

  const update = useCallback((patch: Partial<OnboardingDraft>) => {
    setDraft((prev) => ({ ...prev, ...patch }));
  }, []);

  const reset = useCallback(() => {
    try {
      localStorage.removeItem(STORAGE_KEY);
    } catch {
      // ignore
    }
    setDraft(EMPTY_DRAFT);
    setStepIndex(0);
  }, []);

  return {
    draft,
    update,
    stepIndex,
    setStepIndex,
    hadSavedDraft,
    savedAt,
    reset,
  };
}
