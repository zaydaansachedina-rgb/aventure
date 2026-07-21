/**
 * LAYOUT LAB — shared content. Identical across all 10 layouts so the only
 * variable being compared is composition, never the data.
 */
export const LAB = {
  greeting: {
    hello: 'Good afternoon, Zaydaan',
    sub: "You're in 3 crews · 1 quest live",
  },
  live: {
    title: 'Speakeasy & Late-Night Eats',
    place: 'Distillery District',
    when: 'Tonight',
    step: 'Stop 2 of 4',
    avatars: ['ZM', 'KA', 'JP', 'RS'],
    more: '+2',
    cta: 'Open quest',
  },
  crews: [
    {
      name: 'Frosh Week Forever',
      status: 'waiting' as const,
      chip: 'Waiting',
      detail: '3 of 5 paid · 19h left',
    },
    {
      name: 'Sunday Run Club',
      status: 'none' as const,
      chip: 'No quest',
      detail: 'Last quest 3 days ago',
    },
  ],
  tabs: ['Home', 'Memories', 'Explore', 'Profile'] as const,
};
