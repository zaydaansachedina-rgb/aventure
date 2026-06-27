-- ============================================================================
-- Aventure venue app — dynamic response windows
--
-- The venue's response window must NOT be a flat 10 minutes. Crews book quests
-- for a future time (hours or days out), so the window scales to how soon the
-- quest is, and the SMS ping is held out of quiet hours for far-out quests.
--
-- The tiers live here, in ONE place. Nothing else hardcodes a timeout.
--
-- Tiers (lead = starts_at - from_ts):
--   >= 48h  : respond by 9:00 AM venue-local the next morning (many hours)
--   >= 12h  : 3 hours to respond
--   >=  3h  : 60 minutes
--   <   3h  : 30 minutes (same-evening crunch)
-- Bounds: never run past starts_at - 60m (leave room to route a backup), and
-- always give at least a 10-minute floor even for last-minute quests.
--
-- notify_after (when it's OK to send the SMS):
--   genuinely soon quest (lead < 6h)  -> notify immediately, even at night
--   otherwise, if requested 22:00-08:00 venue-local -> hold until 08:00
--   otherwise -> notify immediately
-- ============================================================================

create or replace function public.compute_response_window(
  p_from      timestamptz,   -- requested_at (booking) / offered_at (offer)
  p_starts_at timestamptz,   -- the quest start time
  p_tz        text           -- venue IANA timezone
)
returns table (expires_at timestamptz, notify_after timestamptz)
language plpgsql
stable
as $$
declare
  v_tz         text      := coalesce(p_tz, 'UTC');
  v_lead       interval  := p_starts_at - p_from;
  v_local      timestamp := p_from at time zone v_tz;          -- venue wall-clock
  v_local_hour int       := extract(hour from v_local)::int;
  v_buffer     interval  := interval '60 minutes';             -- room to route a backup
  v_floor      interval  := interval '10 minutes';             -- minimum window
  v_very_soon  boolean   := v_lead < interval '6 hours';
  v_expires    timestamptz;
  v_notify     timestamptz;
begin
  -- ---- Response window, scaled to quest proximity ----
  if v_lead >= interval '48 hours' then
    -- Days out: deadline is 9:00 AM venue-local tomorrow.
    v_expires := (date_trunc('day', v_local) + interval '1 day' + interval '9 hours')
                   at time zone v_tz;
  elsif v_lead >= interval '12 hours' then
    v_expires := p_from + interval '3 hours';
  elsif v_lead >= interval '3 hours' then
    v_expires := p_from + interval '60 minutes';
  else
    v_expires := p_from + interval '30 minutes';
  end if;

  -- Never let the window run past the quest; keep a buffer for backup routing.
  if v_expires > p_starts_at - v_buffer then
    v_expires := p_starts_at - v_buffer;
  end if;
  -- ...but always honour a minimum window, even for last-minute quests.
  if v_expires < p_from + v_floor then
    v_expires := p_from + v_floor;
  end if;

  -- ---- Quiet hours: hold the SMS for far-out quests; soon quests ping now ----
  if v_very_soon then
    v_notify := p_from;                                          -- justified to wake them
  elsif v_local_hour >= 22 then
    -- Late tonight -> hold until 08:00 tomorrow.
    v_notify := (date_trunc('day', v_local) + interval '1 day' + interval '8 hours')
                  at time zone v_tz;
  elsif v_local_hour < 8 then
    -- Pre-dawn -> hold until 08:00 today.
    v_notify := (date_trunc('day', v_local) + interval '8 hours') at time zone v_tz;
  else
    v_notify := p_from;
  end if;

  -- A hold must never outlast the response deadline; if it would, ping now.
  if v_notify > v_expires then
    v_notify := p_from;
  end if;

  expires_at   := v_expires;
  notify_after := v_notify;
  return next;
end;
$$;

comment on function public.compute_response_window is
  'Single source of truth for the venue response window + SMS quiet-hours hold. '
  'Scales to quest proximity; never a fixed 10 minutes.';

-- ---- Booking trigger: fill request_expires_at + notify_after on insert ----
create or replace function public.bookings_set_windows()
returns trigger
language plpgsql
as $$
declare
  v_tz text;
  v_win record;
begin
  if new.requested_at is null then
    new.requested_at := now();
  end if;

  select timezone into v_tz from public.venues where id = new.venue_id;
  select * into v_win
    from public.compute_response_window(new.requested_at, new.starts_at, coalesce(v_tz, 'UTC'));

  -- Respect explicit values if the caller set them; otherwise compute.
  if new.request_expires_at is null then
    new.request_expires_at := v_win.expires_at;
  end if;
  if new.notify_after is null then
    new.notify_after := v_win.notify_after;
  end if;

  return new;
end;
$$;

create trigger trg_bookings_set_windows
  before insert on public.bookings
  for each row execute function public.bookings_set_windows();

-- ---- Offer trigger: same model, scaled from offered_at + quest_starts_at ----
create or replace function public.offers_set_windows()
returns trigger
language plpgsql
as $$
declare
  v_tz text;
  v_win record;
begin
  if new.offered_at is null then
    new.offered_at := now();
  end if;

  select timezone into v_tz from public.venues where id = new.venue_id;
  select * into v_win
    from public.compute_response_window(new.offered_at, new.quest_starts_at, coalesce(v_tz, 'UTC'));

  if new.expires_at is null then
    new.expires_at := v_win.expires_at;
  end if;
  if new.notify_after is null then
    new.notify_after := v_win.notify_after;
  end if;

  return new;
end;
$$;

create trigger trg_offers_set_windows
  before insert on public.booking_offers
  for each row execute function public.offers_set_windows();

-- NOTE: windows are set on INSERT. If a quest is rescheduled (starts_at moves),
-- clear request_expires_at / notify_after and re-run, or recompute in the app.
