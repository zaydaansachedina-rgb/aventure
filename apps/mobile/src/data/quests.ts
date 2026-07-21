/**
 * Quest model + demo data — the backbone of quest scheduling & states.
 *
 * Every quest now carries a `status`:
 *   pending   → planned, waiting on the crew to pay (waiting room)
 *   scheduled → fully paid & locked in, but the day hasn't arrived (countdown)
 *   live      → it's happening now (Timeline home state / reveal)
 *
 * One list (`MY_QUESTS`) spans ALL the user's crews, so the same data feeds both
 * the Home "Your quests" strip and each crew page (filtered by crew).
 *
 * Local demo data for now — no API/supabase yet. Times are generated relative to
 * "now" so the countdown/relative labels always read sensibly in a demo.
 * TODO: replace MY_QUESTS with a Supabase query on `quests` scoped to the user.
 */
import { useEffect, useState } from 'react';

export type QuestStatus = 'pending' | 'scheduled' | 'live';

export type Quest = {
  id: string;
  title: string;
  crew: string;
  place: string;
  status: QuestStatus;
  startAt: number; // epoch ms
  endAt?: number;
  meetupSpot: string;
  meetupAt: number; // epoch ms — ~20 min before startAt
  stops: string[];
  currentStop: number; // index into stops (used when live)
  avatars: string[];
  more?: string;
  paidCount?: number; // pending only
  crewSize?: number; // pending only
  payDeadlineAt?: number; // pending only — when the pay window closes
};

export const MEETUP_LEAD_MIN = 20;

/** Meetup = a nearby spot + a time MEETUP_LEAD_MIN before the first stop. */
export function computeMeetup(startAtMs: number, spot: string) {
  return { spot, at: startAtMs - MEETUP_LEAD_MIN * 60_000 };
}

/* ------------------------------------------------------- date/time helpers */

const DAYS = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];

function daysFromNow(n: number): Date {
  const d = new Date();
  d.setDate(d.getDate() + n);
  return d;
}
function atTime(base: Date, h: number, m: number): number {
  const d = new Date(base);
  d.setHours(h, m, 0, 0);
  return d.getTime();
}

/** "8:00 PM" */
export function fmtTime(ms: number): string {
  const d = new Date(ms);
  const h24 = d.getHours();
  const m = d.getMinutes();
  const ampm = h24 >= 12 ? 'PM' : 'AM';
  const h = h24 % 12 === 0 ? 12 : h24 % 12;
  return `${h}:${m.toString().padStart(2, '0')} ${ampm}`;
}

/** "Sat, Jul 11" */
export function fmtDay(ms: number): string {
  const d = new Date(ms);
  return `${DAYS[d.getDay()]}, ${MONTHS[d.getMonth()]} ${d.getDate()}`;
}

/** "Sat, Jul 11 · 8:00 PM" */
export function fmtWhen(ms: number): string {
  return `${fmtDay(ms)} · ${fmtTime(ms)}`;
}

/** "today" · "tomorrow" · "in 3 days" (whole-day difference from local midnight). */
export function relativeDays(ms: number, now = Date.now()): string {
  const startMid = new Date(ms); startMid.setHours(0, 0, 0, 0);
  const nowMid = new Date(now); nowMid.setHours(0, 0, 0, 0);
  const diff = Math.round((startMid.getTime() - nowMid.getTime()) / 86_400_000);
  if (diff <= 0) return 'today';
  if (diff === 1) return 'tomorrow';
  return `in ${diff} days`;
}

/** Live-ish countdown parts to a target, re-computed each minute. */
export function useCountdownParts(target: number) {
  const [now, setNow] = useState(() => Date.now());
  useEffect(() => {
    const t = setInterval(() => setNow(Date.now()), 30_000);
    return () => clearInterval(t);
  }, []);
  const ms = Math.max(0, target - now);
  const days = Math.floor(ms / 86_400_000);
  const hours = Math.floor((ms % 86_400_000) / 3_600_000);
  const mins = Math.floor((ms % 3_600_000) / 60_000);
  return { days, hours, mins };
}

