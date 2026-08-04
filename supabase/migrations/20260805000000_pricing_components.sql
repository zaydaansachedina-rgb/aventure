-- ============================================================================
-- Pricing components: a venue charges in parts, so model the parts
-- ============================================================================
--
-- NOT YET APPLIED TO THE CLOUD PROJECT. Awaiting approval.
--
-- offerings carried one price and one pricing_mode (20260804000000). That holds
-- for an escape room and breaks for everything else. A bouldering gym charges a
-- day pass AND shoe rental. A restaurant quotes a per-head estimate plus
-- add-ons. Folding those into one number forces the venue to either overquote
-- (and look expensive next to the venue down the street) or underquote (and ask
-- the crew for money at the door, which is the exact moment "just show up" dies).
--
-- So: an offering has line items, and one function adds them up.
--
-- ---- Why normalized rather than a jsonb blob -------------------------------
-- Matching has to filter on price. A budget filter needs to compare a computed
-- total against a crew's per-head budget across every candidate venue in the
-- GTA, which is a SQL-side aggregate over rows. In jsonb that becomes a
-- sequential scan that deserialises every blob to add up three numbers, and it
-- cannot be indexed usefully because the aggregate depends on party_size.
-- Per-row CHECK constraints (amount > 0, a real enum on basis) and per-row RLS
-- also stop existing the moment this is a blob: a policy cannot grant a crew
-- read on the second element of an array. Normalized wins on all three.
--
-- ---- The three bases -------------------------------------------------------
-- per_person  amount x party_size          -- day pass, per-head dinner estimate
-- per_group   amount x ceil(size/capacity) -- the ROOM, the lane, the bay
-- flat        amount x 1                   -- booking fee, cleaning fee
--
-- per_group is deliberately not "x 1". A party of 10 at an escape room with a
-- capacity of 6 books TWO rooms and pays twice. Defining per_group as a straight
-- single charge would have made it identical to flat, and would have quoted that
-- crew half of what the venue actually bills them.

create type public.pricing_basis as enum ('per_person', 'per_group', 'flat');

-- ---- Currency sits on the venue, not the line item -------------------------
-- A venue does not charge CAD for admission and USD for shoe rental. Putting
-- currency on each row invites mixed-currency offerings that no total can
-- honestly sum. TODOS.md has flagged the missing currency column as P2 "must
-- land before the first CAD payout" since 2026-07-31; this is that column.
alter table public.venues
  add column currency char(3) not null default 'CAD';

comment on column public.venues.currency is
  'ISO 4217. The company launches in the GTA and Stripe Connect settles CAD there.';

-- ---- The line items --------------------------------------------------------
create table public.offering_price_items (
  id             uuid primary key default gen_random_uuid(),
  offering_id    uuid not null references public.offerings (id) on delete cascade,

  name           text not null,                    -- "Day pass", "Shoe rental"
  amount_cents   integer not null check (amount_cents > 0),
  basis          public.pricing_basis not null,

  -- Optional means "the crew might not owe this", not "we might not quote it".
  -- See compute_offering_total: the quoted total includes optional items by
  -- default, because a crew that is quoted $40 and billed $48 at the door has
  -- been lied to, and a crew quoted $48 that pays $40 has been given a discount.
  is_required    boolean not null default true,

  -- DISPLAY ONLY. Never read by the total. "Waived if they bring their own
  -- shoes" is a sentence, not a rule -- there is no structured signal for
  -- "brought own gear" anywhere in the schema, and inventing one that the
  -- computation trusts would make the quote depend on an unverifiable claim.
  condition_note text,

  sort_order     integer not null default 0,
  is_active      boolean not null default true,
  created_at     timestamptz not null default now(),
  updated_at     timestamptz not null default now()
);

create index offering_price_items_offering_idx
  on public.offering_price_items (offering_id, sort_order) where is_active;

create trigger trg_offering_price_items_updated_at
  before update on public.offering_price_items
  for each row execute function public.set_updated_at();

