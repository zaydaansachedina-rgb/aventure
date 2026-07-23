/**
 * (quest)/_questSim.ts — LOCAL quest simulation helpers.
 *
 * `api/` is empty and supabase-js isn't installed yet, so the realtime-driven
 * screens (waiting room, AI booking) and the live vote are simulated here with
 * plain timers + React state. Each consumer screen carries a clear production
 * TODO pointing at the real data source. This file owns ALL of that fake state
 * so the screens stay declarative.
 *
 * Files prefixed with `_` are ignored by expo-router, so this is a plain module,
 * not a route.
 */
import { useCallback, useEffect, useRef, useState } from 'react';
import { lightPalette } from '@/constants/theme';

/* --------------------------------------------------------------- Crew */

export type CrewMember = {
  id: string;
  name: string;
  initials: string;
  color: string;
  isCurrentUser?: boolean;
};

/** The crew on this quest. "You" (the current user) is Kira. */
export const CREW: CrewMember[] = [
  { id: 'zm', name: 'Zayd', initials: 'ZM', color: lightPalette.accent },
  { id: 'ka', name: 'Kira', initials: 'KA', color: lightPalette.success, isCurrentUser: true },
  { id: 'jp', name: 'Jude', initials: 'JP', color: lightPalette.textMuted },
  { id: 'rs', name: 'Remi', initials: 'RS', color: lightPalette.accent },
  { id: 'ma', name: 'Mara', initials: 'MA', color: lightPalette.accent },
];

/** The chosen quest carried into the waiting room. */
export const QUEST = {
  name: 'Speakeasy & Late-Night Eats',
  priceEach: 72,
} as const;

/* ----------------------------------------------------- Countdown timer */

const HOUR_MS = 60 * 60 * 1000;
const DAY_MS = 24 * HOUR_MS;

/**
 * The waiting-room clock is `min(24h, time-to-lead-cutoff)` so a same-day quest
 * (8-hour minimum lead time) still gets a sane window instead of a flat 24h that
 * would run past the booking deadline.
 *
 * Demo: we model a same-day quest whose booking window closes in 8 hours, so the
 * timer shows ~08:00:00 — proving the min() rather than a static 24:00:00.
 * TODO: replace `leadCutoffMs` with `quest.leadCutoffAt - Date.now()` from the API.
 */
export function questDeadline(now: number = Date.now()): number {
  const leadCutoffMs = 8 * HOUR_MS; // TODO: derive from quest.leadCutoffAt
  return now + Math.min(DAY_MS, leadCutoffMs);
}

function pad(n: number): string {
  return n.toString().padStart(2, '0');
}

export function formatHMS(ms: number): string {
  const totalSec = Math.max(0, Math.floor(ms / 1000));
  const h = Math.floor(totalSec / 3600);
  const m = Math.floor((totalSec % 3600) / 60);
  const s = totalSec % 60;
  return `${pad(h)}:${pad(m)}:${pad(s)}`;
}

/** Ticks once a second and reports the time remaining to `deadline`. */
export function useCountdown(deadline: number) {
  const [now, setNow] = useState(() => Date.now());
  useEffect(() => {
    const t = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(t);
  }, []);
  const msLeft = Math.max(0, deadline - now);
  return { msLeft, expired: msLeft <= 0, label: formatHMS(msLeft) };
}

/* ------------------------------------------------- Waiting-room payments */

/**
 * Simulates the crew paying into escrow. Two members have already paid when you
 * land; the rest (except you) trickle in on timers. You pay via payCurrentUser.
 *
 * TODO: wire Supabase Realtime postgres_changes on the `quest_payments` table —
 * replace `paidIds` state with a subscription and drop the timers below.
 */
export function useWaitingRoomSim() {
  const initiallyPaid = useRef(['zm', 'jp']).current; // leader + one early bird
  const [paidIds, setPaidIds] = useState<string[]>(initiallyPaid);

  useEffect(() => {
    const others = CREW.filter(
      (m) => !m.isCurrentUser && !initiallyPaid.includes(m.id),
    ).map((m) => m.id);
    const timers = others.map((id, i) =>
      setTimeout(
        () => setPaidIds((p) => (p.includes(id) ? p : [...p, id])),
        5000 + i * 4500,
      ),
    );
    return () => timers.forEach(clearTimeout);
  }, [initiallyPaid]);

  const payCurrentUser = useCallback(() => {
    const me = CREW.find((m) => m.isCurrentUser);
    if (me) setPaidIds((p) => (p.includes(me.id) ? p : [...p, me.id]));
  }, []);

  const total = CREW.length;
  return {
    paidIds,
    payCurrentUser,
    total,
    paidCount: paidIds.length,
    allPaid: paidIds.length >= total,
    currentUserPaid: CREW.some((m) => m.isCurrentUser && paidIds.includes(m.id)),
  };
}

