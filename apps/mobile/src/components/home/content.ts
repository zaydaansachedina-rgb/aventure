/**
 * Home screen demo content. Single source so State A (quest live) and State B
 * (no quest) read the same crew/quest data and only the composition differs.
 * Swap to real data later; shape is intentionally close to the eventual API.
 */
export const HOME = {
  name: 'Zaydaan',
  crewCount: 3,
  live: {
    title: 'Speakeasy & Late-Night Eats',
    place: 'Distillery District',
    when: 'Tonight',
    stepLabel: 'STOP 2 OF 4',
    stops: ['Speakeasy', 'Late-night eats', 'Cocktail crawl', 'Last call'],
    currentStop: 1, // 0-based index → "Late-night eats" is now; earlier stops done
    avatars: ['ZM', 'KA', 'JP', 'RS'],
    more: '+2',
  },
  crews: [
    { name: 'Frosh Week Forever', status: 'waiting' as const, chip: 'Waiting', detail: '3 of 5 paid · 19h left' },
    { name: 'Sunday Run Club', status: 'none' as const, chip: 'No quest', detail: 'Last quest 3 days ago' },
  ],
  stats: {
    crews: '3',
    live: '0',
    nextLabel: 'next deadline',
    next: '19h',
  },
};

export function greeting(name: string) {
  const h = new Date().getHours();
  if (h < 12) return `Good morning, ${name}`;
  if (h < 17) return `Good afternoon, ${name}`;
  return `Good evening, ${name}`;
}