-- ---- Carry the existing single price across ---------------------------------
-- Every offering becomes one required line item. Nothing is invented: the name
-- is the offering's own, and the basis maps straight off pricing_mode.
insert into public.offering_price_items
  (offering_id, name, amount_cents, basis, is_required, sort_order)
select o.id,
       'Admission',
       o.price_cents,
       case o.pricing_mode
         when 'per_person' then 'per_person'::public.pricing_basis
         else 'per_group'::public.pricing_basis
       end,
       true,
       0
  from public.offerings o;

-- One representation, not two. Leaving price_cents alongside the items would
-- give every reader a choice of which to trust, and they would diverge.
alter table public.offerings drop column price_cents;
alter table public.offerings drop column pricing_mode;

-- public.pricing_mode (the TYPE) survives on purpose: it is the onboarding
-- wizard's two-option vocabulary and the RPC's parameter type. The wizard asks a
-- venue to describe its main price; the model supports a third basis the wizard
-- does not offer, because booking fees are added later in settings, not during
-- a five-minute signup.

-- ---- The one function that knows how to add this up -------------------------
-- SECURITY INVOKER on purpose. RLS then answers "who may price this": an owner
-- prices their own draft, a crew prices only published offerings, and the
-- service-role matcher bypasses both. A SECURITY DEFINER version would happily
-- quote an unpublished venue's prices to anyone who guessed an offering id.
create function public.compute_offering_total(
  p_offering_id  uuid,
  p_party_size   integer,
  -- False quotes only what the crew certainly owes. Used for the "from" price on
  -- a browse card, never for the number they confirm against.
  p_include_optional boolean default true
)
returns table (
  total_cents       integer,
  per_person_cents  integer,
  currency          char(3),
  item_count        integer
)
language sql
stable
set search_path = public
as $$
  with o as (
    select og.id, og.capacity, v.currency
      from public.offerings og
      join public.venues v on v.id = og.venue_id
     where og.id = p_offering_id
  ),
  lines as (
    select case i.basis
             when 'per_person' then i.amount_cents * greatest(p_party_size, 1)
             -- ceil(size / capacity): a party of 10 in rooms of 6 pays for two.
             when 'per_group'  then i.amount_cents *
                                    ceil(greatest(p_party_size, 1)::numeric
                                         / greatest(o.capacity, 1))::integer
             else i.amount_cents
           end as cents
      from public.offering_price_items i
      cross join o
     where i.offering_id = p_offering_id
       and i.is_active
       and (i.is_required or p_include_optional)
  )
  select coalesce(sum(l.cents), 0)::integer,
         -- Rounded UP. A crew told "about $23 each" that is billed $23.34 has
         -- been nickel-and-dimed; told $24 and billed $23.34, they are fine.
         -- per_person_cents * party_size therefore may exceed total_cents by a
         -- few cents, which is why both numbers are returned and the TOTAL is
         -- what gets charged.
         ceil(coalesce(sum(l.cents), 0)::numeric
              / greatest(p_party_size, 1))::integer,
         o.currency,
         count(l.cents)::integer
    from o left join lines l on true
   group by o.currency;
$$;

-- ---- RLS ---------------------------------------------------------------------
alter table public.offering_price_items enable row level security;

-- Owners write their own prices. Same shape as offering_slots_all
-- (20260626120800_rls.sql:38), which reaches the venue through offerings.
create policy offering_price_items_owner on public.offering_price_items
  for all
  using (public.owns_venue((select venue_id from public.offerings o where o.id = offering_id)))
  with check (public.owns_venue((select venue_id from public.offerings o where o.id = offering_id)));