/* ---------------------------------------------------------- Quest vote */

export type VoteOption = { id: string; name: string; price: number };

/** Options ordered least → most expensive (spec: ties resolve to the cheaper). */
export const VOTE_OPTIONS: VoteOption[] = [
  { id: 'ramen', name: 'Ramen & Records', price: 46 },
  { id: 'golf', name: 'Rooftop Mini-Golf + Tacos', price: 58 },
  { id: 'speakeasy', name: 'Speakeasy & Late-Night Eats', price: 72 },
];

/**
 * Live majority vote. Your ballot is controlled by the UI; the rest of the crew
 * drift between options on a timer so the bars move in "real time".
 *
 * TODO: wire Supabase Realtime postgres_changes on `quest_votes`.
 */
export function useVoteSim(initialUserChoice: string) {
  // memberId -> optionId
  const [ballots, setBallots] = useState<Record<string, string>>({
    ka: initialUserChoice, // you
    zm: 'speakeasy',
    jp: 'speakeasy',
    rs: 'ramen',
    ma: 'golf',
  });

  useEffect(() => {
    const others = CREW.filter((m) => !m.isCurrentUser).map((m) => m.id);
    const t = setInterval(() => {
      const who = others[Math.floor(Math.random() * others.length)];
      const opt = VOTE_OPTIONS[Math.floor(Math.random() * VOTE_OPTIONS.length)].id;
      setBallots((b) => (b[who] === opt ? b : { ...b, [who]: opt }));
    }, 2600);
    return () => clearInterval(t);
  }, []);

  const setUserVote = useCallback((optId: string) => {
    setBallots((b) => ({ ...b, ka: optId }));
  }, []);

  const counts: Record<string, number> = {};
  for (const opt of VOTE_OPTIONS) counts[opt.id] = 0;
  for (const optId of Object.values(ballots)) counts[optId] = (counts[optId] ?? 0) + 1;

  // Leader = highest count; ties break to the cheaper option. Because
  // VOTE_OPTIONS is sorted cheap → pricey and we only replace on a STRICTLY
  // greater count, the first (cheaper) option wins a tie automatically.
  let leaderId = VOTE_OPTIONS[0].id;
  for (const opt of VOTE_OPTIONS) {
    if (counts[opt.id] > counts[leaderId]) leaderId = opt.id;
  }

  return {
    ballots,
    counts,
    leaderId,
    setUserVote,
    userVote: ballots.ka,
    total: CREW.length,
  };
}

/* --------------------------------------------------------- AI booking */

export type BookingStage = { label: string; snippet: string };

/** Reasoning snippets that surface and fade while the pipeline runs. */
export const BOOKING_STAGES: BookingStage[] = [
  { label: 'reading-crew', snippet: 'Reading the crew…' },
  { label: 'mood', snippet: 'Matching tonight’s mood…' },
  { label: 'night', snippet: 'Finding the right night…' },
  { label: 'venue', snippet: 'Holding a table for five…' },
  { label: 'confirm', snippet: 'Locking in confirmations…' },
];

/**
 * Real bookings take 60–90s. We compress to a demo duration so nobody waits 90s
 * in dev. The stage cadence + progress are derived from this single constant.
 * TODO: drive from the real booking pipeline (per-stage events from the API),
 * not a fixed timer.
 */
export const AI_BOOKING_DEMO_MS = 9000;

export function useAiBookingSim(onComplete: () => void) {
  const [stage, setStage] = useState(0);
  const [progress, setProgress] = useState(0);
  const doneRef = useRef(onComplete);
  doneRef.current = onComplete;
  const total = BOOKING_STAGES.length;

  useEffect(() => {
    const per = AI_BOOKING_DEMO_MS / total;
    const stageTimer = setInterval(
      () => setStage((s) => (s + 1 < total ? s + 1 : s)),
      per,
    );
    const start = Date.now();
    const progTimer = setInterval(
      () => setProgress(Math.min(1, (Date.now() - start) / AI_BOOKING_DEMO_MS)),
      100,
    );
    const done = setTimeout(() => doneRef.current(), AI_BOOKING_DEMO_MS + 300);
    return () => {
      clearInterval(stageTimer);
      clearInterval(progTimer);
      clearTimeout(done);
    };
  }, [total]);

  return { stage, progress, snippet: BOOKING_STAGES[stage].snippet, total };
}
