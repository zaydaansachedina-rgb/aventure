# Phase 1, Track A - work items and stated dependencies
# Sources:
#   P = docs/mobile-build-plan-2dev.md  (Phase 1 "Track A, yours" table, lines 320-336)
#   T = apps/mobile/TODOS.md
# Rule applied: only dependencies the documents state are recorded. Nothing inferred.

meta:
  phase: "Phase 1, weeks 1 to 4: Real data flowing"
  track: "Track A: Spine and Release"
  owns:
    - supabase/migrations/
    - apps/mobile/src/data/
    - apps/mobile/src/lib/
    - api/
    - packages/shared/src/types.ts
    - apps/mobile/app.json
    - eas.json
  definition_of_done: >
    A real person signs up, takes the survey, creates a real crew, invites a friend
    by a link that opens the app, starts a quest, and the production matcher fires a
    doorbell email against a live venue row.
  item_count: 20   # 19 from the plan's Phase 1 Track A table + M91, labelled "(Track A, Phase 1)" in TODOS.md

items:

  - id: M1
    title: Bundle identifier and package name
    status: DONE 2026-08-05
    priority: null          # entry rewritten as DONE; no P/effort tag remains
    effort: null
    plan_row: "Bundle ids, EAS, dev build (M1, M2) - day one, before your own schema work"
    blocked_by: []
    blocks: []
    notes:
      - "T 'Suggested order': 'M1, M75, M76 and M45 are an afternoon of cleanup that should not wait for any of the above.' - explicitly dependency-free."
      - "Paired with M2 in one plan row, but neither doc states M1 blocks M2."

  - id: M2
    title: EAS Build config (eas.json, expo-dev-client)
    status: DONE 2026-08-06
    priority: null
    effort: null
    plan_row: "Bundle ids, EAS, dev build (M1, M2)"
    blocked_by: []
    blocks:
      - target: M61
        source: "P: 'Push credentials and registration | M61, M62, M63 | Needs M2.'"
      - target: M62
        source: "P: same row - 'Needs M2' (row-level, covers M61/M62/M63)"
      - target: M63
        source: "T M63: 'Blocked behind M2, since credentials are configured through EAS.'"
      - target: "Track B (whole track)"
        source: "P: 'Until eas.json exists your teammate cannot install a build, cannot test on a device... This is the one Track A item that blocks Track B, so it goes first.'"
      - target: "anything native (push, secure storage on device, media library)"
        source: "T 'Suggested order' #1: 'M2 (dev build) unblocks anything native... Nothing hardware-facing can be tested before it.' - stated by capability, not by item id."
    notes:
      - "P calls M2 'the most load-bearing item in Phase 1' - the thing that makes a Windows-only developer able to work on an iOS-first app at all."
      - "T M2 cross-references M96 (EAS project ownership, DONE) but does not state it as a blocker."

  - id: M22
    title: The survey saves nothing
    status: open
    priority: P0
    effort: M
    plan_row: "Survey persistence and scorer (M22, M23) - /office-hours first"
    blocked_by: []
    blocks:
      - target: M23
        source: "P Part 8: 'survey persistence, then the scorer, then AI stage one. Nothing about the matching layer can start before the survey saves an answer.'"
      - target: M19
        source: "T M19: 'this must move behind a security definer RPC that validates the scores came from real personality_answers rows, once the scorer exists. M22 is that scorer.' + T Suggested order #2: 'M22 + M23 ... unblock M19's security fix.'"
      - target: M55
        source: "T M55: 'Stage one is blocked on M22 and M23, because there are no profiles to read.' (also P Phase 2: 'Blocked on M22 and M23.')"
      - target: M74
        source: "T M74: 'Blocked on M22; the answers are never saved.'"
    notes:
      - "P flags the ten-answers-to-six-traits mapping as an unmade product decision: run /office-hours before implementing."

  - id: M23
    title: No scoring function (10 answers -> 6 traits)
    status: open
    priority: P0
    effort: M
    plan_row: "Survey persistence and scorer (M22, M23)"
    blocked_by:
      - target: M22
        source: "P Part 8 serial chain: 'survey persistence, then the scorer, then AI stage one.'"
    blocks:
      - target: M19
        source: "T Suggested order #2: 'M22 + M23 (survey saves, survey scores) ... unblock M19's security fix.'"
      - target: M55
        source: "T M55: 'Stage one is blocked on M22 and M23.'"

  - id: M19
    title: Users can write their own personality scores (score-forgery hole)
    status: open
    priority: P1
    effort: M
    plan_row: "Close the score-forgery hole (M19) - /cso after"
    blocked_by:
      - target: M22
        source: "T M19: '...once the scorer exists. M22 is that scorer.'"
      - target: M23
        source: "T Suggested order #2: 'M22 + M23 ... unblock M19's security fix.'"
    blocks: []
    notes:
      - "Documented at crew_rls.sql:74. Fix is a security definer RPC."

  - id: M13
    title: No crew_invites table / the crew join RLS gate
    status: open
    priority: P0
    effort: M
    plan_row:
      - "Crews schema and invites (M13, M14, M16) - /autoplan first, /review before landing"
      - "The crew join RLS gate (M13) - /cso"
    blocked_by: []
    blocks:
      - target: M6
        source: "T M13: 'crew_rls.sql:52 ... says it must be fixed before any invite-link feature ships. M6 is that feature.' + P: 'this must land with the invite feature, not after.'"
    co_delivered_with: [M14, M27, M28, M29, M6]
    notes:
      - "Appears in two separate plan rows (schema, and the RLS gate)."
      - "Current hole: any authenticated user who guesses a crew UUID joins it."

  - id: M14
    title: crews is missing every column the UI collects
    status: open
    priority: P0
    effort: S
    plan_row: "Crews schema and invites (M13, M14, M16)"
    blocked_by: []
    blocks:
      - target: M27
        source: "T M27: 'No insert, and per M14 no columns to insert into.'"
    co_delivered_with: [M13, M27, M28, M29, M6]

  - id: M16
    title: No join_requests table
    status: open
    priority: P1
    effort: S
    plan_row: "Crews schema and invites (M13, M14, M16)"
    blocked_by: []
    blocks: []
    notes:
      - "Listed in BOTH Phase 1 Track A ('Crews schema and invites') and Phase 3 Track A ('join requests (M16)'). Neither doc says which is authoritative."

  - id: M15
    title: crew_requests is missing budget and the chosen option
    status: open
    priority: P0
    effort: M
    plan_row: "crew_requests gets budget and choice (M15) - /review"
    blocked_by: []
    blocks:
      - target: M38
        source: "T M38: 'See M15. It is a range picker over a column that does not exist.'"
    notes:
      - "Filter must compare against compute_offering_total(offering_id, party_size).per_person_cents for the actual party size, never a stored number."

  - id: M37
    title: Nothing creates a crew_requests row
    status: open
    priority: P0
    effort: M
    plan_row: "Write the crew_requests row (M37) - /investigate if the matcher does not fire"
    blocked_by: []            # no item-id-level blocker stated; see serial_chains.crews_to_matcher
    blocks:
      - target: "Phase 1 definition of done (production matcher fires)"
        source: "T M37: 'Until it is written, match_crew_request has nothing to match and the live venue ladder never fires.'"
    notes:
      - "T: 'the single highest leverage item in the file' - the server side already works."
      - "P: keep this on Track A even if schema work moves to the teammate."

  - id: M9
    title: No quests table
    status: open
    priority: P0
    effort: L
    plan_row: "quests / votes / payments tables (M9, M10, M11) - /autoplan, then /review. Largest schema work in the plan."
    blocked_by: []
    blocks: []
    co_delivered_with: [M10, M11, M65]

  - id: M10
    title: No quest_votes table
    status: open
    priority: P0
    effort: M
    plan_row: "quests / votes / payments tables (M9, M10, M11)"
    blocked_by: []
    blocks: []
    co_delivered_with: [M9, M11, M65]

  - id: M11
    title: No escrow or payment ledger
    status: open
    priority: P0
    effort: M
    plan_row: "quests / votes / payments tables (M9, M10, M11)"
    blocked_by: []
    blocks: []
    co_delivered_with: [M9, M10, M65]

  - id: M65
    title: One Supabase Realtime subscription helper
    status: open
    priority: P0
    effort: M
    plan_row: "One realtime helper (M65) - build once, four features consume it"
    blocked_by: []
    blocks:
      - target: M34
        source: "P Phase 2 Track B: 'Crew chat over realtime | M34 | Consumes Track A's M65 helper.'"
      - target: [M38, M39, M40, M41]
        source: "P Phase 1 Track B: 'this is rewiring them onto Track A's accessors and the M65 realtime helper as it lands.'"
      - target: "the reveal broadcast"
        source: "T M65 names four consumers: 'chat messages, the live vote, waiting-room payments, and the reveal broadcast.' The reveal is M43 (T M43: 'trigger from a server Realtime broadcast') but T does not join the two by id."
    co_delivered_with: [M9, M10, M11]

  - id: M6
    title: Invite links cannot open the app (deep links and universal links)
    status: open
    priority: P0
    effort: M
    plan_row: "Deep links and universal links (M6) - entitlements and the Apple-hosted association file, so it is yours. Verify on the Mac with xcrun simctl openurl."
    blocked_by:
      - target: M13
        source: "T M13: 'That comment says it must be fixed before any invite-link feature ships. M6 is that feature.'"
    blocks: []
    co_delivered_with: [M13, M14, M27, M28, M29]
    split_ownership:
      track_a: "Entitlements + Apple-hosted association file"
      track_b: "invite-link-landing-web.tsx and route handling - P Phase 1 Track B: 'Invite landing and in-app routing | M6, app side'"
    notes:
      - "P: '/qa structurally cannot see this' - needs a real device or the Simulator."

  - id: M61
    title: No push token is ever registered
    status: open
    priority: P0
    effort: M
    plan_row: "Push credentials and registration (M61, M62, M63) - Needs M2"
    blocked_by:
      - target: M2
        source: "P: 'Needs M2. EAS manages the APNs key.'"
    blocks: []

  - id: M62
    title: Stale "package not installed" comment in notifications-pre-prompt.tsx
    status: open
    priority: P1
    effort: S
    plan_row: "Push credentials and registration (M61, M62, M63) - Needs M2"
    blocked_by:
      - target: M2
        source: "P: row-level 'Needs M2' covering M61, M62, M63"
    blocks: []
    notes:
      - "P: 'M62 is urgent on its own: the app currently raises the permission dialog and throws the grant away.'"

  - id: M63
    title: No APNs or FCM credentials
    status: open
    priority: P0
    effort: M
    plan_row: "Push credentials and registration (M61, M62, M63)"
    blocked_by:
      - target: M2
        source: "T M63: 'Blocked behind M2, since credentials are configured through EAS.'"
    blocks: []

  - id: M20
    title: Apple and Google sign-in are still stubs
    status: open
    priority: P0
    effort: M
    plan_row: "Apple sign-in (M20) - mandatory for review if Google ships. Start the Apple Developer account in week 1."
    blocked_by:
      - target: "external: Apple Developer account approval"
        source: "P Part 8 'What does not compress' + P Phase 1: 'Start the Apple Developer account in week 1 and add your teammate to the team while approval processes.'"
    blocks:
      - target: "App Store review (conditional)"
        source: "T M20 / P: 'Apple sign-in is mandatory for App Store review if any third-party sign-in ships.'"
    notes:
      - "T: deferred on provider config lead time, not design; AuthProviderId already includes all four."

  - id: M91
    title: A ladder of ineligible rungs never resolves, and the crew is never told
    status: open
    priority: P1
    effort: M
    plan_row: null      # not in the plan's Phase 1 Track A table
    source_of_assignment: "T M91: '**P1 - M** (Track A, Phase 1)'"
    blocked_by:
      - target: "decision: timeout or attempt-count policy"
        source: "T M91: 'Telling them apart needs a timeout or attempt-count policy, and nobody has chosen one... Decide the policy first, then implement, or the implementation invents a product rule by accident.'"
    blocks:
      - target: "Phase 1 definition of done"
        source: "T M91: 'Gate: must close before Phase 1's done-definition in docs/mobile-build-plan-2dev.md, because that definition is the production matcher firing.'"
    notes:
      - "Test gap: supabase/tests/venue-matcher-hardening.test.mjs:220-227 covers only the empty-ladder case."

