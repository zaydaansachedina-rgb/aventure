# Changelog

Notable changes to aventure, newest first.

The format follows [Keep a Changelog](https://keepachangelog.com/en/1.1.0/) and
the version in `VERSION` follows [Semantic Versioning](https://semver.org/).

Versioning begins at 0.1.0. Work before this entry lives in git history only.

## [0.1.0.0] - 2026-08-05

The release that connects the two halves of the marketplace. Until now the venue
side could be built, signed into and configured, but nothing had ever rung its
doorbell except a person clicking a test fixture.

- **The matcher, end to end.** `match_crew_request` ranks candidate venues and
  works down a ladder, `dispatch-pings` delivers each ping by email on a
  per-minute cron schedule, and accepting a ping links the booking back to its
  crew request so the ladder closes behind it. Hardened against two acceptances
  landing at once, and the dispatcher fails closed rather than open when it has
  no shared secret.

- **Email sign-in unified on codes.** One six-digit code, every time, instead of
  sometimes a code and sometimes a link. Sign-in now survives a reload and a new
  tab, holds its place on the code step while the owner goes to fetch the code,
  and speaks one error vocabulary instead of three.

- **Venues can run themselves.** A venue edits and removes its own offerings and
  prices, settings persist instead of silently discarding, and phone numbers
  that cannot receive a call are refused at entry. The app no longer assumes the
  venue operating it is us.

- **Timezones.** Every clock renders in the venue's own timezone rather than New
  York. The accompanying backfill was dropped after it turned out to have
  nothing correct to fix.

- **An experience can never be bookable for nothing.** An offering with no active
  price totalled zero, and because the matcher ranks cheapest first, that
  offering would have outranked every honestly priced venue in the region and
  taken bookings at no charge. Removing the last price on a live experience is
  now refused outright, and the matcher will not put a zero total on a ladder
  even if one reaches it some other way.

- **Security.** The doorbell's read window now expires instead of staying open
  forever. Offerings are scoped to their owner, so one venue can no longer see
  another's. The dispatcher fails closed without its secret, compares that secret
  in constant time, escapes venue-supplied text before it reaches an inbox, and
  keeps venue contact addresses out of its own response body. The hole `pg_net`
  leaves open is shut.

- **Design and honest copy.** Six design findings closed, settings header
  hierarchy reweighted, left nav scrolls instead of clipping its own footer.
  Screens no longer tell a venue the crew has already paid, or promise a sign-in
  link that is never sent.
