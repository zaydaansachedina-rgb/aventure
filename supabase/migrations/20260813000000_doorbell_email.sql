-- ============================================================================
-- The doorbell is an email address, not a phone number
-- ============================================================================
--
-- The doorbell was specified as SMS to a front-desk phone. Buying a number
-- requires government ID verification, which is not happening, so delivery
-- moved to email through Resend on 2026-08-08 (20260808000000_matcher.sql added
-- venues.doorbell_email and doorbell_recipient()).
--
-- The database has been sending email since then. The app never caught up: the
-- onboarding wizard still demands a phone number, settings still shows a
-- "Doorbell SMS number" field, and doorbell_email has no UI at all. A venue
-- owner types the number a booking text will supposedly arrive at, and the
-- actual ping goes to whatever address doorbell_recipient() falls back to.
--
-- Three changes here, in order of how much they matter:
--
--   1. doorbell_email is not in the authenticated column grant, so an owner
--      cannot set their own delivery address even though the policy allows the
--      row. That is the bug that makes the feature unreachable rather than just
--      unbuilt.
--   2. doorbell_phone drops NOT NULL, so onboarding can stop collecting it.
--   3. The onboarding RPC takes p_doorbell_email in place of p_doorbell_phone.

-- ---- 1. Let an owner set their own delivery address --------------------------
-- Column grants are additive, so this extends the list from
-- 20260731000000_venue_write_hardening.sql rather than restating it.
--
-- doorbell_verified and doorbell_verified_at stay OUT, deliberately and for the
-- same reason they were kept out for the phone: a venue must not be able to
-- assert that its own doorbell has been proven to work. Only service_role marks
-- an address verified, and only after something actually delivered to it.
grant update (doorbell_email) on public.venues to authenticated;

-- ---- 2. The phone number stops being required --------------------------------
-- The column stays. Five live venues have a number in it, one of them
-- ('437607178') malformed enough that 20260806000000 had to add its E.164 CHECK
-- as NOT VALID. Dropping the column would destroy the only contact detail we
-- hold for those venues to satisfy a schema tidy; making it nullable costs
-- nothing and keeps the door open if SMS ever arrives.
--
-- The E.164 CHECK is unaffected: a regex comparison against NULL yields NULL,
-- which a CHECK treats as satisfied, so existing rows keep their guarantee and
-- new rows may omit the number.
alter table public.venues
  alter column doorbell_phone drop not null;

comment on column public.venues.doorbell_phone is
  'Legacy. The doorbell delivers by email (see doorbell_email); nothing sends '
  'SMS. Nullable since 2026-08-13 and no longer collected at onboarding. Kept '
  'because it is the only phone contact held for the founding venues.';

-- ---- 2b. When a test message was last sent ----------------------------------
-- Written only by the send-doorbell-test edge function, under service_role, and
-- only after Resend accepted the message. Two jobs:
--
--   * the rate limit. Without a stored timestamp the "Send a test" button is an
--     unmetered send primitive for anyone with an account.
--   * telling the owner something true. "Test sent at 4:12pm, check the inbox"
--     is a fact. It is NOT verification, and must never be rendered as one:
--     Resend accepting a message says nothing about whether it was delivered,
--     let alone read. doorbell_verified stays the stricter claim.
alter table public.venues
  add column if not exists doorbell_test_sent_at timestamptz;

comment on column public.venues.doorbell_test_sent_at is
  'Last time a test message was accepted by the mail provider for this '
  'venue''s doorbell_email. Rate-limit key, and evidence of a send attempt. '
  'NOT proof of delivery -- that is doorbell_verified, which only something '
  'that actually arrived may set. Written by service_role only, deliberately '
  'outside the authenticated update grant.';

-- ---- 3. Onboarding collects an email ----------------------------------------
-- DROP then CREATE, not CREATE OR REPLACE. Postgres refuses to rename an input
-- parameter in place ('cannot change name of input parameter'), and the failure
-- mode when the argument TYPES happen to line up is worse than an error: you get
-- a second overload and PostgREST picks one by named-argument matching. This is
-- the same trap 20260804000000 hit. The signature below is dropped by its exact
-- argument list so exactly one function can survive.
drop function if exists public.create_venue_from_onboarding(
  text, public.venue_type, text, text, text, integer, integer, integer,
  smallint[], time, time, text, text, text, integer, public.pricing_mode
);

create function public.create_venue_from_onboarding(
  p_name                 text,
  p_venue_type           public.venue_type,
  p_contact_name         text,
  p_doorbell_email       text,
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

  -- Checked here rather than left to venues_doorbell_email_shape, because this
  -- is the address every future booking request is delivered to. A venue that
  -- completes onboarding with a typo'd address receives nothing and is given no
  -- reason why: the pings send successfully, to the wrong inbox. Empty is not
  -- allowed either -- doorbell_recipient() would silently fall back to the
  -- owner's login, which is exactly the "whoever signed the contract" address
  -- the separate field exists to avoid.
  if p_doorbell_email is null or btrim(p_doorbell_email) = '' then
    raise exception 'a doorbell email is required' using errcode = '22023';
  end if;

  if btrim(p_doorbell_email) !~ '^[^@\s]+@[^@\s]+\.[^@\s]+$' then
    raise exception 'doorbell email is not a valid address: %', p_doorbell_email
      using errcode = '22023';
  end if;

  if p_open_days is null or cardinality(p_open_days) = 0 then
    raise exception 'at least one open day is required' using errcode = '22023';
  end if;

  if p_closes_at <= p_opens_at then
    raise exception 'closing time must be after opening time'
      using errcode = '22023';
  end if;

  -- doorbell_phone is omitted entirely and takes its new NULL default. Nothing
  -- in the wizard asks for a number any more.
  insert into public.venues (
    owner_user_id, name, venue_type, venue_type_other, contact_name,
    doorbell_email, address_raw, timezone, max_groups_per_day,
    onboarding_completed_at
  ) values (
    v_uid, p_name, p_venue_type, p_venue_type_other, p_contact_name,
    btrim(p_doorbell_email), p_address_raw, coalesce(p_timezone, 'America/Toronto'),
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

revoke execute on function public.create_venue_from_onboarding(
  text, public.venue_type, text, text, text, integer, integer, integer,
  smallint[], time, time, text, text, text, integer, public.pricing_mode
) from public, anon;

grant execute on function public.create_venue_from_onboarding(
  text, public.venue_type, text, text, text, integer, integer, integer,
  smallint[], time, time, text, text, text, integer, public.pricing_mode
) to authenticated;
