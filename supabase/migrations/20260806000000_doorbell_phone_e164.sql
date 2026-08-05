-- ============================================================================
-- The doorbell number has to be a number that can actually receive a text
-- ============================================================================
--
-- doorbell_phone was `text not null` with no constraint, and the only guard was
-- isLikelyPhone() in the wizard: 7 to 15 digits after stripping punctuation.
-- That accepts 1234567. It accepts 999999999999. And it accepted 437607178 --
-- nine digits, one short of a real Toronto number -- into this project's live
-- data, alongside the correct 4376071789. The same number, typed twice, once
-- truncated.
--
-- That venue's doorbell could never ring, and nothing would ever have said so.
-- The booking would time out, the crew would be routed to a backup venue, and
-- the venue would conclude Aventure does not send business.
--
-- Storage is E.164 from here: a leading +, a non-zero country code, then 7 to 14
-- more digits. One canonical form, so "(416) 555-0148" and "416-555-0148" and
-- "+14165550148" stop being three different rows for one phone.

-- ---- Normalise what can be normalised unambiguously -------------------------
-- Ten bare digits in a +1 country is a North American number missing its code.
-- That inference is safe. Nine digits is not a number missing anything, it is a
-- number missing a digit, and there is no honest way to guess which one.
update public.venues
   set doorbell_phone = '+1' || regexp_replace(doorbell_phone, '\D', '', 'g')
 where doorbell_phone !~ '^\+'
   and length(regexp_replace(doorbell_phone, '\D', '', 'g')) = 10;

update public.venues
   set doorbell_phone = '+' || regexp_replace(doorbell_phone, '\D', '', 'g')
 where doorbell_phone !~ '^\+'
   and length(regexp_replace(doorbell_phone, '\D', '', 'g')) = 11
   and regexp_replace(doorbell_phone, '\D', '', 'g') like '1%';

-- ---- The constraint ---------------------------------------------------------
-- NOT VALID, deliberately.
--
-- A plain CHECK would fail to apply at all while a single unfixable row exists,
-- which means the choice would be between shipping no constraint and inventing a
-- phone number to satisfy it. Inventing one is worse than leaving it broken: a
-- plausible-looking wrong number is indistinguishable from a right one.
--
-- NOT VALID skips only the initial scan. Every INSERT and every UPDATE is
-- checked from this moment on, so the bad row is frozen -- and the instant an
-- owner edits that venue for any reason, the save is rejected until the number
-- is real. The settings screen surfaces it before they get that far.
--
-- Run `alter table public.venues validate constraint venues_doorbell_phone_e164;`
-- once the remaining rows are fixed; it takes a brief lock and confirms the
-- table is clean.
alter table public.venues
  add constraint venues_doorbell_phone_e164
  check (doorbell_phone ~ '^\+[1-9]\d{7,14}$')
  not valid;

comment on constraint venues_doorbell_phone_e164 on public.venues is
  'E.164. NOT VALID because pre-existing rows include a truncated number that '
  'cannot be honestly repaired; enforced on every write from 2026-08-06.';

comment on column public.venues.doorbell_verified is
  'Never written yet. Onboarding refuses to advance without the wizard flag, but '
  'no SMS is sent, so this is false for every venue. Only a real verification '
  'send may set it true -- see the doorbell work in TODOS.md.';
