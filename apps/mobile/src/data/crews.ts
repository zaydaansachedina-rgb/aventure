/**
 * Crew model + demo data. Crew names line up with the quest crews in quests.ts
 * so byCrew(name) links a crew to its quests. Local demo data only for now.
 * TODO: replace with Supabase queries (`crews`, `crew_members`, `messages`).
 */
export type CrewMemberInfo = { initials: string; name: string; you?: boolean; leader?: boolean };

export type ChatMsg = {
  id: string;
  initials: string; // author avatar; '' for system
  name: string;
  text: string;
  at: string; // display label, e.g. "2:14 PM"
  you?: boolean;
  system?: boolean;
};

export type Crew = {
  id: string;
  name: string;
  formed: string;
  memberCount: number;
  capacity: number;
  blurb: string;
  members: CrewMemberInfo[];
  history: string[];
  chat: ChatMsg[];
};

export const CREWS: Crew[] = [
  {
    id: 'usual-suspects',
    name: 'The Usual Suspects',
    formed: 'formed Jan 2025',
    memberCount: 6,
    capacity: 8,
    blurb: 'Quest live tonight',
    members: [
      { initials: 'ZM', name: 'Zaydaan', you: true, leader: true },
      { initials: 'KA', name: 'Kira' },
      { initials: 'JP', name: 'Jude' },
      { initials: 'RS', name: 'Remi' },
      { initials: 'MA', name: 'Mara' },
      { initials: 'DL', name: 'Dana' },
    ],
    history: ['Sunset Kayak & Tacos · May 24', 'Rooftop Cinema · May 3', 'Harbour Night Swim · Apr 15'],
    chat: [
      { id: 'm1', initials: '', name: 'Aventure', text: 'Speakeasy & Late-Night Eats is live. Meet at Balzac’s Coffee by 7:40 PM.', at: '7:12 PM', system: true },
      { id: 'm2', initials: 'JP', name: 'Jude', text: 'omw, grabbing Remi on the way', at: '7:15 PM' },
      { id: 'm3', initials: 'KA', name: 'Kira', text: 'already here ☕️', at: '7:18 PM' },
      { id: 'm4', initials: 'ZM', name: 'Zaydaan', text: 'legends. 2 mins out', at: '7:19 PM', you: true },
    ],
  },
  {
    id: 'frosh-forever',
    name: 'Frosh Week Forever',
    formed: 'formed Sept 2025',
    memberCount: 5,
    capacity: 8,
    blurb: 'Rooftop Mini-Golf scheduled',
    members: [
      { initials: 'ZM', name: 'Zaydaan', you: true, leader: true },
      { initials: 'KA', name: 'Kayla' },
      { initials: 'JP', name: 'Jordan' },
      { initials: 'MA', name: 'Maya' },
      { initials: 'TO', name: 'Theo' },
    ],
    history: ['Vintage Arcade Crawl · May 11', 'Ramen & Records · Apr 28', 'Sunset Kayak · Apr 9'],
    chat: [
      { id: 'm1', initials: '', name: 'Aventure', text: 'Rooftop Mini-Golf + Tacos is locked in for Saturday 8:00 PM 🎉', at: 'Tue', system: true },
      { id: 'm2', initials: 'MA', name: 'Maya', text: 'been waiting for this one', at: 'Tue' },
      { id: 'm3', initials: 'TO', name: 'Theo', text: 'who’s driving?', at: 'Wed' },
      { id: 'm4', initials: 'ZM', name: 'Zaydaan', text: 'I’ll grab a car, meet at Leslieville Pumps', at: 'Wed', you: true },
    ],
  },
  {
    id: 'sunday-run',
    name: 'Sunday Run Club',
    formed: 'formed Mar 2026',
    memberCount: 5,
    capacity: 6,
    blurb: 'Ramen & Records · waiting on payment',
    members: [
      { initials: 'ZM', name: 'Zaydaan', you: true },
      { initials: 'EC', name: 'Elle', leader: true },
      { initials: 'NV', name: 'Nia' },
      { initials: 'HK', name: 'Hana' },
      { initials: 'BR', name: 'Bo' },
    ],
    history: ['Waterfront 10K · Jun 1', 'Trail Brunch · May 18'],
    chat: [
      { id: 'm1', initials: '', name: 'Aventure', text: 'Ramen & Records needs everyone to pay in. 3 of 5 so far.', at: '1:02 PM', system: true },
      { id: 'm2', initials: 'NV', name: 'Nia', text: 'paying now!', at: '1:20 PM' },
      { id: 'm3', initials: 'EC', name: 'Elle', text: 'count me in for records after 🎶', at: '1:44 PM' },
    ],
  },
];

export const crewById = (id?: string) => CREWS.find((c) => c.id === id) ?? CREWS[0];
export const crewByName = (name: string) => CREWS.find((c) => c.name === name);