/** Compact "3d 04h" / "4h 12m" / "12m" summary for the scheduled card. */
export function fmtCountdown({ days, hours, mins }: { days: number; hours: number; mins: number }): string {
  if (days > 0) return `${days}d ${hours.toString().padStart(2, '0')}h`;
  if (hours > 0) return `${hours}h ${mins.toString().padStart(2, '0')}m`;
  return `${mins}m`;
}

/** Coarse "19h left" / "2d left" / "45m left" for a pending pay window. */
export function fmtTimeLeft(target: number, now = Date.now()): string {
  const ms = Math.max(0, target - now);
  const days = Math.floor(ms / 86_400_000);
  const hours = Math.floor(ms / 3_600_000);
  const mins = Math.floor(ms / 60_000);
  if (days >= 1) return `${days}d left`;
  if (hours >= 1) return `${hours}h left`;
  return `${mins}m left`;
}

/* ------------------------------------------------------------- demo quests */

const LIVE_START = Date.now() - 40 * 60_000; // started 40 min ago
const SCHED_START = atTime(daysFromNow(3), 20, 0); // ~3 days out, 8:00 PM
const PEND_START = atTime(daysFromNow(6), 19, 0); // ~6 days out, 7:00 PM

export const MY_QUESTS: Quest[] = [
  {
    id: 'q-live',
    title: 'Speakeasy & Late-Night Eats',
    crew: 'The Usual Suspects',
    place: 'Distillery District',
    status: 'live',
    startAt: LIVE_START,
    meetupSpot: 'Balzac’s Coffee, Distillery',
    meetupAt: LIVE_START - MEETUP_LEAD_MIN * 60_000,
    stops: ['Speakeasy', 'Late-night eats', 'Cocktail crawl', 'Last call'],
    currentStop: 1,
    avatars: ['ZM', 'KA', 'JP', 'RS'],
    more: '+2',
  },
  {
    id: 'q-sched',
    title: 'Rooftop Mini-Golf + Tacos',
    crew: 'Frosh Week Forever',
    place: 'Leslieville',
    status: 'scheduled',
    startAt: SCHED_START,
    endAt: SCHED_START + 3 * 3_600_000,
    meetupSpot: 'Leslieville Pumps',
    meetupAt: SCHED_START - MEETUP_LEAD_MIN * 60_000,
    stops: ['Rooftop mini-golf', 'Taco crawl', 'Dessert bar'],
    currentStop: 0,
    avatars: ['ZM', 'MA', 'TO'],
    more: '+2',
  },
  {
    id: 'q-pend',
    title: 'Ramen & Records',
    crew: 'Sunday Run Club',
    place: 'Kensington Market',
    status: 'pending',
    startAt: PEND_START,
    meetupSpot: 'Kensington Bellwoods',
    meetupAt: PEND_START - MEETUP_LEAD_MIN * 60_000,
    stops: ['Record shopping', 'Ramen', 'Night cap'],
    currentStop: 0,
    avatars: ['EC', 'NV', 'HK'],
    more: '+2',
    paidCount: 3,
    crewSize: 5,
    payDeadlineAt: Date.now() + 19 * 3_600_000,
  },
];

/** All quests with a given status (across every crew). */
export const byStatus = (status: QuestStatus, quests: Quest[] = MY_QUESTS) =>
  quests.filter((q) => q.status === status);

/** Home hero state derives from the highest-priority quest present. */
export type HomeState = 'live' | 'scheduled' | 'idle';
export function deriveHomeState(quests: Quest[] = MY_QUESTS): HomeState {
  if (quests.some((q) => q.status === 'live')) return 'live';
  if (quests.some((q) => q.status === 'scheduled')) return 'scheduled';
  return 'idle';
}

export const byCrew = (crew: string, quests: Quest[] = MY_QUESTS) => quests.filter((q) => q.crew === crew);
export const firstScheduled = (quests: Quest[] = MY_QUESTS) => quests.find((q) => q.status === 'scheduled');
