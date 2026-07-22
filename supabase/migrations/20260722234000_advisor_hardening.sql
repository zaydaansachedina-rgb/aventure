-- ============================================================================
-- Aventure crew app — search_path + RPC-exposure hardening
--
-- Two things the Supabase security advisor flagged after the crew_members /
-- personality / crew_rls migrations landed:
--
-- 1. set_personality_scored_at() was missing `set search_path`, unlike its
--    sibling trigger functions in that same batch (is_crew_member,
--    sync_crew_leader_membership). Same fix, no ambiguity.
--
-- 2. Postgres grants EXECUTE to PUBLIC by default on function creation, so
--    sync_crew_leader_membership() -- a pure trigger function, never meant to
--    be called directly -- was reachable as a public RPC
--    (/rest/v1/rpc/sync_crew_leader_membership). Revoking EXECUTE from PUBLIC
--    doesn't affect trigger firing: Postgres invokes trigger functions through
--    the table's own trigger mechanism, not through the firing role's EXECUTE
--    grant on the function -- verified via PGlite before this was applied here.
--
-- is_crew_member() is deliberately NOT touched: its EXECUTE grant to
-- `authenticated` is load-bearing, since crew_members_select's RLS policy
-- calls it as the querying role. Revoking there would break that policy, not
-- just close an RPC surface -- flagged separately, not fixed blind.
-- ============================================================================

create or replace function public.set_personality_scored_at()
returns trigger
language plpgsql
set search_path = public
as $$
begin
  new.scored_at := now();
  return new;
end;
$$;

revoke execute on function public.sync_crew_leader_membership() from public;
