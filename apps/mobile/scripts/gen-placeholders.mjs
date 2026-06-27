// Generates on-brand placeholder route files for screens not yet fully designed.
// Each is a real, editable expo-router screen. Re-run safely (overwrites these only).
import { writeFileSync, mkdirSync } from 'node:fs';
import { join, dirname } from 'node:path';

const APP = join(process.cwd(), 'src', 'app');

/** [file, title, note, icon, cta?, next?, opts?] */
const screens = [
  ['splash', 'Aventure', 'Your crew. Your quest. Your world.', 'star', 'Get started', '/welcome-panel-1', { back: false }],
  ['welcome-panel-1', 'Plans die in the group chat', 'Aventure ends the “where do you wanna go?” loop for good.', 'message-circle', 'Next', '/welcome-panel-2', { back: false }],
  ['welcome-panel-2', 'Your crew, locked in', 'Make a crew with your people — or match with a public one.', 'users', 'Next', '/welcome-panel-3', { back: false }],
  ['welcome-panel-3', 'We plan the whole night', 'Budget, vote, book — all handled. Just show up.', 'map', 'Next', '/welcome-panel-4', { back: false }],
  ['welcome-panel-4', 'Then relive it', 'Photos, memories and a shareable recap after every quest.', 'image', 'Get started', '/auth', { back: false }],
  ['auth', 'Welcome', 'Continue with Apple, Google, or an email link.', 'log-in', 'Continue with Apple', '/your-details', { back: false }],
  ['your-details', 'A couple of basics', 'Just your first name and age — nothing else.', 'user', 'Continue', '/notifications-pre-prompt'],
  ['notifications-pre-prompt', 'Stay in the loop', 'Notifications power the waiting room — without them, quests can’t complete.', 'bell', 'Turn on notifications', '/privacy-confirmation'],
  ['privacy-confirmation', 'Quick agreement', 'Confirm the privacy policy and terms to continue.', 'shield', 'Agree & continue', '/survey-intro'],
  ['survey-intro', 'Tell us your vibe', '10 quick questions so quests actually fit your crew.', 'help-circle', 'Start survey', '/survey-question'],
  ['survey-question', 'Question 1 of 10', 'How do you like to spend a free evening?', 'list', 'Next question', '/survey-complete'],
  ['survey-complete', 'You’re all set', 'We’ve got your vibe. Time to find your crew.', 'check-circle', 'Find my crew', '/empty-crew-hub', { replace: true }],
  ['invite-screen', 'Invite your crew', 'Share code A7K2Q9 or send the link to your friends.', 'share-2', 'Done', '/', { replace: true }],
  ['browse-public-crews', 'Public crews near you', 'Same-city crews you’re compatible with.', 'search', 'Open a crew', '/public-crew-profile'],
  ['crew-settings', 'Crew settings', 'Members, budget caps, and anonymous vote-to-remove.', 'settings'],
  ['follow-up-questions', 'A few details', 'Dietary needs, sizing or accessibility — private to you.', 'clipboard', 'Submit', '/waiting-room'],
  ['waiting-room-timeout', 'Quest cancelled', 'Not everyone paid in time. Everyone’s been refunded — no names shown.', 'clock', 'Back to crew', '/', { replace: true }],
  ['step-by-step-instructions', 'The Cloak Bar', 'Ask for the Aventure table. Confirmation #AVTR-4821.', 'map-pin'],
  ['between-stops', 'Next stop in 12 min', 'Gusto 101 · 0.4 km away. Tap to open Maps.', 'navigation'],
  ['restaurant-virtual-card', 'Dining card', 'A Stripe card loaded with the exact dinner budget.', 'credit-card'],
  ['photo-dump', 'Drop your photos', 'Everyone’s shots get saved to this quest.', 'image', 'Upload photos', '/memory-and-recap'],
  ['memory-and-recap', 'Tonight’s recap', 'Photos, a caption, and how everyone rated it.', 'heart', 'Save memory', '/shareable-quest-card'],
  ['shareable-quest-card', 'Share your quest', 'Auto-made card for Instagram & TikTok.', 'share-2', 'Share', '/budget-settlement'],
  ['budget-settlement', 'All settled', 'Unspent budget refunded via Stripe in 2–5 days.', 'dollar-sign', 'Done', '/', { replace: true }],
  ['bucket-lists', 'Bucket lists', 'Personal and crew lists that shape future quests.', 'bookmark'],
  ['invite-link-landing-web', 'You’re invited', 'Zaydaan invited you to a crew on Aventure.', 'download', 'Download Aventure', undefined, { back: false }],
  ['empty-quest-history', 'No quests yet', 'Your finished quests will live here.', 'clock'],
  ['empty-browse', 'No crews nearby yet', 'We’ll surface compatible crews as more people join.', 'search'],
];

for (const [file, title, note, icon, cta, next, opts = {}] of screens) {
  const back = opts.back === false ? 'back={false}' : '';
  const useRouter = cta && next;
  const head = useRouter
    ? `import { useRouter } from 'expo-router';\nimport { Placeholder } from '@/components/placeholder';\n`
    : `import { Placeholder } from '@/components/placeholder';\n`;
  const body = useRouter
    ? `  const router = useRouter();\n  return (\n    <Placeholder\n      title={${JSON.stringify(title)}}\n      note={${JSON.stringify(note)}}\n      icon=${JSON.stringify(icon)}\n      cta={${JSON.stringify(cta)}}\n      onCta={() => router.${opts.replace ? 'replace' : 'push'}(${JSON.stringify(next)})}\n      ${back}\n    />\n  );`
    : `  return (\n    <Placeholder\n      title={${JSON.stringify(title)}}\n      note={${JSON.stringify(note)}}\n      icon=${JSON.stringify(icon)}\n      ${cta ? `cta={${JSON.stringify(cta)}}` : ''}\n      ${back}\n    />\n  );`;
  const content = `${head}\nexport default function Screen() {\n${body}\n}\n`;
  const path = join(APP, `${file}.tsx`);
  mkdirSync(dirname(path), { recursive: true });
  writeFileSync(path, content);
  console.log('wrote', file);
}
console.log(`\n${screens.length} placeholder screens generated.`);
