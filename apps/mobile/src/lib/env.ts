/**
 * Boot-time validation of the public env the app is built with (M86).
 *
 * `EXPO_PUBLIC_*` values are inlined at build time, so a bad one is baked into
 * the bundle. Catching it here turns "network request failed" deep inside a
 * screen into one clear message at startup that names the variable.
 */

export type PublicEnv = {
  supabaseUrl: string;
  supabasePublishableKey: string;
};

const HINT =
  'Locally: copy apps/mobile/.env.example to .env. EAS builds: set it with `eas-cli env:set` (see apps/mobile/AGENTS.md).';

function fail(message: string): never {
  throw new Error(`${message}\n${HINT}`);
}

export function validatePublicEnv(raw: {
  url: string | undefined;
  key: string | undefined;
}): PublicEnv {
  const url = raw.url?.trim();
  const key = raw.key?.trim();

  if (!url) fail('EXPO_PUBLIC_SUPABASE_URL is missing.');
  if (!key) fail('EXPO_PUBLIC_SUPABASE_PUBLISHABLE_KEY is missing.');

  let parsed: URL;
  try {
    parsed = new URL(url);
  } catch {
    fail(`EXPO_PUBLIC_SUPABASE_URL is not a URL: "${url}".`);
  }

  const isLocal = parsed.hostname === 'localhost' || parsed.hostname === '127.0.0.1';
  if (!isLocal && parsed.protocol !== 'https:') {
    fail(`EXPO_PUBLIC_SUPABASE_URL must use https outside local development: "${url}".`);
  }
  if (parsed.pathname !== '/' && parsed.pathname !== '') {
    fail(`EXPO_PUBLIC_SUPABASE_URL should be the project root, with no path: "${url}".`);
  }

  // Publishable keys are `sb_publishable_...`; legacy anon keys are JWTs. A
  // secret key here would ship to every device, so refuse it outright.
  if (key.startsWith('sb_secret_')) {
    fail('EXPO_PUBLIC_SUPABASE_PUBLISHABLE_KEY holds a SECRET key. Use the publishable key; never ship a secret in the app.');
  }
  const looksPublishable = key.startsWith('sb_publishable_') || key.split('.').length === 3;
  if (!looksPublishable) {
    fail('EXPO_PUBLIC_SUPABASE_PUBLISHABLE_KEY does not look like a Supabase publishable key.');
  }

  return { supabaseUrl: url.replace(/\/$/, ''), supabasePublishableKey: key };
}
