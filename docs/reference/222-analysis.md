# 222 Design Teardown & Aventure Dark System Spec

Prepared for the Aventure team (Zaydaan + Precious). Research conducted via the Refero MCP connector (app 248, "222," Dating & Relationships / Lifestyle category) plus a supplementary web-based competitive scan. This document is self-contained: Claude Code should be able to execute Section 7 (the design system) and Section 8 (the screen-by-screen change list) without needing to see 222 itself.

**Scope:** the consumer crew app (`apps/mobile`) only. The venue app (`apps/venue`) is a separate product with its own token overrides and is not addressed here.

---

## 0. Coverage: what I could and couldn't access

Refero returned real, substantial data for 222, but with two structural limitations worth stating plainly before trusting anything below:

1. **No video.** Refero's screen tool returns static screenshots only. Everywhere the brief asked about "what animated, what was disabled, what appeared on delay" I could only infer pacing from sequential state pairs (e.g., an empty-input screen and a filled-input screen for the same field, captured as two separate screenshots) or from copy that describes a wait ("tap to continue," "verifying this is a human..."). Every pacing claim below is labeled **CONFIRMED** (a direct visual comparison of two real frames) or **INFERRED** (reasoned from copy/sequence, not seen). I did not fabricate animation detail from generic app-design knowledge.
2. **Flow-step labels frequently didn't match their own screen content.** Refero's `get_flow` tool returns a title/goal/action per step, and independently a screenshot per step. In at least 13 confirmed cases across the two research passes, the *label* described one thing and the *image* showed another (off by 1-3 steps, inconsistent direction). Example: flow 9298's step 18 is labeled "Main invites hub (first load)" but the image is actually the "you are the experientialist" persona-reveal screen; the *real* invites hub is step 20. Every claim below that could be checked against an actual image was checked, and mislabeled steps were corrected and flagged. Claims that rely only on the text label (never image-verified) are marked **TEXT-ONLY, UNVERIFIED**.

Within those limits, coverage by area:

