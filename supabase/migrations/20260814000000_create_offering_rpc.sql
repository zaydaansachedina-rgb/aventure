-- ============================================================================
-- A venue can add an offering, and never a priced-at-zero one
-- ============================================================================
--
-- Settings could edit and remove offerings but not create them. The only way to
-- get a second experience into the system was onboarding (which creates exactly
-- one) or someone editing the database by hand.
--
-- Doing this as a function rather than a plain INSERT from the client, because
-- an offering and its first price are one fact, not two.
--
-- The client-side alternative is two round trips: insert the offering, then
-- insert the price item. If the second fails -- offline, a rejected constraint,
-- a closed tab -- the venue is left with an offering that has no price items at
-- all. compute_offering_total sums the items it finds, so an offering with none
-- totals zero, and the matcher will happily offer it to a crew as a free
-- booking. Nothing about that state looks wrong from the settings screen: the
-- offering is listed, active, and shows an empty price list that reads like
-- "not filled in yet" rather than "this is bookable for nothing".
--
-- One transaction removes that state from the set of things that can exist.

create or replace function public.create_offering_with_price(
  p_venue_id         uuid,
  p_name             text,
  p_capacity         integer,
  p_duration_minutes integer,
  p_price_cents      integer,
  p_price_name       text default 'Admission',
  p_basis            public.pricing_basis default 'per_person'
)
returns uuid
language plpgsql
security definer
set search_path = public
as $$
declare
  v_offering_id uuid;
  v_sort        integer;
begin
  -- SECURITY DEFINER means RLS does not apply inside this function, so the
  -- ownership check has to be explicit. owns_venue() reads auth.uid(); a caller
  -- passing someone else's venue id gets 42501 rather than a new offering on a
  -- venue they do not own.
  if not public.owns_venue(p_venue_id) then
    raise exception 'not your venue' using errcode = '42501';
  end if;

  if p_name is null or btrim(p_name) = '' then
    raise exception 'an offering needs a name' using errcode = '22023';
  end if;

  -- Checked here rather than left to the column CHECKs so the message is a
  -- sentence. A raw constraint violation surfaces to the owner as
  -- 'new row for relation "offerings" violates check constraint
  -- "offerings_capacity_check"', which tells them nothing about what to type.
  if p_capacity is null or p_capacity < 1 then
    raise exception 'capacity must be at least 1' using errcode = '22023';
  end if;

  if p_duration_minutes is null or p_duration_minutes <= 0 then
    raise exception 'duration must be more than zero minutes' using errcode = '22023';
  end if;

  if p_price_cents is null or p_price_cents <= 0 then
    raise exception 'a price above zero is required' using errcode = '22023';
  end if;

  -- Appended to the end of the venue's list. An owner adding a third experience
  -- expects it below the two they already had, not above them.
  select coalesce(max(sort_order), -1) + 1 into v_sort
    from public.offerings where venue_id = p_venue_id;

  insert into public.offerings (venue_id, name, capacity, duration_minutes, sort_order)
  values (p_venue_id, btrim(p_name), p_capacity, p_duration_minutes, v_sort)
  returning id into v_offering_id;

  insert into public.offering_price_items
    (offering_id, name, amount_cents, basis, is_required, sort_order)
  values (
    v_offering_id,
    coalesce(nullif(btrim(p_price_name), ''), 'Admission'),
    p_price_cents,
    coalesce(p_basis, 'per_person'),
    true,
    0
  );

  return v_offering_id;
end;
$$;

comment on function public.create_offering_with_price is
  'Creates an offering and its first required price item in one transaction, so '
  'an offering with no pricing (which computes a total of zero and is bookable '
  'for free) cannot exist. Ownership is checked against auth.uid().';

-- Postgres grants EXECUTE to PUBLIC on creation, which would leave this callable
-- by anon. Same hardening as every other function in this schema.
revoke execute on function public.create_offering_with_price(
  uuid, text, integer, integer, integer, text, public.pricing_basis
) from public, anon;

grant execute on function public.create_offering_with_price(
  uuid, text, integer, integer, integer, text, public.pricing_basis
) to authenticated;