# Chains stated in prose without item ids. Recorded verbatim rather than mapped,
# because the mapping would be an inference.
serial_chains:
  survey_to_matcher:
    source: "P Part 8: 'survey persistence, then the scorer, then AI stage one. Nothing about the matching layer can start before the survey saves an answer.'"
    id_mapping_stated: [M22, M23, M55]
  crews_to_matcher:
    source: "P Part 8: 'crews, then invites, then crew_requests, then the matcher fires.'"
    id_mapping_stated: null
    note: "Named by concept, not by id. crew_requests is M37; 'crews' and 'invites' are not bound to ids in this sentence."

# Groupings the docs state as co-delivery, with no direction given.
co_delivery_clusters:
  - members: [M13, M14, M27, M28, M29, M6]
    source: "T Suggested order #3: 'M13 + M14 + M27 + M28 + M29 + M6 are one project, not six: real crews with real invite codes reachable by a real link. The security TODO in crew_rls.sql says the RLS gate must land with it, not after.'"
    note: "M27, M28, M29 are Track B items in the same cluster."
  - members: [M9, M10, M11, M65]
    source: "T Suggested order #5: 'M9 + M10 + M11 + M65 replace _questSim.ts with real tables and one realtime helper. This is the largest single body of work.'"

external_blockers:
  - item: "Apple Developer account approval"
    affects: [M20, "release spine", "App Store submission"]
    source: "P Part 8: 'None of these respond to a second developer... Start the Apple and Stripe applications in week 1.'"
  - item: "1 to 3 days per App Store review; expect at least one rejection on a 16+ social app"
    affects: ["App Store submission"]
    source: "P Part 8 'What does not compress'"

