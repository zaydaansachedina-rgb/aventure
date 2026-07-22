-- ============================================================================
-- Aventure crew app — Row-Level Security
--
-- …120050_shared_consumer.sql enabled RLS on profiles/crews/crew_requests but
-- deliberately wrote no policies ("owned by the crew app"). This migration
-- implements the first slice: crew_members, personality_profiles,
-- personality_answers, and self-access on profiles. messages, quests, and the
-- payment ledger get their own policies once those tables exist.
-- ============================================================================

-- RLS itself is enabled where each table is CREATEd (20260722100000_crew_members.sql,
-- 20260722100100_personality.sql), not here — enabling it in a later, separate
-- migration would leave a real window where the table exists with RLS off and
-- default PostgREST grants, exposed to anon/authenticated. Only the policies
-- (which need is_crew_member(), defined below) live in this file.

-- A crew member, keyed off crew_members itself (not auth.uid() = crews.leader_user_id,
-- which would miss everyone but the leader).
--
-- SECURITY DEFINER is load-bearing, not a style choice: this function is used
-- inside crew_members' own SELECT policy, so it queries the same table its
-- result gates. A plain (SECURITY INVOKER) function would have that inner
-- query re-subject to the same RLS policy it's evaluating, which resolves to
-- "no rows visible" for everyone, including real members. Running as definer
-- (owned by the migration role, which bypasses RLS) breaks that self-reference.
-- search_path is pinned so a definer function can't be tricked by a caller's path.
create or replace function public.is_crew_member(p_crew_id uuid)
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (
    select 1 from public.crew_members cm
    where cm.crew_id = p_crew_id
      and cm.member_id = auth.uid()
  );
$$;

-- ---- profiles: self-editable by owner (shared_consumer.sql left this deny-all) ----
create policy profiles_select_self on public.profiles
  for select using (id = auth.uid());
create policy profiles_update_self on public.profiles
  for update using (id = auth.uid()) with check (id = auth.uid());

-- ---- crew_members: read any row for a crew you belong to; join by inserting ----
-- ---- your own membership row. role is pinned to 'member' here — a self-join ----
-- ---- can never claim 'leader'; leadership has to move through a separate, ----
-- ---- more restricted path once one exists. ----
--
-- TODO(security): crew_members_insert has NO invite/authorization check beyond
-- "you are inserting yourself" — any authenticated user who knows (or guesses)
-- a crew_id can join it. This is deliberate for now: crew_requests (the other
-- crew-app-owned table) is a crew-level quest-match request with no member_id
-- column, so it does not model per-user join-authorization and there is
-- nothing existing to gate against. This MUST be replaced with a real
-- crew_invites (token/expiry/redemption) check before any invite-link or
-- discoverable-crew-id feature ships — see the ranked backlog's "Crew join
-- authorization gate" item. Tracked, not just this comment.
create policy crew_members_select on public.crew_members
  for select using (public.is_crew_member(crew_id));
create policy crew_members_insert on public.crew_members
  for insert with check (member_id = auth.uid() and role = 'member');

-- At most one 'leader' row per crew — crews.leader_user_id is singular, and
-- crew_members.role should never contradict it.
create unique index crew_members_one_leader_idx on public.crew_members (crew_id)
  where role = 'leader';

-- ---- personality_profiles / personality_answers: a user reads and writes ----
-- ---- only their own rows. ----
--
-- TODO(security): personality_profiles_all lets a user write their own trait
-- scores directly — nothing ties these values to an actual survey submission,
-- so a user can bypass the test and set flattering scores to game crew-
-- compatibility matching. Deliberate for now: no scoring function exists yet
-- to route writes through, and blocking writes here would stall the
-- personality-test flow, which is launch-critical. Once the Stage 1 matcher's
-- scoring function is built, direct client writes to personality_profiles
-- MUST be replaced with a security definer RPC that validates scores came
-- from real personality_answers rows — see the ranked backlog's "Stage 1
-- matcher" item, which this gap is tracked against, not just this comment.
create policy personality_profiles_all on public.personality_profiles
  for all using (user_id = auth.uid()) with check (user_id = auth.uid());
create policy personality_answers_all on public.personality_answers
  for all using (user_id = auth.uid()) with check (user_id = auth.uid());
