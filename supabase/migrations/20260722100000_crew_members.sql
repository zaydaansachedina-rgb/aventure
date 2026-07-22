-- ============================================================================
-- Aventure crew app — crew_members
--
-- crews carries only a single leader_user_id, so there is no way to represent
-- the rest of a crew's members yet. This is that join table. Extends the
-- shared consumer schema (…120050_shared_consumer.sql) — those tables are not
-- touched here.
-- ============================================================================

create table public.crew_members (
  id          uuid primary key default gen_random_uuid(),
  crew_id     uuid not null references public.crews (id) on delete cascade,
  member_id   uuid not null references public.profiles (id) on delete cascade,
  role        text not null default 'member' check (role in ('leader', 'member')),
  joined_at   timestamptz not null default now(),
  constraint crew_members_unique_membership unique (crew_id, member_id)
);

create index crew_members_crew_idx on public.crew_members (crew_id);
create index crew_members_member_idx on public.crew_members (member_id);

-- Enabled here, not in a later migration: a gap between CREATE TABLE and
-- ENABLE RLS would leave this table briefly readable/writable by anyone
-- holding the anon/authenticated key. Policies themselves live in
-- 20260722100200_crew_rls.sql, once is_crew_member() exists to write them against.
alter table public.crew_members enable row level security;

-- Backfill: every existing crew whose leader_user_id is set gets that leader
-- as its first membership row. A crew whose leader_user_id is already null
-- (leader's account was deleted before this migration ran) has no user left
-- to backfill and stays memberless — there's no data to derive a member from.
insert into public.crew_members (crew_id, member_id, role)
select id, leader_user_id, 'leader'
from public.crews
where leader_user_id is not null
on conflict (crew_id, member_id) do nothing;

-- The backfill above only makes the "every crew's leader is in crew_members"
-- invariant true once, at migration time. This trigger keeps it true going
-- forward for every crew created or re-led afterward, instead of depending on
-- every future write path to crews.leader_user_id remembering to also write
-- crew_members. SECURITY DEFINER is required, not optional: crews may someday
-- be insertable/updatable directly by the authenticated role (it isn't yet —
-- shared_consumer.sql left crews RLS deny-all — but this trigger has to keep
-- working once that lands), and crew_members_insert's own policy (in
-- 20260722100200_crew_rls.sql) blocks a client from ever inserting role =
-- 'leader' for themselves. That policy is correct for client-direct inserts;
-- this trigger is a different, trusted path — the crew's own leader_user_id
-- deciding who crew_members marks as leader — so it has to bypass that policy
-- deliberately, the same reasoning as is_crew_member() above.
create or replace function public.sync_crew_leader_membership()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  if new.leader_user_id is null then
    return new;
  end if;

  -- Leadership transfer: demote whoever currently holds 'leader' on this crew
  -- if it isn't the incoming leader, so the one-leader-per-crew unique index
  -- (crew_members_one_leader_idx, added in 20260722100200_crew_rls.sql) never
  -- sees a second 'leader' row.
  update public.crew_members
  set role = 'member'
  where crew_id = new.id
    and role = 'leader'
    and member_id <> new.leader_user_id;

  insert into public.crew_members (crew_id, member_id, role)
  values (new.id, new.leader_user_id, 'leader')
  on conflict (crew_id, member_id) do update set role = 'leader';

  return new;
end;
$$;

create trigger trg_crews_sync_leader_membership
  after insert or update of leader_user_id on public.crews
  for each row execute function public.sync_crew_leader_membership();
