-- ============================================================================
-- Offerings: price means what pricing_mode says it means
-- ============================================================================
--
-- group_price_cents encoded one reading of price: the whole group pays it,
-- regardless of party size. That is right for an escape room, where the room
-- costs what it costs whether four or eight people turn up. It is wrong for a
-- bouldering gym, which charges per head.
--
-- The onboarding form was carrying that ambiguity in copy rather than in the
-- schema -- the price field's hint read "What a whole group pays for this, not
-- per person." A hint is not a model. A gym owner reading it either prices the
-- whole group (and loses money on small groups) or divides by capacity and hopes
-- nobody books four.
--
-- So: price_cents is a number, and pricing_mode says how to read it.
--
--   per_group   the group pays price_cents, whatever its size
--   per_person  the group pays price_cents * party_size
--
-- RENAME rather than drop-and-add: the `check (> 0)` constraint follows a renamed
-- column automatically, and there is nothing to backfill.

create type public.pricing_mode as enum ('per_person', 'per_group');

alter table public.offerings
  rename column group_price_cents to price_cents;

-- Defaults to per_group deliberately. Every row written before this migration --
-- seeded or live -- meant a whole-group price. Defaulting to per_person would
-- silently reinterpret each one as a per-head rate and multiply every venue's
-- advertised price by its party size.
alter table public.offerings
  add column pricing_mode public.pricing_mode not null default 'per_group';

-- ---- The onboarding RPC ------------------------------------------------------
--
-- DROP then CREATE, never `create or replace`.
--
-- The parameter list changed (p_group_price_cents -> p_price_cents, plus
-- p_pricing_mode). Postgres identifies a function by name AND argument types, so
-- `create or replace` against a changed signature does not replace anything: it
-- creates a SECOND function and leaves the original callable. Both would then be
-- resolvable from submitOnboarding.ts, and which one runs depends on how Postgres
-- ranks the candidates -- the difference between recording the venue's pricing
-- mode and silently discarding it.
--
-- The signature below must match 20260731010000 exactly or the drop is a no-op
-- and the overload survives. venue-pricing.test.mjs asserts the count is 1.
drop function if exists public.create_venue_from_onboarding(
  text, public.venue_type, text, text, text, integer, integer, integer,
  smallint[], time, time, text, text, text, integer
);

create function public.create_venue_from_onboarding(
  p_name                 text,
  p_venue_type           public.venue_type,
  p_contact_name         text,
  p_doorbell_phone       text,
  p_offering_name        text,
  p_price_cents          integer,
  p_capacity             integer,
  p_duration_minutes     integer,
  p_open_days            smallint[],
  p_opens_at             time,
  p_closes_at            time,
  p_venue_type_other     text default null,
  p_address_raw          text default null,
  p_timezone             text default 'America/Toronto',
  p_max_groups_per_day   integer default null,
  p_pricing_mode         public.pricing_mode default 'per_group'
)
returns uuid
language plpgsql
security definer
set search_path = public
as $$
declare
  v_uid      uuid := auth.uid();
  v_venue_id uuid;
  v_day      smallint;
begin
  if v_uid is null then
    raise exception 'not authenticated' using errcode = '28000';
  end if;

  if exists (select 1 from public.venues where owner_user_id = v_uid) then
    raise exception 'venue already exists for this account'
      using errcode = '23505';
  end if;

  if p_open_days is null or cardinality(p_open_days) = 0 then
    raise exception 'at least one open day is required' using errcode = '22023';
  end if;

  if p_closes_at <= p_opens_at then
    raise exception 'closing time must be after opening time'
      using errcode = '22023';
  end if;

  insert into public.venues (
    owner_user_id, name, venue_type, venue_type_other, contact_name,
    doorbell_phone, address_raw, timezone, max_groups_per_day,
    onboarding_completed_at
  ) values (
    v_uid, p_name, p_venue_type, p_venue_type_other, p_contact_name,
    p_doorbell_phone, p_address_raw, coalesce(p_timezone, 'America/Toronto'),
    p_max_groups_per_day, now()
  )
  returning id into v_venue_id;

  insert into public.offerings (
    venue_id, name, price_cents, pricing_mode, capacity, duration_minutes
  ) values (
    v_venue_id, p_offering_name, p_price_cents,
    coalesce(p_pricing_mode, 'per_group'), p_capacity, p_duration_minutes
  );

  foreach v_day in array p_open_days loop
    if v_day < 0 or v_day > 6 then
      raise exception 'day_of_week out of range: %', v_day using errcode = '22023';
    end if;
    insert into public.availability_hours (venue_id, day_of_week, opens_at, closes_at)
    values (v_venue_id, v_day, p_opens_at, p_closes_at);
  end loop;

  return v_venue_id;
end;
$$;

-- Grants do not survive the drop, so they are re-stated rather than assumed.
-- anon stays revoked: creating a venue requires a session, and the function
-- raises 28000 without one anyway. Belt and braces, matching 20260731010000.
revoke execute on function public.create_venue_from_onboarding(
  text, public.venue_type, text, text, text, integer, integer, integer,
  smallint[], time, time, text, text, text, integer, public.pricing_mode
) from public, anon;

grant execute on function public.create_venue_from_onboarding(
  text, public.venue_type, text, text, text, integer, integer, integer,
  smallint[], time, time, text, text, text, integer, public.pricing_mode
) to authenticated;
