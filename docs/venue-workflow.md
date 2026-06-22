# Aventure — Venue App User Workflow (v0.1)

> This maps the full journey for a venue using Aventure, the supply side of the marketplace (Channel A). It is the venue-side companion to the crew User Workflow, and the source of truth for designing and building the venue web app.

> **Positioning, read this first.** The venue app is NOT a full booking-management system like FareHarbor, Resova, or Peek Pro. Most target venues already run one of those for their whole operation. Aventure's venue app is a thin overlay that sits next to whatever they already use, purely for receiving Aventure crews. The model we copy is the merchant order app (DoorDash Order Manager, Uber Eats Orders): a doorbell, an accept or decline, and a payout. Nothing heavier.

> **Design system:** Golden Hour. Background #FBF6EE, card #FFFFFF, primary #E2693E, secondary #2D6A4F, success #3D8060, ink #2A2521, muted #7A6E68, divider #ECE4D8. Headlines in Fraunces, UI and body in Satoshi. Orange buttons use ink (#2A2521) text, never white. No em dashes anywhere. The app never refers to itself in the third person on screen.

---

## Phase 1 — Recruitment and signup (off-app)

A venue hears about Aventure through direct outreach (Ryan and Amogh), not ads. The pitch is the founding-partner offer: "You pay nothing until we bring you a paying group." They sign up through a founding-partner form or link, which starts onboarding. During recruitment, Ryan notes what booking system each venue currently uses, which matters in phase two for calendar sync.

---

## Phase 2 — Onboarding (done once)

### Screen V1 — Account and venue basics
Venue name, type, address, contact name, and the phone number that will receive the SMS doorbell.

### Screen V2 — What you offer and your prices
The venue lists the experiences or packages they host, and sets their own group price for each. Also captures capacity per booking.

### Screen V3 — Availability (Layer 1 of the availability model)
Operating hours and maximum groups per night. For slot-based venues like escape rooms, their specific bookable time slots.

### Screen V4 — Get paid (Stripe Connect)
The venue connects their bank account for payouts, handed off to Stripe Connect. The one piece of setup that cannot be skipped.

### Screen V5 — You're all set
Confirmation. Explains the doorbell in one line: "When a crew wants to come, we'll text you. Tap to accept. That's it."

---

## Phase 3 — Receiving a booking (the core loop)

### The doorbell (SMS)
When the AI matches a crew, the venue gets a text ("Group of 5, Saturday 8pm, already paid, tap to accept"). The link opens the dashboard.

### Screen V6 — Booking request (accept or decline)
The heart of the app. Shows group size, time, experience, payment amount, crew leader, and any dietary or accessibility notes. Two buttons. A 10-minute timeout auto-routes to a backup venue if there is no response.

### Screen V7 — Dashboard (today)
Today's confirmed bookings front and center, upcoming ones below. At a glance: group size, time, experience.

### Screen V8 — Booking detail
Full picture: arrival time, group size, roster, confirmation reference, crew leader, notes. Contains the "mark arrived / done" action.

### Pause toggle (fast follow)
Pause new incoming bookings when slammed, plus date blocking. Not required for first launch.

---

## Phase 4 — After the crew comes (completion and payout)

The venue taps "done" when the crew shows up. This releases the payout instantly through Stripe Connect (commission netted, zero for founding venues) and records arrival. If the venue forgets, the payout auto-releases 24 hours after the booking time, so venues always get paid without chasing. If the crew does not show, the venue marks a no-show, and per policy the cost falls on the crew.

### Screen V9 — Earnings
A simple payout history: pending, paid, running total. Stripe Connect does the heavy lifting.

---

## The availability model (reference)

- **Layer 1, set once:** hours, capacity, and (for slot-based venues) time slots, from onboarding.
- **Layer 2, the live check:** the accept or decline ping is the real-time availability check.
- **Layer 3, the failsafe:** a 10-minute timeout that auto-routes to a backup venue.

---

## Out of scope for launch

Full calendars, waivers, point of sale, OTA distribution, CRM, analytics dashboards, multi-staff logins (phase two), and calendar sync with the venue's existing system (phase two).

---

## Build order for the app

1. Onboarding flow (V1 to V5). Self-contained, no crew-side dependency, can be built front-end first.
2. Dashboard and booking request (V6 to V8). The core accept/decline loop.
3. Earnings (V9), the SMS doorbell, and Stripe Connect payout wiring.