-- "Published" is three conditions, not one: the line item is active, the
-- offering is active, and the venue has finished onboarding and is accepting
-- bookings. A venue half way through the wizard, or one that has paused itself
-- for a staff shortage, must not surface a price to a crew that could then be
-- matched to it.
--
-- SECURITY DEFINER for the same reason owns_venue is (20260626120100:60): a
-- policy's subqueries run as the CALLER, so an inline `exists (select ... from
-- venues)` is itself filtered by venues' RLS. venues has no consumer policy, so
-- the subquery returns nothing, the offering looks unpublished to everyone, and
-- a crew sees zero prices. Routing through a definer function answers "is this
-- published" without handing the crew any read on venues at all -- which is a
-- disclosure decision (name, address, phone) that belongs to the consumer app,
-- not to this migration.
create or replace function public.venue_is_published(p_venue_id uuid)
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (
    select 1 from public.venues v
     where v.id = p_venue_id
       and v.accepting_bookings
       and v.onboarding_completed_at is not null
  );
$$;

create or replace function public.offering_is_published(p_offering_id uuid)
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (
    select 1 from public.offerings o
     where o.id = p_offering_id
       and o.is_active
       and public.venue_is_published(o.venue_id)
  );
$$;

-- Crew reads PUBLISHED pricing only, and read is all they get.
create policy offering_price_items_crew_read on public.offering_price_items
  for select
  to authenticated
  using (is_active and public.offering_is_published(offering_id));

-- Policies grant row visibility; they do not grant the verb. Without the grant,
-- an authenticated user hits "permission denied for table" before RLS is ever
-- consulted.
--
-- The write verbs go to `authenticated`, not because crew may write, but because
-- Supabase has ONE authenticated role covering both a venue owner and a crew
-- member. There is no role to grant writes to more narrowly, so the scoping is
-- RLS's job: offering_price_items_owner is the only policy with a WITH CHECK, so
-- an insert from anyone who does not own the venue fails it, and an update from
-- them matches zero rows. Same shape as offerings below, and as the rest of the
-- venue-owned tables since 20260626120800.
revoke all on public.offering_price_items from anon, authenticated;
grant select, insert, update, delete on public.offering_price_items to authenticated;

-- ---- The parent row has the same gap ----------------------------------------
-- offerings has had exactly one policy since 20260626120800: offerings_all,
-- scoped to owns_venue(). No consumer policy exists, so a crew user reading a
-- price item would see the item and not the offering it belongs to, and could
-- not join to capacity -- which compute_offering_total needs.
create policy offerings_crew_read on public.offerings
  for select
  to authenticated
  using (is_active and public.venue_is_published(venue_id));

-- Narrow, on purpose. offerings has no sensitive columns today, but the venue
-- side owns this table and will add some; naming the readable columns now means
-- a future column is private by default rather than public by accident.
revoke all on public.offerings from anon, authenticated;
grant select (id, venue_id, name, capacity, duration_minutes, is_active, sort_order)
  on public.offerings to authenticated;
grant insert, update, delete on public.offerings to authenticated;

-- ---- Onboarding RPC: same signature, new destination -------------------------
-- The parameter list is UNCHANGED, so this is a genuine create-or-replace and
-- none of the overload hazard from 20260804000000 applies. submitOnboarding.ts
-- needs no edit. Only the body moves: the wizard's single price now lands as the
-- offering's first line item instead of a column on the offering.
create or replace function public.create_venue_from_onboarding(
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
  v_uid         uuid := auth.uid();
  v_venue_id    uuid;
  v_offering_id uuid;
  v_day         smallint;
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

  insert into public.offerings (venue_id, name, capacity, duration_minutes)
  values (v_venue_id, p_offering_name, p_capacity, p_duration_minutes)
  returning id into v_offering_id;

  insert into public.offering_price_items
    (offering_id, name, amount_cents, basis, is_required, sort_order)
  values (
    v_offering_id, 'Admission', p_price_cents,
    case coalesce(p_pricing_mode, 'per_group')
      when 'per_person' then 'per_person'::public.pricing_basis
      else 'per_group'::public.pricing_basis
    end,
    true, 0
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
