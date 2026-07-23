#!/usr/bin/env node
/**
 * contrast-check — verifies the WCAG contrast of every text/background pairing
 * in the Aventure design tokens (docs/build-tasks.md, "Design Tokens").
 *
 * Token hex values are read live from apps/mobile/src/constants/theme.ts, so if
 * a token value ever changes, re-running this script re-verifies all pairings.
 *
 * Thresholds: 4.5:1 for body-scale text pairings; 3:1 for the large-text/icon
 * exceptions (>= 24px) explicitly noted in the spec. `border` is decorative
 * (no requirement) and is reported for information only.
 *
 * Usage: node scripts/contrast-check.js   (exit 0 = all pass, 1 = any failure)
 */
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const THEME = path.join(path.dirname(fileURLToPath(import.meta.url)), '..', 'apps', 'mobile', 'src', 'constants', 'theme.ts');

/** Pull `key: '#RRGGBB'` entries out of a `export const <name> = { ... }` block. */
function parsePalette(source, name) {
  const re = new RegExp(`export const ${name} = \\{([\\s\\S]*?)\\} as const;`);
  const m = source.match(re);
  if (!m) throw new Error(`could not find "${name}" in ${THEME}`);
  const out = {};
  for (const [, key, hex] of m[1].matchAll(/(\w+):\s*'(#[0-9A-Fa-f]{6})'/g)) {
    out[key] = hex.toUpperCase();
  }
  return out;
}

function channel(v) {
  v /= 255;
  return v <= 0.04045 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4);
}

/** WCAG relative luminance of #RRGGBB. */
function luminance(hex) {
  const r = channel(parseInt(hex.slice(1, 3), 16));
  const g = channel(parseInt(hex.slice(3, 5), 16));
  const b = channel(parseInt(hex.slice(5, 7), 16));
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}

function contrast(fgHex, bgHex) {
  const l1 = luminance(fgHex);
  const l2 = luminance(bgHex);
  return (Math.max(l1, l2) + 0.05) / (Math.min(l1, l2) + 0.05);
}

const source = fs.readFileSync(THEME, 'utf8');
const palettes = { light: parsePalette(source, 'lightPalette'), dusk: parsePalette(source, 'duskPalette') };

// Every pairing listed in the Design Tokens tables. fg/bg are token keys, or a
// literal hex for the white-on-success-fill pairing. min=null → informational.
const PAIRINGS = [
  // ── Light mode ──────────────────────────────────────────────────────────
  { mode: 'light', fg: 'textPrimary', bg: 'background', min: 4.5, expected: 13.22 },
  { mode: 'light', fg: 'textMuted', bg: 'background', min: 4.5, expected: 5.38 },
  { mode: 'light', fg: 'textMuted', bg: 'surface', min: 4.5, expected: 6.17 },
  { mode: 'light', fg: 'onAccent', bg: 'accent', min: 4.5, expected: 5.18 },
  { mode: 'light', fg: 'success', bg: 'background', min: 4.5, expected: 6.52, note: 'success as text' },
  { mode: 'light', fg: '#FFFFFF', bg: 'success', min: 4.5, expected: 7.47, note: 'white text on success fill' },
  { mode: 'light', fg: 'danger', bg: 'background', min: 4.5, expected: 4.55 },
  { mode: 'light', fg: 'danger', bg: 'surface', min: 4.5, expected: 5.22 },
  { mode: 'light', fg: 'accent', bg: 'background', min: 3.0, note: 'large text/icons >=24px only' },
  { mode: 'light', fg: 'accent', bg: 'surface', min: 3.0, note: 'large text/icons >=24px only' },
  { mode: 'light', fg: 'border', bg: 'background', min: null, note: 'decorative, no requirement' },
  // ── Dusk mode ───────────────────────────────────────────────────────────
  { mode: 'dusk', fg: 'textPrimary', bg: 'background', min: 4.5, expected: 14.34 },
  { mode: 'dusk', fg: 'textMuted', bg: 'background', min: 4.5, expected: 5.43 },
  { mode: 'dusk', fg: 'accent', bg: 'background', min: 4.5, expected: 5.14, note: 'bare accent text allowed in dusk' },
  { mode: 'dusk', fg: 'onAccent', bg: 'accent', min: 4.5, expected: 5.18 },
  { mode: 'dusk', fg: 'success', bg: 'background', min: 4.5, expected: 8.21 },
  { mode: 'dusk', fg: 'onAccent', bg: 'success', min: 4.5, expected: 8.28, note: 'dark ink on success fill' },
  { mode: 'dusk', fg: 'danger', bg: 'background', min: 4.5, expected: 5.53 },
];

const resolve = (mode, key) => (key.startsWith('#') ? key.toUpperCase() : palettes[mode][key]);

let failures = 0;
for (const p of PAIRINGS) {
  const fgHex = resolve(p.mode, p.fg);
  const bgHex = resolve(p.mode, p.bg);
  if (!fgHex || !bgHex) {
    console.log(`ERROR  ${p.mode}: unknown token ${!fgHex ? p.fg : p.bg}`);
    failures++;
    continue;
  }
  const ratio = contrast(fgHex, bgHex);
  const label = `${p.mode.padEnd(5)} ${p.fg} (${fgHex}) on ${p.bg} (${bgHex})${p.note ? ` — ${p.note}` : ''}`;
  if (p.min === null) {
    console.log(`INFO   ${label}: ${ratio.toFixed(2)}:1`);
    continue;
  }
  const pass = ratio >= p.min;
  if (!pass) failures++;
  const drift = p.expected !== undefined && Math.abs(ratio - p.expected) > 0.15
    ? ` (spec table said ${p.expected}:1 — check transcription)` : '';
  console.log(`${pass ? 'PASS' : 'FAIL'}   ${label}: ${ratio.toFixed(2)}:1 (min ${p.min}:1)${drift}`);
}

console.log(failures === 0 ? '\nAll pairings pass their required thresholds.' : `\n${failures} pairing(s) FAILED.`);
process.exit(failures === 0 ? 0 : 1);
