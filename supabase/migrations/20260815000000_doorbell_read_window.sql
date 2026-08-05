-- ============================================================================
-- The doorbell link stops reading once the booking stops mattering
-- ============================================================================
--
-- get_booking_by_token filtered on exactly three things: booking id, hash not
-- null, hash matches. It SELECTED b.status and b.request_expires_at and handed
-- them to the client, but never FILTERED on either. respond_to_booking, in the
-- same migration (20260731020000), checks both.
--
-- So the write path expired and the read path did not. A doorbell link kept
-- rendering months after the session, from whatever inbox it landed in.
--
-- That matters because of what the payload carries. booking_notes.type is
-- ('accessibility','dietary','occasion','other'), so the row includes a crew's
-- accessibility and dietary requirements alongside the crew leader's name and
-- party size. The subjects are the crew, not the venue: third parties who never
-- agreed to sit indefinitely in a shared front-desk mailbox, and two of those
-- four categories are health-adjacent.
--
-- Not a compromise. The token still cannot write once the booking is answered;
-- respond_to_booking returns already_answered. This is disclosure only.
--
-- ---- Why starts_at and not request_expires_at --------------------------------
-- The obvious-looking fix, and the one this project's own security note first
-- proposed, is to bound on request_expires_at. That is wrong, and wrong in the
-- direction that breaks the product rather than the direction that leaks.
--
-- request_expires_at is the RESPONSE deadline: 60 minutes at >= 3h lead, 30
-- under, a 10-minute floor (20260626120600_response_windows.sql). A venue that
-- accepts a booking today for a session five weeks out has a
-- request_expires_at that passed within the hour. Any window measured from it
-- would blank the link while the booking is still in the future and the venue
-- still needs to look at it.
--
-- starts_at is when the thing actually happens, which is what "does this
-- booking still matter" means.

create or replace function public.get_booking_by_token(
  p_booking_id uuid,
  p_token      text
)
returns table (
  id                   uuid,
  offering_name        text,
  starts_at            timestamptz,
  ends_at              timestamptz,
  party_size           integer,
  crew_leader_name     text,
  amount_cents         integer,
  payout_amount_cents  integer,
  request_expires_at   timestamptz,
  status               public.booking_status,
  venue_name           text,
  venue_timezone       text,
  notes                jsonb
)
language sql
stable
security definer
set search_path = public, extensions
as $$
  select b.id,
         o.name,
         b.starts_at,
         b.ends_at,
         b.party_size,
         b.crew_leader_name,
         b.amount_cents,
         b.payout_amount_cents,
         b.request_expires_at,
         b.status,
         v.name,
         v.timezone,
         -- The notes are the sensitive half, and they have a shorter useful
         -- life than the rest of the row. A venue needs someone's dietary and
         -- accessibility requirements up to and during the session. Afterwards
         -- they need the confirmation reference and the money, not the health
         -- information. So the notes go dark first, at the end of the session,
         -- while the operational fields survive the full window below.
         case
           when coalesce(b.ends_at, b.starts_at) > now() then
             coalesce(
               (select jsonb_agg(jsonb_build_object('type', n.type, 'body', n.body)
                                 order by n.created_at)
                  from public.booking_notes n
                 where n.booking_id = b.id),
               '[]'::jsonb
             )
           else '[]'::jsonb
         end
    from public.bookings b
    join public.offerings o on o.id = b.offering_id
    join public.venues    v on v.id = b.venue_id
   where b.id = p_booking_id
     and b.doorbell_token_hash is not null
     and b.doorbell_token_hash = encode(digest(p_token, 'sha256'), 'hex')
     -- The whole row goes dark 30 days after the session. Long enough that a
     -- venue can still pull up the confirmation reference for a dispute or an
     -- invoice; short enough that a link recovered from a mailbox, a browser
     -- history or a retained access log a year later is worth nothing.
     --
     -- Deliberately NOT keyed on status: a pending booking nobody ever answered
     -- should also stop being readable, and its starts_at is the same honest
     -- measure of whether anyone still cares.
     and b.starts_at > now() - interval '30 days';
$$;

comment on function public.get_booking_by_token is
  'Reads one booking for a bearer doorbell token. Two windows: the notes jsonb '
  'empties at the end of the session, and the whole row stops resolving 30 days '
  'after starts_at. Bounded on starts_at, never on request_expires_at, which is '
  'a minutes-long response deadline and would blank a link before the session.';
