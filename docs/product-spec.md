# Aventure — Master Product Specification (v0.2)

> This is the master blueprint for Aventure, written so two kinds of readers can both follow it: an engineer who needs to build the system, and a non-technical person evaluating whether the idea holds together. It is a living document.

> **What changed in v0.2.** This version reflects launch reality, not the ideal. After validating what is actually buildable today, two things changed. First, the OpenTable virtual-card model is removed, because the card-issuing product it relied on is not available in Canada. Second, the two big-platform channels (restaurants and events) now run as discovery plus affiliate at launch, with full programmatic booking deferred to a later phase. The result is a leaner, more honest plan where the one channel Aventure fully controls is the launch engine.

---

## 1. The product in one paragraph

Aventure removes the friction of making group plans. A friend group (a "crew") signs up, each member takes a short personality test, and Aventure's AI designs a real-world outing (a "sidequest") that fits everyone. Aventure then handles the deciding and the booking, collects the group's payment for experiences into escrow, and reveals the plan to the whole crew at once. The promise is two words: **just show up**. The crew never has to research, debate, or organize. For experiences, everything is prepaid and they bring nothing. For restaurants, the choice and the table are handled and they simply pay for their own food.

---

## 2. Who this is for, and why it does not exist yet

Aventure's audience is Gen Z, roughly 16 to 25, starting in the Greater Toronto Area and built to scale to New York, LA, and eventually any city.

The core insight is that existing booking infrastructure was not built for young people. Viator targets older tourists who want guided day trips. OpenTable is built around dining. Ticketmaster is built around large ticketed events. None of them solve for what a group of nineteen year olds wants on a Friday night: bouldering, escape rooms, axe throwing, arcades, late night spots, spontaneous experiences. That gap is the opportunity. Aventure builds the supply that does not exist (local youth experience venues with no booking tech) and layers the supply that does (restaurants and events) on top.

---

## 3. The three supply channels

Everything Aventure books a crew into comes from one of three channels. The important change in v0.2 is that each channel now has a clear launch version and a later upgrade.

| Channel | What it covers | Launch mechanism | Phase-two upgrade |
| --- | --- | --- | --- |
| A. Direct Venue App | Local experience venues with no booking tech (bouldering, escape rooms, axe throwing, arcades) | Aventure fully controls booking through its own venue web app. Crew pays into escrow, Aventure pays the venue after. Full just-show-up loop. | Deeper venue tooling, availability sync, automation for non-partner venues |
| B. Restaurants (OpenTable) | Restaurant outings | Curated list picks the spot; crew taps a one-tap reservation link to book; crew pays for their own food; Aventure collects its service fee | OpenTable Partner API for silent, automatic booking |
| C. Events (Ticketmaster) | Concerts, comedy, shows | Discovery data surfaces the event; crew buys via affiliate link; prioritize direct deals with local organizers | Ticketmaster Partner Commerce API for in-app ticket purchase |

### Channel A is the launch engine

Channel A is the only channel Aventure fully controls end to end, and the only one where the complete "we book it, the money is in escrow, you just show up and everything is paid" loop works at launch. It is also the moat, because these youth venues exist on no other platform. The entire launch is built around Channel A, with B and C as discovery layers on top.

### Channel B at launch (restaurants)

Because Aventure no longer fronts the bill, the only thing it needs from a restaurant outing is that the table gets booked. At launch this is done with one-tap reservation links from the curated database: the AI picks the restaurant, the crew taps a link with their time and party size pre-filled, and the table is reserved under their name. This tap happens during planning, not on the night, so the show-up moment stays clean. The crew pays for their own food at the table, which is normal and expected. Aventure earns its service fee plus affiliate revenue. A handful of hero restaurants can be signed directly into the venue app (Channel A style) for full silent control.

### Channel C at launch (events), split into two tiers

Events are not one category and should not be treated as one.

Local organizer events (gigs, comedy nights, club nights, pop-up experiences) are not Ticketmaster events. The organizer sells their own tickets and is reachable directly. Aventure recruits them into the venue app exactly like any Channel A partner. They set a group price, Aventure collects it in escrow, and the crew just shows up with everything already paid. This covers the majority of what the target audience actually wants on a Friday night, and it requires no card issuing and no Ticketmaster.

Big arena shows on Ticketmaster stay affiliate at launch. The crew buys their own tickets through a link. The magic for these is the curation and the reveal, not the payment fronting. In-app purchasing for these events is a phase-two unlock once Ticketmaster Partner Commerce API access is established.

---

## 4. The crew experience (the B2C workflow)