# Ordering the docs assert but do not phrase as a dependency.
stated_ordering_not_dependency:
  - "P: M1 + M2 go 'day one, before your own schema work' - sequencing by priority, not a blocked-by."
  - "T 'Suggested order' is titled 'The dependency spine'; its numbered steps 1-7 are an ordering. Only the id-level statements quoted above are recorded as dependencies."

exclusions:
  - reason: "Part 0 items (before either person writes a line) - not assigned to a track in either doc"
    ids: [M85, M4, M82, M88, M92]
  - reason: "Phase 1 Track B (teammate's)"
    ids: [M45, M75, M76, M80, M81, M89, M77, M7, M27, M28, M29, M35, M72, M38, M39, M40, M41, M64, M94, "M6 app side"]
  - reason: "Phase 2 / Phase 3 Track A"
    ids: [M54, M48, M52, M53, M55, M56, M57, M12, M25, M18, M59, M60]

open_questions:
  - "M16 is listed under both Phase 1 Track A and Phase 3 Track A. Neither doc resolves which."
  - "M6 is split across tracks: entitlements/association file (A) and landing screen/routing (B). No single owner."
  - "M17 (No device token storage, P0 M) is not in the Phase 1 Track A table, but M61 registers a push token and T M17 says 'No table, no registration call.' Neither doc states an M61 -> M17 dependency."
  - "T M19 says 'M22 is that scorer', but the scorer is M23 (M22 is survey persistence). Recorded both edges as written rather than correcting either."
