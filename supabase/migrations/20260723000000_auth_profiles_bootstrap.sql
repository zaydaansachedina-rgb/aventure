-- ============================================================================
-- Aventure crew app auth bootstrap: profiles row at signup + server-side
-- age gate
--
-- Two pieces, landing together because both are prerequisites for opening real
-- sign-in (the auth-screens work this unblocks):
--
-- 1. trg_auth_users_create_profile: until now nothing created a public.profiles
--    row when a GoTrue user signed up (verified against the live project: no
--    trigger on auth.users exists). Every crew-side query joins through
--    profiles, and crew_members.member_id FKs to it, so a signed-in user with
--    no profile row breaks the first real write they attempt. The trigger
--    inserts the minimal row (id only); name and date_of_birth are collected
--    on the details screen right after auth completes, same as today's flow.
--
--    SECURITY DEFINER is load-bearing, not a style choice: the trigger fires
--    as the GoTrue role inserting into auth.users, and profiles' RLS has no
--    INSERT policy for any client role (deliberate: profile rows must come
--    from this trusted path, not from clients minting rows for arbitrary
--    ids). Running as definer (the migration role, which bypasses RLS) is
--    what lets the insert through. search_path is pinned so the definer
--    function can't be tricked by a caller's path. Same convention as
--    sync_crew_leader_membership in 20260722100000_crew_members.sql.
--
--    ON CONFLICT DO NOTHING is defense in depth: profiles.id FKs to
--    auth.users with ON DELETE CASCADE, so through the normal GoTrue flow a
--    profile can never pre-exist for a new auth.users insert. The guard keeps
--    admin-side replay or restore edge cases (an auth.users row re-inserted
--    with an id that already has a profile after manual surgery) a no-op
--    instead of a duplicate-key error surfacing to the client as a raw HTTP
--    500 at signup, the single worst place in this flow for a failure.
--
-- 2. profiles.date_of_birth + profiles_age_16_plus: the app is 16+ and the
--    audience includes minors, but until now the 16+ rule existed only as
--    client-side validation on the details screen, persisted nowhere. The
--    constraint enforces the minimum at write time against a birthdate, not a
--    stored age number: a stored age is correct the day it is written and
--    wrong every day after, while a birthdate re-evaluates correctly forever
--    with no extra logic. Nullable because the signup trigger creates the row
--    before age is ever collected (the app treats NULL as onboarding
--    incomplete and routes back to the details screen, so a NULL row can
--    never reach the rest of the app).
--
--    Enforcement beyond this write-time block (what happens to an account
--    that lied and is discovered later: ban, appeal, review) is a moderation
--    feature of its own and stays out of scope here.
-- ============================================================================

create or replace function public.create_profile_on_signup()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  insert into public.profiles (id) values (new.id) on conflict (id) do nothing;
  return new;
end;
$$;

create trigger trg_auth_users_create_profile
  after insert on auth.users
  for each row execute function public.create_profile_on_signup();

-- A pure trigger function, never meant to be called directly. Postgres grants
-- EXECUTE to PUBLIC by default, which would leave it reachable as a public
-- RPC; revoking does not affect trigger firing (Postgres invokes trigger
-- functions through the table's trigger mechanism, not the firing role's
-- EXECUTE grant). Same reasoning as 20260722234000_advisor_hardening.sql.
revoke execute on function public.create_profile_on_signup() from public;

alter table public.profiles
  add column date_of_birth date;

alter table public.profiles
  add constraint profiles_age_16_plus
  check (date_of_birth is null or date_of_birth <= (current_date - interval '16 years'));