1. **Sign up.** A user creates an account and signs in.
2. **Personality test.** Each user completes a short personality test, stored as their profile.
3. **Create or join a crew.** A user starts a crew or joins one, informed by a compatibility percentage.
4. **Kick off the sidequest.** Once the crew is set and everyone has done their test, the leader starts the process.
5. **AI match (stage one).** The matching AI pulls every member's profile and finds experiences that fit the whole group.
6. **Options and vote.** The crew sees a small set of options (default three, scaled to crew size) and the majority choice wins.
7. **AI sourcing and validation (stage two).** A second AI works across all three channels, finds real available options, and confirms availability in real time. The activity is never locked to a guess; it pivots against what is actually available.
8. **Booking.** For Channel A, the booking is sent to the venue app and the venue is notified. For Channel B, a reservation link is prepared. For Channel C, an event link is prepared.
9. **Payment.** The crew pays on time into the Stripe escrow wallet. For experiences, this is the full cost. For restaurants and events, this is Aventure's service fee (the crew pays the venue or ticket platform separately).
10. **Reveal.** The sidequest is revealed to the whole crew at once. They just show up.

---

## 5. The AI matching layer

**Stage one, the matcher.** Takes every crew member's personality profile and proposes experiences that fit the whole group. Its job is group fit.

**Stage two, the sourcer and validator.** Takes the crew's chosen direction and finds a specific, real, available booking across the three channels.

**What it optimizes.** Not just preference. It continuously optimizes across availability, price, distance, and time, and is designed to learn and improve over repeated bookings.

**What the crew sees.** The final option plus short, human reasoning snippets (for example "picked because it is ten minutes away" or "picked because you all like this"), never the full internal reasoning.

---

## 6. The venue app (the B2B web app, Channel A)

This is the supply-side product and the launch hero. It is the Uber Driver equivalent to the crew app's Uber Rider.

**Form factor.** A web app, not a native app. A venue owner opens a link on a laptop, host-stand tablet, or phone. No app store, no download, instant updates. It can later be wrapped for a counter tablet if a venue wants one.

**The doorbell.** Notifications go out by SMS (Twilio), since a web app cannot reliably alert a closed phone. The text is the doorbell ("Group of 5, tonight at 8, already paid, tap to accept"); the link opens the dashboard.

**What a venue sees at minimum.** Group size, time, the experience, the crew leader, and the payment. They accept or decline.

**Getting paid.** Via Stripe Connect, which works in Canada (see section 7).

**Pricing to venues.** Founding venues pay nothing while Aventure is still establishing itself, capped to a founding cohort (a set number, branded as founding partners). Once Aventure is established and has real booking volume to offer, venues that join afterward pay a small commission, charged only after a completed booking and netted from the payout. "You pay nothing until we bring you a paying group" is both the policy and the recruitment pitch.

### Availability model

Venues need a way to communicate when they can actually take a crew, but the model has to stay dead simple or venues will not maintain it. The solution is three layers, each adding reliability without adding friction.

**Layer 1: Set once at onboarding.** Every venue sets their operating hours, maximum group capacity, and for slot-based venues like escape rooms, their specific bookable time slots. This is the baseline the AI books against. Venues rarely need to touch this again.

**Layer 2: The accept/decline ping as the live availability check.** The ping is not just a notification, it is the real-time availability check. Every time the AI selects a venue, it is asking in real time whether they can take this crew. If the venue accepts, they are available. If they decline, they are not. No calendar maintenance required.

**Layer 3: Timeout fallback to a backup venue.** If a venue does not respond within a set window (10 minutes at launch), the system automatically routes to the next ranked backup venue without any human intervention. The crew never waits and never knows a fallback happened. This is the failsafe that makes the ping model reliable at scale.

**Fast follow after launch:** A pause button so a venue can stop incoming bookings when they are at capacity, and date blocking for closures or private events. Full calendar sync with existing systems is a phase-two item.

---

## 7. Payments and escrow

Every crew payment goes into a Stripe escrow wallet held by Aventure. Regular Stripe and Stripe Connect both work in Canada. The product that does not work in Canada is Stripe Issuing (virtual cards), which is why the OpenTable card model was removed.

**Channel A (experiences).** Crew pays the full cost into escrow. After the experience, Aventure releases the venue's share through Stripe Connect, keeping its commission (zero for founding venues). This is the only channel where Aventure holds the full transaction.

**Channel B (restaurants).** Aventure collects only its service fee into escrow. The crew pays the restaurant directly for their food. No virtual card, no bill-fronting, no menu-cost validation needed.

**Channel C (events), split into two tiers.** Local organizer events are recruited as Channel A partners and paid from escrow. Big Ticketmaster shows stay affiliate: the crew buys their own tickets through a link, and Aventure collects its service fee and earns affiliate revenue.

**No-shows and cancellations.** If a crew no-shows, the cost falls on the crew, not Aventure. Crews get a defined window to cancel. For experiences that can be cancelled without penalty, Aventure refunds the crew minus a refund fee. Aventure does not absorb no-show costs.

---

## 8. The curated experience and restaurant database

Aventure maintains a hand-built, AI-assisted database of venues and restaurants that fit the crew demographic. In v0.2 its job is matching and recommendation quality, not policing a card limit. For each entry Aventure stores name, link or reservation ID, a price band, type or cuisine, vibe, and the group sizes it handles. For Channel A venues, Aventure also stores the agreed price directly. This is finite, controllable work the team can build over the summer, and it is what lets the AI pick from a trusted set rather than the open internet.