| Area | Coverage | Screens directly image-inspected |
|---|---|---|
| Onboarding narrative (flow 9298) | Good — 11 of ~20 documented steps verified by image; ~62 of the claimed 82 total screens aren't in Refero's export at all | 11 |
| Personality survey (flow 9303) | Good — 10 of 20 documented steps verified by image; ~28 of the claimed 48 total screens aren't exported | 10 |
| Payment / party management (flows 9308, 9310, 9314, 9316, 9320) | Good — flow 9308 truncated server-side at 20 of its claimed 31 steps (confirmed in both `md` and `json` response formats; recovered most of the gap via targeted screen search, but steps 21-31 aren't verbatim-confirmed) | 13 |
| Reveal / post-event / home / account | Good — this was searched exhaustively with multiple query angles specifically because it's the highest-stakes area of the brief | 12+ |
| Group chat, live countdown, group voting | **Exhaustively searched, not found.** Treated as confirmed absent (see Section 4), not merely unsearched. | n/a |
| Competitive scan (Resy, Timeleft, Partiful, Fever, Dice, Luma, Washed Up) | Mixed — Refero has real iOS screen coverage only for Luma; real marketing-site style captures for Partiful and Dice; everything else is web-search-inferred, with confidence graded per app in Section 5 | n/a |

Where a claim is extrapolation rather than observation, it's flagged inline as **[inferred]**.

---

## 1. Pass A — Hierarchy

Per screen: largest element, second largest, the only colored element, the only interactive element(s), count of distinct type sizes. This table is a representative sample spanning every priority area (not all ~140 screens touched by research — the full per-screen data exists in the underlying research if needed later). Rows marked ✓ are image-confirmed; rows marked (text) rely on the flow tool's text description only.

| Screen | Largest | 2nd largest | Only colored element | Interactive element(s) | Type sizes |
|---|---|---|---|---|---|
| ✓ Launch splash | Negative space / bg | Two-figure line-art illustration | None | None visible | 0 |
| ✓ "welcome to 222" | Full-bleed photo | "welcome to 222" caption | Photo itself | None visible | 1 |
| ✓ "this is not a dating app" | Full-bleed photo | Bold+italic caption | Photo itself | None visible | 1 (2 weights) |
| ✓ Phone number (SMS consent) | On-screen keyboard | "please enter your phone number." | None — zero accent anywhere | Text field, forward arrow, keyboard | 3 |
| ✓ Outcome-ready prompt | "Connie, your outcome is ready." | "tap to continue" | None | Implicit whole-screen tap | 3 |
| ✓ Outcome image beat (×2 frames) | Full-bleed photo | — (no text at all) | Photo only | None | 0 |
| ✓ **Real** persona reveal | "experientialist" (bold) | "you are the" (muted) | None | None visible | 2 |
| ✓ **Real** profile / set-cover | Blurred atmospheric bg photo | "connie" (name) | None | Outlined pill button, 7-dot pagination | 4 |
| ✓ **Real** invites hub (home) | Event card title | "INVITES 6" | **Gold "NEW" badge + 1 filled star + red count badges** — the first true accent color in the whole onboarding arc | Filter, wand, share, star row, "+", 3 bottom-nav icons | 5 |
| ✓ Preferences intro | 3-paragraph body copy | "preferences" header | None | Back arrow | 2 |
| ✓ Likert question | Statement text | 1-7 number row | None | 7 numbers + back | 4 |
| ✓ Pets multi-select | Question text | 8-item option list | None (brightness-tiered) | 8 rows + back + skip | 4 |
| ✓ Traits open-text (filled) | On-screen keyboard | Question text | None | Field, back, now-active forward arrow | 4 |
| ✓ Photo verification | Negative space / bg | Retro-computer line illustration | None | None (passive) | 2 |
| ✓ Spending range | Question text | 5-tier $ list ($$ bold/selected) | None (weight, not color) | 5 options + back + forward | 3 |
| ✓ Curation complete | 5-star/sparkle row | "your curation has been refined." | None (stars are cream, not gold) | None visible | 3 |
| ✓ Payment summary | Event title (2-line serif) | "PAYMENT SUMMARY" header | Mustard "NEW" badge | Share, details-expand, "PAY & CONFIRM" | 5 |
| ✓ Payment guidelines (fees) | "PAYMENT GUIDELINES" heading | Body paragraph | None — fee amounts are bold cream, not a hue shift | "I UNDERSTAND" (only control) | 3 |
| ✓ Payment entry (card form) | "link \| email" bar | Card-info input block | **Bright green "link" pill** — the one saturated fintech-style color in the whole app | Card fields, dropdown, checkbox, "CONTINUE" | 4 |
| ✓ Payment entry, error state | Same "link" bar | Card fields (pre-filled) | Green "link" pill + red error line | Same fields + CONTINUE | 5 |
| ✓ Your Party / dining table | "YOUR DINING TABLE" header | Row text (names) | **Red "HASN'T PAID" flag** — the only red on screen | Sort dropdown, invite button, YES/NO toggle | 4 |
| ✓ Decline-reason modal | "why wasn't this experience for you?" | Reason checklist | None — fully monochrome | 9 checkboxes, "RSVP NO" | 4 |
| ✓ Edit parameter (algorithm) | "edit parameter" nav title | Question card | **Green up-arrow "PRIORITIZE" vs red down-arrow "DEPRIORITIZE"** — the only two-hue contrast in the app | Toggle, per-value checkboxes, delete icon | 4 |
| ✓ Account settings (root) | Row labels (flat) | "account" nav title | **None — zero accent anywhere, including the "delete account" row** | 10 rows + back | 3 |
| ✓ IDENTITY dropdown (profile Q&A) | Dropdown menu items | List row titles | Bright green "100%" completion | 6 category items + rows + back | 4 |

**Cross-cutting Pass A finding:** across every screen inspected, 222 never runs more than **one** accent hue live at a time, and most screens (especially the entire onboarding/survey arc, 21 of 21 screens inspected) run **zero** accent color at all. Color is reserved for a small number of functional moments (new/notification, payment warning, algorithm prioritize/deprioritize, one fintech-green "link" button) — never for decoration, never for two accents simultaneously.

---

## 2. Pass B — Chrome inventory

Same representative screen set. "Total" is a rough sum of chrome elements (containers + borders + buttons + badges + icons), included for scanability, not as a precise metric.

| Screen | Cards | Borders | Shadows | Filled buttons | Badges/pills | Icons | Radius | Colors | Total |
|---|---|---|---|---|---|---|---|---|---|
| Launch splash | 0 | 0 | **0** | 0 | 0 | 0 | n/a | 2 | 0 |
| "welcome to 222" | 0 | 0 (1 decorative filmstrip graphic) | 0 | 0 | 0 | 0 | n/a | 1 + photo | ~1 |
| Phone number | 0 | 2 hairline | 0 | 0 | 0 | 1 | OS keyboard only | 1 | 3 |
| Outcome-ready prompt | 0 | 0 | 0 | 0 | 0 | 0 | n/a | 2 | 0 |
| **Real** persona reveal | 0 | 0 | 0 | 0 | 0 | 0 | rounded device corners only | 2 | 0 |
| **Real** profile/set-cover | 1 (outline pill button) | 1 (button stroke) | 0 | **0 — outlined, not filled** | 0 | 1 + 7-dot pagination | fully pill | 2 | ~3 |
| **Real** invites hub | 2 | 2 | 0 | **1 — the only solid-filled button across the entire 21-screen onboarding sample** | 2 (red count badges) | ~12 | large, ~24px | **4** — richest screen by far | ~21 |
| Likert question | 0 | 2 hairline | 0 | 0 (plain text numbers) | 0 | 1 | n/a | 1 | 3 |
| Payment summary | 1 | 1 hairline | 0 | 1 | 1 | 2 | medium box / pill button | 5 | ~5 |
| Payment guidelines | 1 (modal) | 1 hairline | 0 | 1 | 0 | 0 | large modal / pill | 3-5 | ~3 |
| Card entry (payment) | 1 modal + 5 field containers | ~5 hairline + 1 divider | 0 | 2 | 4 card-brand icons | 3 | medium fields / pill buttons | 6 | ~10 |
| Your Party / dining table | 3 | ~3 hairline row dividers, 0 hard borders | 0 | 2 | 2 | ~6 | medium cards / pill | 5 | ~15 |
| Decline-reason modal | 1 | 1 hairline | 0 | 1 | 0 | 9 (one per checkbox) | large card / pill | 3 | ~11 |
| Edit parameter (algorithm) | 2 | 1 hairline | 0 | 2 (Prioritize/Deprioritize, both "filled") | 0 | 9 checkboxes + trash + chevron | medium / pill | 4 | ~14 |
| Account settings (root) | 4 grouped translucent panels | ~9 hairline internal + 4 panel outlines | **0** | 0 | 0 | ~17 (leading icons + chevrons) | ~20px | **2 — the most restrained screen measured** | ~13 |
| IDENTITY dropdown | 2 | 2 | **1 — the only screen in the entire teardown with a real shadow**, used to pop a floating menu off the background | 0 | 2 chips | ~10 | ~24px | 3 | ~14 |

**Two load-bearing findings, confirmed across 30+ screens total (both onboarding-agent and payment-agent samples):**

1. **Shadows are effectively zero everywhere.** The one exception in the entire research set is a floating dropdown menu, where a shadow pops it off a background list — i.e., shadow is reserved for true overlay/z-index separation, never for cards, buttons, or badges sitting flat on the canvas.
2. **Solid-filled buttons are rare and disciplined.** Across the 21-screen onboarding/survey sample, a solid-filled button appears exactly **once**. Elsewhere, "buttons" are bare text, thin-stroke outlined pills, or plain arrow icons. Chrome density rises only once the user reaches transactional screens (payment, invites hub, party management) — narrative/emotional screens stay almost totally bare.
3. **Corner radius is binary**: large rounded-rect for containers (~20-24px), full pill/stadium for every button and badge. Nothing sharp, nothing small-radius. This is a place the Section 7 palette deliberately *diverges* from 222 — see the hypothesis verdict.

---

## 3. Pass C — Information disclosure (the anticipation curve)

This is the highest-value output of the teardown, so it's presented as two ledgers: the onboarding/persona arc, and the venue-disclosure arc (tracked separately because they behave completely differently and that difference is the single most important finding for Aventure).

### 3a. Persona-reveal ledger (flow 9298, in sequence)

| Step | What the user learns | Confirmed? |
|---|---|---|
| 1 | Nothing. Wordless two-figure line-art illustration, dark green, no app name. | ✓ |
| 2 | "when was the last time you met someone by chance?" — theme of serendipity introduced. Still no app name or function. | ✓ |
| 3-5 | Further rhetorical narrative beats ("through new experiences...", "rather than distractions?", "what happened to chance?") — mood-building, zero concrete function disclosed. | text-only |
| 6 | **"welcome to 222"** — app name revealed for the first time, 6 screens in. Still no functional definition. | ✓ |
| 7 | **"this is not a dating app"** — first functional statement, delivered as negation. | ✓ |
| 8 | **"this is not networking"** — second negation. User now knows two things it isn't, zero things it is. | ✓ |
| 9 | "choose chance" — imperative CTA copy signals the passive narrative is ending. | text-only |
| 10 | Phone number + SMS consent — **first concrete mechanic**: the product works via SMS-delivered invites. | ✓ |
| 11-12 | User picks a friend for a specific itinerary ("who would you bring to...") across a 5-step sub-flow; learns choices "help recommendations." | text-only |
| 13 | Processing splash — **confirmed to reuse the exact same illustration as the cold-launch splash**, pixel-for-pixel. Discloses nothing; deliberately blanks the screen. | ✓ |
| 14 | **"Connie, your outcome is ready. tap to continue."** — user's name used for the first time; maximum-anticipation priming with zero payoff yet. | text-only (label), but corroborated |
| 15-17 | **Three consecutive wordless full-bleed mood photographs** (a blurred figure behind a curtain, an architectural staircase, a mountain road) — zero text, pure emotional priming, reveal deliberately withheld a third time. | ✓ (2 of 3 directly viewed) |
| 18 (mislabeled "invites hub" by the tool) | **The real payoff: "you are the" / "experientialist."** Delayed by 3 wordless screens after the "ready" prompt. Single biggest emotional beat in the flow. | ✓ |
| 19 (mislabeled "invite card detail") | Name + persona shown together; new disclosure: **"9 images curated based on your unique psychological profile."** | ✓ |
| 20 (mislabeled "navigation & persistent state") | **The real invites hub**: "INVITES 6" — 6 invites already waiting (pre-seeded social proof), one concrete bookable event card with a reply deadline. This is where narrative mode snaps into transactional utility mode, and where accent color appears for the first time in the entire sequence. | ✓ |

**Pattern:** withhold aggressively for the first 9 screens (no app name, no function), release the *category* of function once (SMS invites), then withhold a second time even harder before the persona payoff (name-drop + 3 wordless photos), then land a two-line typographic reveal in total negative space. The technique is: **strip all chrome to zero, use full-bleed photography as a pacing beat, then land a short serif statement with a two-tier scale (small setup line, large payoff line) centered in empty space.**

### 3b. Venue-disclosure ledger (flows 9308, 9314, 9316 — tracks the actual place, not the persona)

This is the ledger that matters most for Aventure, because it's the one 222 never resolves within any screen Refero has indexed.

| Stage | What's disclosed | What's still withheld |
|---|---|---|
| Invites-list card | Event *category title* only ("dinner & art deco lounge"), a reply deadline | Everything else |
| Event detail (expanded) | Date/time, a **neighborhood** ("TORONTO OSSINGTON" / "TORONTO DORSET PARK - SCARBOROUGH") — never a street address — plus a one-line generic itinerary blurb with zero proper nouns | Venue name, address, who else is at the table (shown as "?" silhouettes) |
| "Your Algorithm" section | "3/3 parameters set" — your own curation inputs are locked in | How matching worked, other people's inputs |
| Your Party / dining table | Your own unpaid flag (red "HASN'T PAID"), your assigned +1's name | The rest of the table stays anonymous silhouettes; still no venue name |
| Payment summary | Itemized cost ("experience ticket CA$28.22" + "curation fee CA$22.00"), a generic amenities line ("use of courts, rackets, and lounge") | Still no business name or address, **even at the moment of financial commitment** |
| Payment guidelines modal 1 | An absolute cancellation deadline ("cancel by saturday, jan 3rd") | — |
| Payment guidelines modal 2 | The critical line: **"if you cancel 1 hour after location details are sent, you'll be automatically charged..."** — this confirms a separate, later, time-gated reveal of the actual address exists in the product | The reveal screen itself. Not found anywhere in Refero's index despite exhaustive search. |
| Decline-with-feedback | Structural reasons only ("already have plans," "time," "day") | Venue name never surfaces as a reason category either |

**Conclusion, stated plainly: across every screen captured, in every flow, at every stage including the moment of payment, 222 never once shows an actual venue name or street address.** The guidelines copy proves a day-of address reveal mechanic exists, but that screen isn't in Refero's index, so its craft (is it a countdown? a push notification? a map pin that unlocks?) is unknown, not merely unimpressive. **222 spends its entire disclosure budget on the user's own persona (released once, ceremonially, in onboarding) and spends nothing on the venue (never released within any indexed screen).** That is the exact inverse of what Aventure should do, and it's the clearest opening in the whole teardown — see Section 4.

---

## 4. 222's weaknesses and our opportunities

Answering the brief's specific probes, each grounded in the research above, not assumption.

### Group state — 222 matches strangers; what do they have for existing groups?
**Nothing, structurally.** Every decision point captured is single-user: RSVP YES/NO is one person's toggle, payment is entered by one card-entry modal with no bill-splitting or per-person share concept (confirmed absent — contrast with other apps surfaced incidentally in the same research, like District, which has an actual split-payment modal), and +1/invite management is one person acting alone. There is no "crew" object in 222's data model at all — it can't have group features because its whole premise is individual strangers matched to a curated table. **This isn't a weaker version of a crew feature. It's an absent category.**

**Opportunity:** Aventure already has the object 222 lacks (a crew that persists across quests). Every screen that touches the crew as a unit (quest-vote, waiting-room, quest-command) should visually assert "this is a group of people who chose each other," not "this is a solo booking." Concretely: keep the AvatarRow overlap treatment prominent and don't shrink it in the new system, since it's the one component 222 has no equivalent of.

### Group chat — do they have one, is it any good?
**No.** Exhaustively searched (multiple query variants across two separate research passes). The only messaging surface anywhere in 222 is a single "TEXT CONNIE" button that deep-links to text *one specific named guest* — not a persistent thread, not group-visible. Support contact is the same 1:1 pattern.

**Opportunity:** Aventure's `quest-command` screen already has a "Crew chat" tab with no 222 analog to react to or differentiate from — this is genuinely blank territory. Design it calm and utility-grade (surfaceRaised bubbles, no accent color) precisely because it's ambient/frequent, while accent stays reserved for rare, meaningful moments (see Section 7 rules). Don't over-decorate the one feature 222 conspicuously lacks; let its mere existence be the differentiator.

### Voting or collective decisions — how do they handle it, or avoid it?
**They avoid it entirely — confirmed, not inferred.** No screen anywhere shows a consensus mechanic. RSVP, +1 selection, table choice, and the "design your algorithm" preference tuning are all individually-scoped actions with zero visible interaction with other people's inputs.

**Opportunity:** `quest-vote` (real-time, majority-wins, ties-go-cheaper) is Aventure's own invention with no template to borrow or avoid cloning. Treat the leading option's progress-bar fill as the *only* accent-colored element on that screen (currently it alternates between primary and success depending on selection state — see Section 8 for the fix), and consider a Reanimated width-transition on the bar so a friend's vote landing while you're looking at the screen visibly moves — a "happening right now among people you know" cue 222 has no reason to ever build.

### Live state — static invitation, or does it feel like something happening now?
**Static.** The only time-pressure device found anywhere is an absolute calendar date in body copy ("cancel by saturday, jan 3rd") plus a relative fee-trigger described in prose ("1 hour after location details are sent"). No ticking countdown, no live progress indicator, no real-time anything was found in any of the ~35 screens inspected across both payment-adjacent research passes.

**Opportunity:** `waiting-room` already has a live countdown (`18:42:09`) and a paid/idle avatar-ring roster 222 cannot show (222 only ever reveals *your own* paid status; everyone else on your table is an anonymous "?" even at the moment you pay). This is Aventure's strongest, most defensible differentiator in the entire teardown. Section 7's rule that primary accent is reserved for "CTA, live state, countdown, and reveal" exists specifically to protect this screen's impact — don't dilute it by using the same accent color decoratively elsewhere.

### Post-event loop — how strong is the return path into the next booking?
**Nonexistent.** Searched explicitly with three query variants; nothing found for app 248 — no photo upload, no venue rating, no recap, no rebooking CTA. The nearest adjacent thing is a gamified "become a curator" 5-star progress gate tied to cumulative attendance count, which is a loyalty-tier mechanic, not a memories feature.

**Opportunity:** Aventure's Phase 7 (photo dump, memory & recap, shareable quest card) has zero competitive template to react to, positively or negatively. Design it as its own thing; no risk of reading as a 222 clone here because there's nothing to clone from or avoid.

### Payment tension — countdown, deadline, or window surfaced?
Already covered above: **no live countdown anywhere in 222.** Static absolute dates and a prose-described relative fee trigger only. This is unclaimed territory for Aventure's 24-hour escrow countdown, and it's the single cleanest place in the whole spec to let the primary accent color do real emotional work.

### What would break for a 6-person friend group vs. 6 strangers?
The entire "Your Party" screen would break: it's built around *you* plus an anonymous "4 closest matches" silhouette block, because 222 has no reason to name people you didn't choose. A friend-crew app needs the opposite: every member named and visually present at all times (which Aventure's AvatarRow already does), not silhouettes revealed progressively.

---

## 5. Competitive scan findings

Researched: Resy, Timeleft, Partiful, Fever, Dice, Luma, Washed Up (plus Posh, surfaced incidentally). Confidence is graded per app since public design documentation for several of these is thin.

| App | Dark/Light | Primary accent | Typography | Chrome | Imagery | Confidence |
|---|---|---|---|---|---|---|
| Partiful | Light, white canvas | Black only; no colored CTA — gradients are decorative content, not chrome | Custom rounded-geometric display + clean sans, no serif | Moderate — real shadows, 12px radius, pill badges | Photography + heavy custom illustration/collage invitation art | **Refero-verified** (real marketing-site style capture) |
| Dice | Marketing site: light, stark monochrome. App: commonly understood dark-leaning | Near-none; tiny neon-green highlight | Oversized (106px) compressed poster display + technical mono-ish sans, no serif | Minimal/flat — 4px radius, explicitly no shadows | Type-only / poster-led | Refero-verified for marketing site; **web-inferred, low confidence** for in-app theme |
| Luma | **Genuinely both** — saturated purple/blue/pink gradient event pages, light-beige onboarding | No fixed brand color; gradient is per-event and arbitrary | Clean sans + a casual handwritten face on some cards | Light-moderate, rounded, no heavy shadow | Illustration (3D icon clusters) + photography | **Refero-verified**, real iOS screens, best-covered app in the scan |
| Resy | Light | Coral-red, used sparingly | Sans body, distinctive slab/serif on restaurant names (unconfirmed) | Light, rounded photo cards, minimal borders | Photography-led | Web-inferred, moderate confidence |
| Fever | Light | Vivid pink-to-purple gradient | Bold condensed sans | Denser/busier — badges, carousels, promo banners | Photography-heavy | Web-inferred, low-moderate confidence |
| Timeleft | Light | Warm coral-terracotta (notably close to Aventure's *current* light palette) | Friendly rounded sans | Likely minimal | Illustration-led onboarding | **Low-confidence guess** — no visual source could be verified |
| Washed Up | Light | Warm neutral/earth tones, no single saturated accent | Modern sans, bold headlines | Minimal, generous whitespace, diamond separators | Photography-led, explicitly anti-stock | Web-inferred, moderate confidence |
| Posh | Unconfirmed | Unconfirmed | Unconfirmed | Unconfirmed | Vertical algorithmic video/photo feed (per reviews) | Low-confidence guess |

**Where 3+ apps converge (real category norms):**
1. **Light, white-dominant UI is the category default**, not dark. Only Luma runs genuinely dark, and its dark is saturated/colorful party-energy, not desaturated/minimal.
2. **Photography (or user-generated content) carries the interface** everywhere except Dice. None of these apps run 222's type-only, image-sparse system.
3. **Sans-serif is the category's default brand voice.** Zero apps in this set use a serif display identity as their primary brand signal except 222 (and, currently, Aventure's Fraunces).
4. **Rounded, soft-shadowed cards are more common than flat/shadowless surfaces** — Dice is the one clear exception.

**Where only 222 (or one other app) does something unusual — safe to differ from:**
222's combination of dark + cream-serif + gold-accent + zero-shadow + near-zero-imagery has no analog in this set at all. It's a singular, deliberately editorial bet, not a convention to imitate for its own sake.

**Whitespace opportunities for Aventure, independent of the hypothesis:**
- No app pairs a warm serif identity with photography-forward density. The serif player (222) goes minimal/dark/image-sparse; every photo-forward player goes sans-serif. Fraunces-plus-real-photography is currently unclaimed.
- No app makes **the group itself** — its size, its composition, its familiarity — a first-class visual element. Partiful shows modest avatar rows; nobody else does more.
- No app ties its visual identity to time-of-day narratively. Luma does arbitrary per-event gradients, not a golden-hour-into-night story. This is a genuine, unclaimed differentiator if it's built out with intention rather than dropped for a generic dark mode — see the verdict below.

---

## 6. Verdict on the hypothesis: **modified, not confirmed as-is**

Going through the hypothesis line by line against the actual evidence:

**Survives contact, keep as-is:**
- Dark base with a restrained, semantic-only color system. Strongly validated: 222 runs zero accent color on 21 of 21 onboarding screens inspected, and never more than one accent hue live anywhere, on any of the ~35+ screens inspected across every research pass. This isn't a stylistic guess, it's the single most consistent, empirically-confirmed pattern in the entire teardown.
- No shadows. Confirmed on effectively every screen (one exception, a floating dropdown menu, out of 30+ inspected) and independently reinforced by Dice's explicit shadowless philosophy in the competitive scan. Two unrelated data points agreeing is strong evidence.
- One large element per screen, everything else recedes. Confirmed by Pass A across the whole onboarding arc.
- A type-only reveal treatment for the moment that matters. Confirmed as buildable and proven-effective by 222's actual reveal sequence, though see the modification below on *what* it should reveal.
- Accent reserved for CTA, live state, countdown, and reveal specifically. This maps precisely onto Aventure's own strongest, most-differentiated screens (`waiting-room`, `quest-vote`, `quest-reveal`) — the exact places 222 has *no equivalent feature at all* to react to, per Section 4.

**Needs correction, don't ship as originally stated:**
- **The reasoning ("users open it at 9pm, high contrast reads expensive") is real but incomplete, and the competitive scan is the reason why.** Dark is not a category convention — it's specifically *222's* bet, confirmed by the scan (Resy, Partiful, Fever, Washed Up all light; even Luma's "dark" is a different species, saturated and colorful rather than desaturated and minimal). Going dark moves Aventure *away* from the category default (fine, differentiation is good) but *toward* 222 specifically on that one axis (risky, given the brief's explicit mandate that a 222-reading clone loses by default). The fix isn't to abandon dark, it's to diverge hard on every other axis so the dark-mode decision reads as "this is what our product needs" rather than "this is what 222 does." Concretely: a warm near-black (brown/umber undertone), not 222's cool forest-green-black; a small, tightened radius (222 runs large/pill everywhere — going small-radius is a clean, confirmed point of difference, not a point of collision); and an accent hue that's a rotated, intensified version of Aventure's *existing* terracotta rather than a new gold/amber that would sit uncomfortably close to 222's actual gold accent.
- **"Cards become hairline dividers" overstates what 222 does.** 222's actual technique is tonal blocking — a translucent, slightly-lighter panel fill against the dark canvas, with hairline borders only where two panels truly need a seam — not bare rules replacing every container. Section 7 uses tonal surfaces (`surfaceRaised`) plus sparing hairlines, which is closer to the real evidence and still achieves the chrome reduction the brief wants.
- **"Badges become text with a hairline border" doesn't match 222's actual practice.** 222 uses small solid-filled pills for true status (paid/unpaid, new, priority) — it just uses them rarely. The fix: keep filled pills for genuine status semantics, and reserve bare tracked-caps text (no fill, no border) for low-stakes category labels only. This is a more precise, evidence-backed version of the same instinct, not a rejection of it.
- **Radius: 6px is more severe than 222 ever goes** (222 runs large/pill exclusively) but softer values fight the "reduce chrome, feel serious" goal. Landing on 8px keeps the tightening the brief wants while staying legible against Fraunces' soft serif curves, and — usefully — differs from *both* 222's large-pill language and Aventure's current soft 14-16px, so it reads as "ours," not "borrowed."
- **The reveal should point at the venue, not stay abstract.** 222's proven reveal technique (withhold, use atmosphere as a pacing beat, land a two-tier typographic payoff) is real and worth adapting — but 222 never once uses it on the thing Aventure's whole hook depends on (a place). Aventure has zero photography today, so the "atmosphere" beat can't be a curated photo the way 222 does it; Section 8 proposes a buildable substitute (an animated warm-bloom gradient intensifying briefly before the venue name resolves) that gets some of the same held-breath pacing without requiring an image, and should be upgraded to real photography-led pacing the moment venue photography exists, per the brief's own instruction to degrade gracefully.

**Overturned:**
- Nothing in the hypothesis is wrong in spirit. The verdict is "keep the bet, correct the specific numbers so the result is Aventure's own dark system rather than 222's palette with the serial numbers filed off."

---

## 7. The final design system

This section is written to be executed directly. All hex values below were computed and contrast-checked (WCAG relative-luminance formula), not eyeballed — ratios are stated exactly.

### 7.1 Why the palette is shaped this way (one paragraph, then the tokens)

The base hue is warm near-black with a brown/umber undertone, deliberately *not* green, so it doesn't collide with 222's cool forest-green dark even though both are "dark." The one accent is a rotated, intensified version of Aventure's *existing* terracotta primary (`#E2693E`) rather than a new gold — this keeps brand continuity (the old light-mode terracotta literally becomes the new "pressed" state) and avoids sitting next to 222's actual gold/mustard accent. Jade (`secondary`) is retired from chrome duty entirely: 222's own evidence shows zero colored header/nav bars anywhere (every header inspected is plain text over the same canvas), and the brief asks for reduced chrome — so the background now extends straight through the header. Jade's hue survives only as the desaturated base of the `success` semantic token, since that role already descended from the same green family.

### 7.2 Semantic tokens

| Token | Hex | Role |
|---|---|---|
| `background` | `#17130F` | App canvas. Warm near-black, umber undertone. Never a flat, uniform field on primary content screens — pair with a faint radial warm-bloom gradient (see 7.6). |
| `surfaceRaised` | `#221C16` | Cards, panels, tab bar. One tonal step up from background — no border by default. |
| `surfaceSunken` | `#100D0A` | Input wells, inset/recessed areas, code-style fields. One step down from background. |
| `textPrimary` | `#F3E9DD` | Body copy, headlines, primary content. Warm ivory, never pure white. |
| `textSecondary` | `#C9BBAA` | Supporting copy, secondary labels. |
| `textMuted` | `#9A8A79` | Timestamps, tertiary metadata, placeholder text. |
| `primary` | `#FF7A45` | The one accent. CTA fills, live/active state, countdown numerals, reveal-moment text. |
| `primaryPressed` | `#E2693E` | Pressed/active state of primary — this is Aventure's *current* light-mode terracotta, kept as a brand thread. |
| `onPrimary` | `#1A120A` | Text/icons on top of `primary` or `success` fills. Never white on either — see 7.4. |
| `accent` | `#FF7A45` | Same hex as `primary`, by design — a second token name only so "the one saturated color" can be referenced in non-button contexts (glow, live dot, countdown) without implying a second hue could ever be introduced. |
| `success` | `#8FBB9C` | Confirmed / paid states, avatar "paid" ring. Desaturated sage — descended from the retired jade, not from `primary`. |
| `onSuccess` | `#1A120A` | Text on `success` fills (same dark ink as `onPrimary`, not white). |
| `warning` | *(not introduced)* | Not defined — the brief's "semantic colors only otherwise" is best served by keeping `danger` as the only new semantic beyond what exists; use `primary` for anything urgency-adjacent that isn't destructive. |
| `danger` | `#CE7A5E` | Errors, destructive actions, "hasn't paid" flags, waiting-room timeout / auto-refund state. Muted brick-ember, clearly distinct from `primary`'s brighter orange. |
| `border` | `#33291F` | Hairline strokes on inputs, unselected outlined cards/buttons. Decorative — no contrast requirement, matching the existing Aventure rule that dividers carry no accessibility burden. |
| `borderStrong` | `#4A3C2C` | Selected/active card outline, focus rings — pair with a faint `primary` glow for the selected state on `quest-vote`. |
| `divider` | `#241D16` | Passive hairline row separators inside lists/panels — subtler than `border`. |
| `overlay` | `rgba(10,8,6,0.6)` | Modal backdrop. |
| `scrim` | `rgba(15,11,8,0.55)` | Gradient scrim for text-over-imagery legibility, for when venue photography exists. |
| `tabBarBackground` | `#221C16` (= `surfaceRaised`) | Bottom tab bar fill, hairline top border in `divider`. |
| `tabBarActive` | `#FF7A45` (= `primary`) | Active tab icon/label. |
| `tabBarInactive` | `#9A8A79` (= `textMuted`) | Inactive tab icon/label. |
| `statusBarStyle` | `light` | Light-content status bar icons. **No change from today** — `Screen` already hardcodes `<StatusBar style="light" />`, which was already correct for a dark canvas. |

### 7.3 Retired token

`secondary` (jade `#138A6B`) is retired from all chrome duty (headers, nav fills, secondary buttons). Its hue lives on only inside `success`. If any screen currently branches on `palette.secondary` for a non-chrome reason, replace with `surfaceRaised` (neutral) or `success` (if the intent was genuinely "positive/confirmed"), not a new color.

### 7.4 Contrast check (computed via WCAG relative-luminance formula)

| Pair | Ratio | Passes 4.5:1 body text? |
|---|---|---|
| `textPrimary` on `background` | 15.41:1 | Yes, comfortably |
| `textSecondary` on `background` | 9.83:1 | Yes |
| `textMuted` on `background` | 5.53:1 | Yes |
| `textMuted` on `surfaceRaised` | 5.05:1 | Yes (this is the tighter of the two — `textMuted`'s exact value was chosen specifically to still clear 4.5:1 against the lighter of the two surfaces, not just against `background`) |
| `textPrimary` on `surfaceRaised` | 14.06:1 | Yes |
| `onPrimary` on `primary` | 7.16:1 | Yes, exceeds AAA (7:1) |
| `onSuccess` (`onPrimary`) on `success` | 8.60:1 | Yes |
| `primary` on `background` (icons / large text) | 7.15:1 | Yes |
| `danger` on `background` | 5.78:1 | Yes |
| `border` on `background` | 1.30:1 | N/A — decorative, no requirement (matches existing Aventure rule) |
| **White on `primary` (rejected)** | **2.59:1** | **Fails.** Confirms the existing Aventure rule ("never white text on the accent, always dark ink") must carry forward unchanged into the dark system. This is the same AA trap the light-mode system already learned to avoid; the fix (`onPrimary`, not white) is identical. |

### 7.5 Typography

Font families are unchanged: **Fraunces** for display, **Satoshi** (Inter as the current stand-in) for body/UI. The brief puts type *scale* in scope while keeping *positions* fixed, so sizes move, layout doesn't.

| Role | Font / weight | Size | Line height | Tracking | Case | Used for |
|---|---|---|---|---|---|---|
| `displayHero` **(new)** | Fraunces 700 | 44px | 48 | -0.5pt | Sentence | Reserved for true climax moments only — the venue name on `quest-reveal`, and nowhere else. Max 1-2 screens in the whole app should ever use this size. |
| `display` | Fraunces 700 | 36px *(was 32)* | 40 | -0.3pt | Sentence | Main screen headlines. |
| `section` | Fraunces 600 | 22px | 27 | -0.1pt | Sentence | Section headers within a screen. |
| `crew` | Fraunces 600 | 16px | 21 | 0 | Sentence | Serif-emphasis inline text (names, quest titles in lists). |
| `body` | Satoshi 400 | 16px | 22 | 0 | Sentence | Body copy. |
| `secondary` | Satoshi 400 | 14px | 19 | 0 | Sentence | Supporting copy. |
| `button` | Satoshi 500 | 15px | 20 | 0 | Sentence | Button labels. |
| `caption` | Satoshi 400 | 12px | 16 | 0 | Sentence | Timestamps, fine print. |
| `label` | Satoshi 500 | 11px | 14 | **1.2pt** *(was 0.8)* | UPPERCASE | Metadata, eyebrow labels, section eyebrows. This role already matched the hypothesis's "wide-tracked uppercase metadata" instinct before this spec — it's being extended, not invented. |

**Discipline rule, not a scale change:** no single screen should show more than 3-4 of these sizes at once, and never two sizes within 2px of each other on the same screen (this is what "no mid-sized type" actually means in practice — it's a usage rule, not a request to delete scale steps genuinely needed elsewhere in the product).

### 7.6 Radius, chrome, and rules

| | Value | Was |
|---|---|---|
| `radius.button` | **8px** | 14px |
| `radius.card` | **8px** | 16px |
| `radius.input` | **8px** | 12px |
| `radius.pill` | 100px, unchanged | 100px |

8px, not the hypothesis's 6px: tight enough to clearly differ from Aventure's old soft 14-16px *and* from 222's large/pill-only language, but not so severe it fights Fraunces' soft serif curves. Pill (100px) is preserved but its use is now restricted to genuine status chips, avatar rings, and the tab-segmented-control shape — never a general "rounded card" shape.

**Rules:**
- **Shadows:** none, anywhere, ever. If depth is needed, use a tonal step (`background` → `surfaceRaised` → a faint `borderStrong` outline), never `elevation`/`shadowOpacity`.
- **Max elements per screen:** one dominant element (usually `displayHero` or `display` text, or the primary CTA), 2-3 supporting elements, everything else recedes to `label`/`caption` scale. If a screen has two `section`-or-larger text blocks competing for attention, cut one.
- **When `primary`/`accent` may appear:** the primary CTA fill; live/active status (avatar "active" ring, a "LIVE" tag, the active tab); countdown numerals; reveal-moment display text; unread/new notification dots. Never as a decorative flourish, never as a second button style, never as a section-header color, never twice on the same screen for two unrelated purposes.
- **What replaces cards:** tonal blocking. `surfaceRaised` fill, no border by default. Add a `border` hairline only where two adjacent surfaces genuinely need a seam (e.g., stacked list rows). Add `borderStrong` (+ a faint `primary` glow) only for a selected/active state, such as the chosen option on `quest-vote`.
- **What replaces badges:** for true status (paid/unpaid, live, new, countdown-critical), keep a small solid-filled pill (`success`/`primary`/`danger` fill, `onPrimary`/`onSuccess` text) — 222 does exactly this, just rarely. For low-stakes category tags, drop the fill and border entirely and use bare `label`-scale text — this is where the original hypothesis's "text with hairline border" instinct survives, scoped down to the cases where 222's own evidence doesn't contradict it.
- **Header/nav:** no colored fill. Background extends straight through — matches 222's own header pattern (confirmed: every header screen inspected across every flow shows plain text over the same canvas, zero colored bars) and directly serves the brief's "reduce visual chrome" instruction.
- **Button variants collapse from three to two:** `primary` (filled, `primary`/`onPrimary`) for the one CTA per screen, and a single quiet `outline` variant (`border` stroke, `textPrimary` label, transparent fill) that merges the old `secondary` and `ghost` — 222 never runs more than one filled button per screen, and neither should Aventure.
- **Background bloom [inferred, not directly evidenced by 222]:** on primary content screens (not utility screens like settings/forms), pair `background` with a faint radial `primary`-tinted gradient via `expo-linear-gradient`, low opacity (roughly 6-10%), anchored top-center, fading to flat `background` within the first 40% of screen height. This is the one piece of the system not drawn from 222's evidence — it's a reasoned extrapolation from the brief's own "never a flat field" instruction and the "Golden Hour, after dark" narrative frame (a suggested name for this system: the day's golden-hour gradient concept surviving into its dark counterpart, rather than being abandoned for a flat dark mode). Buildable entirely with `expo-linear-gradient`; no new dependency.

---

## 8. Screen-by-screen change list

### 8.1 Global component changes (apply automatically to all 42 screens via `theme.ts` and `ui.tsx`)

| Component | Change |
|---|---|
| `Screen` | `bg` prop defaults to `background` (was `palette.bg`). Add the optional bloom gradient (7.6) behind primary-content screens only. `StatusBar style="light"` unchanged. |
| `AppHeader` | Fill removed entirely (was jade `secondary`) — background shows through. Wordmark/title → `textPrimary`. Back chevron → `textPrimary`. Bell icon → `textMuted`, notification dot → `primary`. |
| `Button` (`primary`) | Fill `primary`, label `onPrimary`, `radius.button` = 8. |
| `Button` (`secondary`/`ghost`) | Collapsed into one `outline` variant: transparent fill, `border` stroke, label `textPrimary`. |
| `Card` | Fill `surfaceRaised`, no border by default, `radius.card` = 8, no shadow. |
| `Pill` (status) | `active`/paid → `success` fill + `onSuccess` text. `waiting`/urgent → `primary` fill + `onPrimary` text. `none`/idle → `surfaceRaised` fill + `textMuted` text (was `divider` fill). |
| `Avatar` / `AvatarRow` | Ring colors: active → `primary`, paid → `success`, idle → `border` (was `divider`). Fill colors (`avA`-`avD`) need a dark-safe re-tint — desaturate each slightly and verify against `surfaceRaised`, since they currently assume a white card background. |
| `SectionLabel` | `textMuted`, same uppercase/tracked treatment, tracking bumped to 1.2pt per 7.5. |
| Inputs (implicit, not yet componentized) | Fill `surfaceSunken`, `border` stroke, `radius.input` = 8, value text `textPrimary`, placeholder `textMuted`. |
| Tab bar | Fill `tabBarBackground`, hairline top border `divider`, active `tabBarActive`, inactive `tabBarInactive`. |

The rest of this section only calls out what's *additional* to the global swap above. Where a screen has no special note, the global retokening is the entire change (colors and chrome only, per the brief, no layout changes).

### 8.2 Phase 1 — Onboarding

| Screen | Change |
|---|---|
| `splash` | Standard retokening. If any brand mark/illustration currently assumes a light background, verify it reads on `background`. |
| `welcome-panel-1` to `-4` | Standard retokening. These are the app's first impression — apply the bloom gradient (7.6) here even though they're closer to "narrative" than "utility," since first-open deserves the same atmosphere as the reveal. |
| `auth` | Standard retokening. No explanation copy today — keep it that way, matches 222's own restraint at this exact step (222's phone-number screen also carries zero accent color and minimal chrome). |
| `your-details` | Standard retokening. |
| `notifications-pre-prompt` | Standard retokening. This screen exists to explain *why* notifications matter before the OS dialog fires — keep its one CTA in `primary`, nothing else colored. |
| `privacy-confirmation` | Standard retokening. Two checkboxes stay `border`-stroke outline until checked, then `primary` fill — no other color. |

### 8.3 Phase 2 — Personality Survey

| Screen | Change |
|---|---|
| `survey-intro` | Standard retokening. |
| `survey-question` (template, ×10) | Standard retokening. Progress bar: filled portion `primary`, track `divider`. Selection state on any option (rating, multi-select, etc.) should use weight/opacity shifts first and `borderStrong` second, reserving `primary` fill for the single confirmed answer only, if design allows, mirroring 222's own confirmed pattern (222 marks its spending-tier selection with bold/bright weight, not a color change, everywhere in the survey). |
| `survey-complete` | Standard retokening. This is a good candidate for the `displayHero` size on the headline text, as a small-scale rehearsal of the bigger `quest-reveal` treatment. |

### 8.4 Phase 3 — Crew Formation

| Screen | Change |
|---|---|
| `crew-hub` (home) | Standard retokening plus tab bar changes (8.1). This is Aventure's most-seen screen, equivalent to 222's invites hub — the one place 222 finally introduces accent color after 20 screens of restraint. Keep the same discipline: `primary` appears here for the primary CTA and any "new"/live indicators only, nothing else. |
| `create-a-crew` | Standard retokening. |
| `invite-screen` | Standard retokening. The 6-char code display is a good candidate for `label`-scale tracked treatment in `textPrimary` on a `surfaceSunken` well, echoing 222's card-brand-style input chrome. |
| `join-via-code` | Standard retokening. |
| `browse-public-crews` | Standard retokening. Compatibility percentage is a semantic value — use `success` only if it represents a genuinely positive match signal, not decoratively. |
| `public-crew-profile` | Standard retokening. |
| `crew-profile` | Standard retokening. |
| `crew-settings-and-governance` | **Special case.** This screen includes the anonymous vote-to-remove flow, a mechanic 222 has no equivalent of (222 has no crew governance at all — no removal, no voting, single strangers matched by algorithm). Treat it like 222 treats its own most serious screens: 222's account settings and delete-account row run **zero accent color anywhere**, including on destructive actions. Follow that precedent here — no `primary`, no `danger` until the literal final destructive confirmation, pure `textPrimary`/`textMuted` hierarchy otherwise. This keeps the app's one accent color meaningful by *not* spending it on tension that isn't the good kind. |

### 8.5 Phase 4 — Quest Initiation & Payment

| Screen | Change |
|---|---|
| `quest-initiated` | Standard retokening. Pushed to all members the instant the leader starts — a good moment for the `primary` "live" treatment on whatever indicates it just happened. |
| `budget-tier-selection` | Standard retokening. Private per member — no color needed to signal privacy, just keep it visually quiet (no accent) so it doesn't compete with `quest-vote` next in the sequence. |
| `quest-vote` | **Special case, see Section 4.** Currently the leading option's progress-bar fill alternates between `palette.primary` (if selected by me) and `palette.success` (if not) — this conflates "my choice" with "success/paid," two different semantics that should stay separate in the new system. Fix: track fill is always `primary` for the leading option regardless of who selected it, `divider`-toned for others; the *card border* (not the bar) is what shows `borderStrong` + `primary` glow for "this is the one I picked." Real-time updates (a friend's vote landing) are a genuine differentiator 222 has no equivalent of — consider a brief Reanimated width-transition when the bar changes. |
| `follow-up-questions` | Standard retokening. |
| `waiting-room` | **Special case, see Section 4 and 7.6 — this is the flagship screen for the accent color.** Countdown numerals (`18:42:09`) currently render in default `display` color — switch to `primary`, since "countdown" is explicitly one of the four sanctioned uses of the accent. `AvatarRow` paid/idle ring logic already exists and needs no new mechanic, only re-tinting per 8.1. The "3 of 5 paid" line is a genuine structural advantage over 222 (which never shows a full table's payment status, only your own) — consider lifting it from `secondary` to `body` weight to give it slightly more presence, since group transparency is core to Aventure's trust story in a way it structurally can't be for 222. |
| `waiting-room-timeout` | Standard retokening, with `danger` used for the auto-refund/cancellation messaging (this is the one screen where `danger` is the dominant, not incidental, semantic). No names revealed on cancellation — keep that behavior, it's already correct and happens to match 222's own restraint around failure states (222's decline-reason and payment-error screens are also fully monochrome, no color drama around failure). |
| `ai-booking-in-progress` | Standard retokening. Currently spec'd as pulsing avatars + fading status text, ~60-90s. This is close in spirit to 222's own processing-splash technique (222 literally reuses its launch-screen illustration as a loading state rather than a generic spinner) — if Aventure doesn't already reuse a brand illustration here, consider it; 222's evidence suggests it reads as more intentional than a spinner. Fading text lines should use `textMuted` → `textPrimary` transitions, not color changes. |

### 8.6 Phase 6 — Quest Reveal & In Progress

| Screen | Change |
|---|---|
| `quest-reveal` | **The flagship screen of the whole spec — see Section 6's verdict.** Current implementation (read directly from source) is a plain `AppHeader` + small `label` ("Your quest is ready") + `display` title + `body` description + a stack of numbered white `Card`s. Structurally keep everything (no layout change, per the brief), but: (1) promote the quest/venue title to `displayHero` (44px) — this is one of the 1-2 screens in the whole app allowed to use it; (2) the "Your quest is ready" eyebrow gets `label` treatment in `primary` (one of the four sanctioned accent uses); (3) stop cards move from white `Card` to `surfaceRaised` tonal blocks, numbered badges fading from `primary` (stop 1, "now") toward `textMuted` (later stops) to visually sequence "now vs. later," a distinction 222 never needed since it has no multi-stop itinerary reveal; (4) **add a brief pre-reveal beat**: a 400-600ms `expo-linear-gradient` warm bloom that intensifies behind the title as it resolves (buildable with Reanimated + `expo-linear-gradient`, no new dependency) — this substitutes for 222's photography-driven withhold-then-release pacing, which Aventure can't do yet with no venue photography. Revisit with real photography the moment it exists, per the brief's own degrade-gracefully instruction. This screen is where Aventure gets to do something 222 never once does in any indexed screen: reveal an actual place. |
| `quest-command-centre` (`quest-command`) | Three tabs (Now / Full quest / Crew chat) — standard retokening per tab: <br>• **Now** — reservation `Card` → `surfaceRaised`; the single "Navigate" CTA stays `primary`. <br>• **Full quest** — current-stop card gets `borderStrong` + `primary`-tinted "NOW" label; upcoming stops stay `surfaceRaised`/`textMuted`, matching the same now-vs-later sequencing logic as the reveal screen. <br>• **Crew chat** — **special case, see Section 4.** 222 has zero equivalent of this tab. Keep it deliberately calm: message bubbles `surfaceRaised` fill, `textPrimary` text, sender-initial avatars re-tinted from the existing `avB`-style fill colors for dark-surface legibility. No `primary` anywhere in the chat body itself — reserve it only for an unread-message dot on the tab control, so the app's one accent color stays rare and doesn't get diluted by a feature that's used constantly. |
| `step-by-step-instructions` | Standard retokening. |
| `between-stops` | Standard retokening, with one flag: this screen is explicitly used outdoors on a shared phone and needs to stay "outdoor-readable." Double-check `textSecondary`/`textMuted` against `background` in direct sunlight conditions specifically — the computed contrast ratios in 7.4 assume typical viewing conditions; if this screen is used heavily outdoors, consider promoting its body text to `textPrimary` rather than `textSecondary` regardless of visual hierarchy elsewhere. |
| `restaurant-virtual-card` (V1.1) | Standard retokening. Card-style payment UI is a good place to borrow 222's actual card-entry screen discipline (hairline field borders, one green-style accent reserved for the payment provider's own branding if applicable, otherwise `primary`). |

### 8.7 Phase 7 — Post Quest

| Screen | Change |
|---|---|
| `photo-dump` | Standard retokening. No competitive template exists here (Section 4) — design freely within the token system. |
| `memory-and-recap` | Standard retokening. |
| `shareable-quest-card` | Standard retokening. This is the growth-engine share card — since it may be screenshotted/shared outside the app, double-check it still reads correctly if viewed on a light-mode device/platform (Instagram/TikTok share sheets, etc.) — this is the one screen where the dark system meets an external, uncontrolled viewing context. |
| `budget-settlement` | Standard retokening. Refund messaging uses `success` (positive/resolved), not `primary`. |
| `bucket-lists` | Standard retokening. |

### 8.8 Other

| Screen | Change |
|---|---|
| `invite-link-landing-web` | Standard retokening — this is the one screen that's mobile *web*, not native, so verify the token values translate correctly outside the Expo/React Native styling system (e.g., if this is a separate web build, port the hex values directly rather than importing `theme.ts`). |
| `user-profile` | Standard retokening. Survey-answer display is a good candidate for the `label`/tracked-caps treatment 222 uses on its own "IDENTITY" profile Q&A screen. |
| `empty-crew-hub` | Standard retokening. Empty states should stay especially quiet — no `primary` unless the CTA itself is the one filled button on screen. |
| `empty-quest-history` | Standard retokening. |
| `empty-browse` | Standard retokening. |

---

## Summary for implementation

1. Update `theme.ts`: replace the `palette` object with Section 7.2's tokens, update `radius` per 7.6, update `type` per 7.5. Keep `Fonts` unchanged (Fraunces/Satoshi survive).
2. Update `ui.tsx` primitives per Section 8.1 — this alone propagates the new system to all 42 screens automatically, since every screen already imports `Screen`, `AppHeader`, `Button`, `Card`, `Pill`, `AvatarRow`, `SectionLabel` rather than raw RN views.
3. Apply the seven screen-specific changes called out in bold ("Special case") across Sections 8.4-8.6 by hand: `crew-settings-and-governance`, `quest-vote`, `waiting-room`, `waiting-room-timeout`, `quest-reveal`, `quest-command-centre`'s three tabs, and `shareable-quest-card`'s external-viewing check.
4. Everything else in the 42-screen list is satisfied automatically by steps 1-2 — no per-screen work needed beyond visual QA.
5. No new dependencies. The one new technique (the reveal's warm-bloom beat) is buildable entirely with `expo-linear-gradient` + `react-native-reanimated`, both of which are standard in the Expo/RN toolchain this project already assumes.
