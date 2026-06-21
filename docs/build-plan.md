# Aventure — Build & Execution Plan (v0.1)

> This is the reference plan for how Aventure actually gets built and launched. It is the companion to the Master Product Specification: the spec says what we are building, this says how, who, and in what order. Built around gstack (Garry Tan's Claude Code workflow) and the team we have. Living document, v0.1.

---

## 1. How we build: the gstack method

gstack is not a tech stack. It is a workflow layer for Claude Code that turns it into a virtual engineering team you trigger with slash commands. It runs a sprint in a fixed order: think, plan, build, review, test, ship, reflect. Each step feeds the next, so nothing falls through the cracks.

Our existing stack does not change. React, Vite, Node on Railway, Supabase, Stripe all stay exactly as documented in the spec. gstack sits on top as the process. We install it in team mode so both builders share the same setup inside the repo.

Both Zaydaan and Precious build full features end to end, each owning their own features rather than splitting into designer-versus-engineer. Precious leans on the design skills for front-end work, but both run the full sprint.

---

## 2. Repo structure: one monorepo

One repository holds both apps, the shared backend, and the shared design system. This is the right call because the two apps share a database schema, Stripe logic, and design tokens, and because gstack team mode bootstraps the whole repo once so both builders are covered.

```
aventure/
  apps/
    crew/        # crew app (React + Vite, wrapped with Capacitor)
    venue/       # venue web app (React + Vite)
  packages/
    shared/      # shared types, design system, Stripe + Supabase clients
  api/           # Node backend (Railway)
  supabase/      # schema and migrations
```

---

## 3. Who owns what

| Person | Owns | Tools |
| --- | --- | --- |
| Zaydaan | Builds full features (lead on backend, AI matching, payments). Owns product and build decisions. | Claude Code + gstack |
| Precious | Builds full features (lead on front-end and the design system in code). | Claude Code + gstack, design skills |
| Ryan | Venue recruitment, building the curated database, running QA tests, ops. | Outreach, /qa (just needs a URL) |
| Amogh | Growth and go-to-market, waitlist, venue outreach support, content distribution. | Outreach, analytics |
| Jon | Content and marketing (when back). | Content pipeline |

The key point: Ryan and Amogh do not need to be technical to be critical. Venue recruitment and the curated database are the supply side, and supply is one of the two things that decides whether launch works. Running /qa against a live URL is also accessible to them.

---

## 4. The gstack sprint, step by step

Every feature, by whoever owns it, runs through this loop:

| Step | gstack skill | Purpose |
| --- | --- | --- |
| Plan | /office-hours then /autoplan | Interrogate the feature, then run CEO + design + eng review automatically. Surfaces only the taste decisions for you. |
| Design | /design-shotgun then /design-html | Generate mockup options, pick one, turn it into production front-end. Precious leads this. |
| Build | Claude Code implements the approved plan | The actual code, against the locked plan. |
| Review | /review (plus /codex for a second opinion) | Catch the bugs that pass CI but break in production. |
| Test | /qa on the staging URL | Open a real browser, click the flows, fix what breaks, auto-write regression tests. |
| Ship | /ship then /land-and-deploy | Open the PR, merge, deploy, verify production health. |
| Secure | /cso before launch | OWASP and STRIDE security audit on the whole thing. |

Optional but recommended: /setup-gbrain once, to give the agents persistent memory of the codebase so they get smarter on Aventure over time.

---

## 5. The build sequence

The principle from planning holds: build one complete loop end to end first (the walking skeleton), then widen. Do not build every feature broadly at once.

**Sprint 0: Foundation, both builders together.** Install gstack team mode. Scaffold the monorepo. Stand up Supabase with auth, the Railway backend, the Stripe account, and the design system in code. Pairing here matters so the foundation is coherent and you both learn gstack on something low-stakes.

**Then split into two parallel tracks:**

- **Track A, the venue app (the simpler one).** Onboarding, the SMS accept/decline ping, the three-layer availability model, and Stripe Connect payout. Finishing this early is what lets you onboard founding venues before launch.
- **Track B, the crew app and AI matching (the heavy one).** Sign up, personality test, crew creation, the two-stage matching engine, options and majority vote, escrow payment, and the reveal. This is where most of the time goes.

**Converge: wire the loop.** Connect the two so a crew booking flows to the venue and back. When one real crew and one real venue can complete the loop, the walking skeleton is done and you have a product.

**Breadth.** Add Channel B restaurant reservation links and Channel C events (affiliate links plus local organizers onboarded as Channel A partners). These are lighter than Channel A.

**Harden.** Run /cso for security, /qa across every flow, build out the launch failsafes, then beta test with real crews and real venues and fix what breaks under real use.

**Launch.**

---

## 6. The parallel supply track (runs the entire time)

This is not code, and it cannot wait for the apps to be finished, or you launch into an empty marketplace.

- **Venue recruitment** (Ryan, Amogh): start signing founding venues now with a pitch and a founding-partner signup. "You pay nothing until we bring you a paying group" is the hook.
- **Curated database** (whole team, AI-assisted): build the list of experience venues and restaurants that fit the audience.
- **Content and waitlist** (Amogh, Jon when back): pre-launch content cadence and filling the waitlist.

As the venue app comes online, onboard the committed founding venues into it so they are ready and familiar on launch day.

---

## 7. Timeline and milestones

Anchored to the late-July launch, with the team going full-time as school ends. Weeks are approximate.

| Week | Build | Supply track |
| --- | --- | --- |
| 1 | Sprint 0: foundation, both builders pairing | Start venue recruitment and the curated database |
| 2 to 3 | Parallel tracks: venue app and crew app + matching | Keep recruiting; begin onboarding venues as the venue app comes online |
| 4 | Converge the loop: walking skeleton works end to end | First founding venues live in the venue app |
| 5 | Breadth: Channels B and C, failsafes | Curated database filled; content ramps |
| 6 | Harden: /cso, /qa, beta with real crews and venues | Final venue onboarding, waitlist primed |
| Launch | Late July | Founding cohort ready |

---

## 8. The two things that actually decide launch

Everything else is tractable grind. These two are not, so they get the most attention:

1. **The AI matching loop.** The hardest build. It is the centerpiece of Track B and the thing most likely to need the most iteration.
2. **Venue supply.** The hardest non-build problem. It runs on relationships and starts now, in parallel, because it cannot be rushed at the end.

If these two are healthy, you launch.

---

## 9. Launch readiness checklist

The MVP is ready to launch when:

- A real crew can sign up, get matched, vote, pay into escrow, and have the quest revealed.
- A real venue receives the booking by SMS, accepts it, and gets paid through Stripe Connect.
- The full Channel A loop works end to end without manual intervention.
- Channel B restaurant links and Channel C event links work.
- The availability and timeout-to-backup failsafes work.
- /cso and /qa have been run and the findings fixed.
- The founding venue cohort is onboarded and live.