---

## 9. The failsafe framework

The guiding principle is validation first: Aventure only books things it can validate in advance, and every critical action carries layered protection.

v0.2 simplifies this significantly, because dropping the card and deferring programmatic ticket purchase removes the two scariest failure modes (a card declining at the table, and a ticket purchase that half-completes). What remains at launch is lower-stakes, because for Channels B and C Aventure is not holding the purchase, so a failed handoff just means re-sending a link.

For the critical actions that do happen at launch (escrow capture, Channel A booking confirmation, venue payout), each defines three layers:

| Layer | Question it answers |
| --- | --- |
| Primary | What is supposed to happen when everything works |
| Detection | How do we know, automatically, that it did not work |
| Fallback | What happens automatically to make the crew whole, with no manual phone call |

The target: no failure should require a human to get on the phone. The Ticketmaster purchase-reconciliation failsafe tree returns in phase two, when in-app buying is unlocked.

---

## 10. Data models (high level)

- **User.** Account, auth, profile, link to personality profile.
- **Personality Profile.** Stored test result, read by the matching AI.
- **Crew.** A group of users, with a leader, members, and a compatibility relationship.
- **Venue (Channel A).** A direct partner venue: offerings, set prices, capacity, availability, payout details.
- **Listing (Channel B and C).** A curated restaurant or surfaced event: link or reservation ID, price band, type, capacity.
- **Sidequest / Booking.** A specific outing for a specific crew: experience, channel, time, group size, status, payment links.
- **Payment / Escrow.** Crew funds in the Stripe escrow wallet, plus venue payout records (Channel A) and affiliate or fee records (Channels B and C).

---

## 11. Technical architecture and stack

| Layer | Tool | Role |
| --- | --- | --- |
| Frontend (both apps) | React 18, TypeScript, Vite | Crew app and venue web app |
| Mobile wrapper | Capacitor | Wraps the crew app (and later the venue app) for app stores |
| Backend | Node.js on Railway | Multi-step booking logic |
| Database and auth | Supabase | Core data and authentication |
| Payments | Stripe (Payments, Connect) | Escrow wallet and venue payouts. Stripe Issuing is not available in Canada, so no virtual cards |
| AI | Claude (Anthropic API) | Matching and sourcing/validation agents |
| Maps and distance | Google Maps SDK | Distance and location optimization |
| Job queue | Upstash Redis | Background jobs and the booking pipeline |
| Notifications | Twilio (SMS), Firebase FCM (push) | Venue SMS alerts and crew push |
| Analytics and monitoring | PostHog, Sentry | Product analytics and error monitoring |

---

## 12. Revenue model

Aventure's take is roughly 12% per sidequest, made of a 7% service fee from the crew and a 5% commission from the venue, applied as the network of paying venues grows. Founding venues are exempt while Aventure establishes itself. At launch there is also a secondary affiliate revenue stream from restaurant and event bookings on Channels B and C.

---

## 13. Build phases

**Phase 1 (MVP).** The crew app end to end, and the Channel A venue web app (onboarding, SMS notification, accept/decline, upcoming bookings, Stripe Connect payout). Plus the escrow wallet, the curated database, one-tap restaurant reservation links (Channel B), and event discovery plus affiliate links (Channel C). The crew app and venue app are built in parallel on a shared backend.

**Version 1 (post-MVP polish).** Deeper restaurant flow, hero-restaurant direct deals, refinement of the AI matching, and overall polish.

**Phase 2.** Apply for and integrate the OpenTable Partner API (silent restaurant booking) and the Ticketmaster Partner Commerce API (in-app ticket purchase, which brings back the purchase-reconciliation failsafes). Plus venue availability management, no-show and arrival tracking, earnings breakdowns, analytics, and the AI learning loop.

**Phase 3 (scale).** Automation for non-partner venues, multi-staff venue logins, and expansion beyond Toronto. US expansion would also unlock Stripe Issuing, making the original virtual-card model available again if desired.

---

## 14. Open questions and risks

- **Restaurant direct-deal recruitment.** Signing restaurants into the venue app is harder than signing experience venues, since restaurants already run their own systems. Limit direct deals to a few hero spots at launch.
- **Partner API approval timelines.** OpenTable Partner API and Ticketmaster Partner Commerce API both require approval that favors established players. Apply early; treat as phase two.
- **Canadian card issuing.** Revisit only at scale or US expansion. Marqeta supports Canada but is enterprise-grade and heavy for a new company.
- **Founding cohort size.** Pick the number of founding venues that get free-forever status (free until the established milestone).
- **The "established" threshold.** Defined as roughly the point of reliably delivering steady monthly bookings (around the $10K MRR / ~500 completed sidequests per month milestone). Exact figure to be set closer to the time.
