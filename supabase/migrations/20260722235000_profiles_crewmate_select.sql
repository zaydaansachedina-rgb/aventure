-- ============================================================================
-- Aventure crew app — let a crew member read their crew-mates' profiles
--
-- profiles_select_self (20260722100200_crew_rls.sql) only lets a user read
-- their OWN profile row. That's correct for self-editing, but it silently
-- breaks the crew members list: joining crew_members -> profiles to show
-- names/avatars would return null for every member except the querying user,
-- since PostgREST embeds respect RLS on the embedded table too. This was
-- flagged during the earlier /review pass (adversarial finding on
-- profiles_select_self) as a gap the crew-roster feature would hit -- this is
-- that feature landing, so it closes now, not with a silent broken join.
--
-- Reuses is_crew_member() (SECURITY DEFINER, already proven correct) rather
-- than re-deriving the same-crew check inline.
-- ============================================================================

create policy profiles_select_crewmates on public.profiles
  for select using (
    exists (
      select 1 from public.crew_members cm
      where cm.member_id = profiles.id
        and public.is_crew_member(cm.crew_id)
    )
  );
