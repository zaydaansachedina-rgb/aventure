/**
 * LAYOUT LAB registry — all 10 Home-screen layout concepts in the shared
 * "Nature × Warm" theme. Listed in numeric order. #1 (grounded) and #5 (editorial)
 * set the fidelity bar; the rest span calm → wild around them.
 * Delete this folder + the layout-picker route to remove the whole lab.
 */
import type { ComponentType } from 'react';
import Layout01ClassicStack from './Layout01ClassicStack';
import Layout02Spotlight from './Layout02Spotlight';
import Layout03Bento from './Layout03Bento';
import Layout04Campfire from './Layout04Campfire';
import Layout05Magazine from './Layout05Magazine';
import Layout06Timeline from './Layout06Timeline';
import Layout07Dashboard from './Layout07Dashboard';
import Layout08Concierge from './Layout08Concierge';
import Layout09Poster from './Layout09Poster';
import Layout10Minimal from './Layout10Minimal';

export type LayoutEntry = { n: number; name: string; Component: ComponentType };

export const LAYOUTS: LayoutEntry[] = [
  { n: 1, name: 'Classic Stack', Component: Layout01ClassicStack },
  { n: 2, name: 'Spotlight', Component: Layout02Spotlight },
  { n: 3, name: 'Bento Grid', Component: Layout03Bento },
  { n: 4, name: 'Campfire (wild)', Component: Layout04Campfire },
  { n: 5, name: 'Magazine / Editorial', Component: Layout05Magazine },
  { n: 6, name: 'Timeline', Component: Layout06Timeline },
  { n: 7, name: 'Dashboard', Component: Layout07Dashboard },
  { n: 8, name: 'Concierge (chat)', Component: Layout08Concierge },
  { n: 9, name: 'Poster (wild)', Component: Layout09Poster },
  { n: 10, name: 'Minimal / Zen', Component: Layout10Minimal },
];
