// Screen V10 — Settings. One scrolling column of section cards, each its own
// edit-and-save context: the Save button stays quiet (disabled) until a field in
// that section changes, then becomes active. Framed as editing existing values,
// not first-time entry. Same Golden Hour shell as the rest of the app.
import { useEffect, useRef, useState } from "react";
import type { ReactNode } from "react";
import { Link, useLocation } from "react-router-dom";
import { Button, cn } from "@aventure/shared/design";
import { useAsync } from "../../lib/useAsync.js";
import {
  getVenue,
  getOfferings,
  getAvailability,
  updateVenueBasics,
  setAcceptingBookings,
  setDayOpen,
  createPriceItem,
  updatePriceItem,
  removePriceItem,
  removeOffering,
  createOffering,
  sendDoorbellTest,
} from "../../data/repo.js";
import type {
  OfferingView,
  PriceItemView,
  VenueSummary,
  AvailabilityRange,
} from "../../data/repo.js";
import type { PricingBasis } from "@aventure/shared";
import { formatPriceItem } from "../../lib/format.js";
import { isEmail, normaliseEmail } from "../../lib/email.js";
import { useAuth } from "../../lib/auth/AuthProvider.js";
import { Card } from "../../components/ui.js";
import { Field } from "../../onboarding/components/Field.js";

// 0 = Monday ... 6 = Sunday (matches AvailabilityRange.dayOfWeek).
const DAY_NAMES = [
  "Monday",
  "Tuesday",
  "Wednesday",
  "Thursday",
  "Friday",
  "Saturday",
  "Sunday",
];

// "23:00" -> "11:00 PM"
function to12h(hhmm: string): string {
  const [h = 0, m = 0] = hhmm.split(":").map((n) => parseInt(n, 10));
  const ampm = h < 12 ? "AM" : "PM";
  const hr = h % 12 || 12;
  return `${hr}:${String(m).padStart(2, "0")} ${ampm}`;
}

// ---- Local-edit hook --------------------------------------------------------
export type SaveStatus = "idle" | "saving" | "saved" | "error";

// Seeds a draft + baseline from async-loaded data, tracks whether the draft has
// diverged from what is actually stored, and commits through `writer`.
//
// The load-bearing line is `setBaseline(draft)` INSIDE the try, after the await.
// The previous version ran it unconditionally with no write at all, so the
// screen reported success for something that never left the browser: an owner
// could change their doorbell number, read "Saved", and never receive a booking
// again. Baseline now moves only when the database has confirmed the write.
//
// On failure the baseline stays put, which means `dirty` stays true, the Save
// button stays enabled, and every character the owner typed is still on screen.
// Losing their work on top of failing the save would be the second insult.
// A writer may return the canonical stored values. The phone field needs this:
// an owner types "416 555 0148", the database stores "+14165550148", and without
// echoing that back the form keeps showing the un-normalised text as though it
// were what is saved.
function useEditable<T>(loaded: T | null, writer?: (draft: T) => Promise<T | void>) {
  const [draft, setDraft] = useState<T | null>(null);
  const [baseline, setBaseline] = useState<T | null>(null);
  const [status, setStatus] = useState<SaveStatus>("idle");
  const [error, setError] = useState<string | null>(null);
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);
  // Ref-backed, not state-backed: a double-click fires both handlers in the same
  // tick, before a re-render has disabled the button.
  const inFlight = useRef(false);

  useEffect(() => {
    if (loaded !== null && draft === null) {
      setDraft(loaded);
      setBaseline(loaded);
    }
  }, [loaded, draft]);

  useEffect(() => () => {
    if (timer.current) clearTimeout(timer.current);
  }, []);

  const dirty =
    draft !== null &&
    baseline !== null &&
    JSON.stringify(draft) !== JSON.stringify(baseline);

  function update(next: T) {
    setDraft(next);
    // Any edit clears a stale "Saved" or a previous failure. Leaving the old
    // error under a field the owner has since fixed reads as still-broken.
    if (status !== "saving") {
      setStatus("idle");
      setError(null);
    }
  }

  async function save() {
    if (draft === null || !writer || inFlight.current) return;
    inFlight.current = true;
    setStatus("saving");
    setError(null);
    if (timer.current) clearTimeout(timer.current);

    try {
      const canonical = (await writer(draft)) ?? draft;
      setDraft(canonical);
      setBaseline(canonical);
      setStatus("saved");
      timer.current = setTimeout(() => setStatus("idle"), 2600);
    } catch (e) {
      setStatus("error");
      setError(e instanceof Error ? e.message : "Something went wrong saving this.");
    } finally {
      inFlight.current = false;
    }
  }

  return { draft, dirty, status, error, update, save, setError, setStatus };
}

export function SettingsScreen() {
  const venue = useAsync(getVenue, []);
  // Waits for the venue id rather than firing unscoped. Passing "" would send a
  // query PostgREST answers with zero rows, which is safe but renders "No
  // pricing set yet" for a beat on every load.
  const venueId = venue.data?.id ?? null;
  const offerings = useAsync(
    () => (venueId ? getOfferings(venueId) : Promise.resolve([])),
    [venueId],
  );
  const availability = useAsync(getAvailability, []);
  const location = useLocation();

  // Nav items (Offerings, Venue profile) deep-link here via a hash anchor.
  useEffect(() => {
    if (!location.hash) return;
    const el = document.getElementById(location.hash.slice(1));
    el?.scrollIntoView({ behavior: "smooth", block: "start" });
  }, [location.hash]);

  return (
    <div className="mx-auto flex max-w-2xl flex-col gap-6">
      <header>
        <h1 className="font-display text-3xl font-semibold text-ink">Settings</h1>
        <p className="mt-1 text-muted-dark">
          Edit anything you set up during onboarding. Changes save per section.
        </p>
      </header>

      <div id="venue-basics" className="scroll-mt-6">
        <VenueBasicsSection venue={venue.data} />
      </div>
      <div id="offerings" className="scroll-mt-6">
        <OfferingsSection
          venueId={venue.data?.id ?? null}
          offerings={offerings.data}
          reload={offerings.refetch}
        />
      </div>
      <AvailabilitySection
        venueId={venue.data?.id ?? null}
        availability={availability.data}
        reload={availability.refetch}
      />
      <AccountSection />
      <BookingsSection
        venueId={venue.data?.id ?? null}
        accepting={venue.data?.acceptingBookings ?? null}
      />

      <div className="pt-1">
        <Link
          to="/"
          className="text-sm font-medium text-error hover:underline"
        >
          Log out
        </Link>
      </div>
    </div>
  );
}

// ---- Section shell ----------------------------------------------------------
// The negative margins have to track Card's padding exactly, or the header rule
// and the footer bar stop reaching the card edges. Card moved from p-5 to
// p-6 sm:p-8 in the spacing pass; these followed it.
const BLEED_X = "-mx-6 px-6 sm:-mx-8 sm:px-8";

function SectionCard({
  title,
  description,
  children,
  dirty,
  status = "idle",
  error,
  onSave,
}: {
  title: string;
  description: string;
  children: ReactNode;
  dirty?: boolean;
  status?: SaveStatus;
  error?: string | null;
  onSave?: () => void;
}) {
  const saving = status === "saving";

  return (
    <Card>
      {/* BLEED_X only, no vertical bleed.

          This carried -mt-6 sm:-mt-8 as well, which cancelled the card's whole
          top padding (Card is p-6 sm:p-8) and left every section title flush
          against the top border. The horizontal bleed is the part that earns its
          keep, so the divider spans the full width of the card; the vertical
          half just removed air.

          The block is then weighted downward on purpose: pt-3 on top of the
          card's own padding, and only pb-1.5 under the description. Title and
          description are one unit, and the rule beneath them belongs to that
          unit rather than floating between it and the fields below. Space above
          separates sections; space below would only weaken the association
          between a heading and the rule that underlines it.

          Above the title: 36px, 44px at sm. Below the description: 6px, which
          reads as roughly 9px once the text's own line-height is counted. */}
      <div className={cn(BLEED_X, "mb-6 border-b border-divider pt-3 pb-1.5")}>
        <h2 className="font-display text-lg font-semibold text-ink">{title}</h2>
        <p className="mt-1 text-sm text-muted-dark">{description}</p>
      </div>

      <div className="flex flex-col gap-4">{children}</div>

      {onSave ? (
        <div
          className={cn(
            BLEED_X,
            "-mb-6 mt-6 flex flex-wrap items-center justify-end gap-3 rounded-b-lg border-t border-divider bg-cream py-3 sm:-mb-8",
          )}
        >
          {/* One slot, three mutually exclusive messages. "Saved" is reachable
              only from a resolved write; an error never renders next to it. */}
          {status === "saved" ? (
            <span className="mr-auto text-sm font-medium text-success">Saved</span>
          ) : status === "error" ? (
            <span role="alert" className="mr-auto text-sm font-medium text-error">
              {error ?? "That did not save. Your changes are still here, try again."}
            </span>
          ) : null}

          <Button onClick={onSave} disabled={!dirty || saving}>
            {saving ? "Saving..." : "Save changes"}
          </Button>
        </div>
      ) : null}
    </Card>
  );
}

// ---- Toggle -----------------------------------------------------------------
function Toggle({
  on,
  onChange,
  label,
  disabled = false,
}: {
  on: boolean;
  onChange: () => void;
  label: string;
  disabled?: boolean;
}) {
  return (
    <button
      type="button"
      role="switch"
      aria-checked={on}
      aria-label={label}
      disabled={disabled}
      onClick={onChange}
      className={cn(
        "relative h-6 w-11 shrink-0 rounded-full transition-colors",
        "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-secondary focus-visible:ring-offset-2 focus-visible:ring-offset-cream",
        disabled ? "cursor-not-allowed opacity-50" : null,
        on ? "bg-secondary" : "bg-divider",
      )}
    >
      <span
        className={cn(
          "absolute left-0.5 top-0.5 h-5 w-5 rounded-full bg-card shadow-sm transition-transform",
          on ? "translate-x-5" : "translate-x-0",
        )}
      />
    </button>
  );
}

// The one control on this screen that proves something rather than asserting it.
//
// It sends a real message through the same provider a real booking request uses.
// That is the entire point: onboarding used to offer a "Send a test text" that
// sent nothing and a "Yes, it works" that recorded a verification nobody had
// performed. An owner cannot tell a fake round trip from a real one, so the only
// safe version is the real one.
//
// Deliberately does NOT say "verified" on success. Resend accepting a message is
// not proof it was delivered, and certainly not that anyone read it. It reports
// exactly what happened -- we sent one, here is where it went -- and leaves the
// judgement to the person who can actually go and look in the inbox.
function DoorbellTest({ dirty }: { dirty: boolean }) {
  const [state, setState] = useState<"idle" | "sending" | "sent" | "error">("idle");
  const [message, setMessage] = useState<string | null>(null);

  async function send() {
    setState("sending");
    setMessage(null);
    try {
      const to = await sendDoorbellTest();
      setState("sent");
      setMessage(to);
    } catch (e) {
      setState("error");
      setMessage(e instanceof Error ? e.message : "The message could not be sent.");
    }
  }

  return (
    <div className="rounded-md bg-cream px-4 py-3.5">
      {state === "sent" ? (
        <p className="text-sm text-ink">
          <span className="font-semibold text-success">Test sent</span> to{" "}
          <span className="font-semibold">{message}</span>. If it does not turn up,
          the address is wrong or the mail is being filtered, and a real booking
          request would go the same way.
        </p>
      ) : (
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <p className="text-sm text-muted-dark">
            {dirty
              ? "Save your changes first, then send a test to the new address."
              : "Send yourself a test to check a booking request would actually arrive."}
          </p>
          <Button
            variant="secondary"
            onClick={() => void send()}
            disabled={state === "sending" || dirty}
            className="shrink-0"
          >
            {state === "sending" ? "Sending…" : "Send a test"}
          </Button>
        </div>
      )}
      {state === "error" && message ? (
        <p className="mt-2 text-sm font-medium text-error">{message}</p>
      ) : null}
    </div>
  );
}

// ---- Venue basics -----------------------------------------------------------
interface BasicsDraft {
  name: string;
  address: string;
  contactName: string;
  doorbellEmail: string;
}

function VenueBasicsSection({ venue }: { venue: VenueSummary | null }) {
  const loaded: BasicsDraft | null = venue
    ? {
        name: venue.name,
        address: venue.address,
        contactName: venue.contactName,
        doorbellEmail: venue.doorbellEmail,
      }
    : null;

  const { draft, dirty, status, error, update, save, setStatus, setError } = useEditable(
    loaded,
    async (next) => {
      if (!venue) throw new Error("Venue is still loading.");
      // Normalise before the write, not after. The database constraint would
      // reject a malformed address with a Postgres error string that means
      // nothing to a venue owner, so translate here and fail with words.
      const email = normaliseEmail(next.doorbellEmail);
      if (!isEmail(email)) {
        throw new Error(
          "That does not look like an email address. Booking requests would go nowhere.",
        );
      }
      if (!next.name.trim()) throw new Error("A venue needs a name.");
      await updateVenueBasics(venue.id, { ...next, doorbellEmail: email });
      // Echo the stored form back so the field shows what is actually saved.
      return { ...next, doorbellEmail: email };
    },
  );

  const emailOk = draft ? isEmail(draft.doorbellEmail) : true;

  return (
    <SectionCard
      title="Venue basics"
      description="What crews and the booking engine see."
      dirty={dirty}
      status={status}
      error={error}
      onSave={() => {
        void save();
      }}
    >
      {draft ? (
        <>
          <Field
            label="Venue name"
            value={draft.name}
            onChange={(e) => update({ ...draft, name: e.target.value })}
          />
          <Field
            label="Address"
            hint="The address a crew will actually arrive at."
            value={draft.address}
            onChange={(e) => update({ ...draft, address: e.target.value })}
          />
          <div className="grid gap-4 sm:grid-cols-2">
            <Field
              label="Contact name"
              value={draft.contactName}
              onChange={(e) => update({ ...draft, contactName: e.target.value })}
            />
            <Field
              label="Doorbell email"
              type="email"
              hint="Where a booking request lands. Use the address someone actually watches."
              value={draft.doorbellEmail}
              onChange={(e) => {
                setStatus("idle");
                setError(null);
                update({ ...draft, doorbellEmail: e.target.value });
              }}
              error={
                draft.doorbellEmail.trim() && !emailOk
                  ? "Not a complete address. A booking request would go nowhere."
                  : undefined
              }
            />
          </div>

          {/* Two different states, and conflating them is how an owner ends up
              believing a blank field is fine.

              Empty is the dangerous one: doorbell_recipient() coalesces to the
              owner's login, so requests still arrive, just at the address the
              separate field exists to avoid. Nothing looks broken.

              Set-but-unproven is the honest caveat: doorbell_verified is false
              for every venue, an owner cannot set it (the column is outside the
              update grant), and it only flips when something has actually
              delivered. */}
          {venue && !draft.doorbellEmail.trim() ? (
            <p className="rounded-md border border-primary/40 bg-primary/5 px-4 py-3 text-sm text-ink">
              <span className="font-semibold">No doorbell address set.</span> Booking
              requests are going to your login address instead. Add the address your
              front desk watches.
            </p>
          ) : venue && emailOk ? (
            <DoorbellTest dirty={dirty} />
          ) : null}
        </>
      ) : (
        <p className="text-muted-dark">Loading…</p>
      )}
    </SectionCard>
  );
}

// ---- Offerings and prices ---------------------------------------------------
//
// A real editor. Add, change and remove line items, and remove a whole offering.
//
// Every action writes on its own rather than batching behind one Save. A price
// list is a set of independent facts, not a form: an owner correcting a typo in
// "Shoe rental" has no reason to also re-commit the day pass, and a batch save
// makes a single failure ambiguous about which rows landed.
//
// Removal is a soft delete both here and in repo.ts. compute_offering_total
// ignores inactive rows, so it disappears from every price a crew sees, while a
// booking taken last week can still be explained by the prices that were live
// when it was taken.
function PriceItemRow({
  item,
  capacity,
  onSaved,
}: {
  item: PriceItemView;
  capacity: number;
  onSaved: () => void;
}) {
  const [draft, setDraft] = useState(item);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const dirty = JSON.stringify(draft) !== JSON.stringify(item);

  async function run(fn: () => Promise<void>) {
    if (busy) return;
    setBusy(true);
    setError(null);
    try {
      await fn();
      onSaved();
    } catch (e) {
      setError(e instanceof Error ? e.message : "That did not save.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <li className="flex flex-col gap-2 rounded-lg border border-divider p-3">
      <div className="grid gap-2 sm:grid-cols-[1fr_7rem]">
        <Field
          label="What it is"
          value={draft.name}
          onChange={(e) => setDraft({ ...draft, name: e.target.value })}
        />
        <Field
          label="Amount"
          type="number"
          min={0}
          step="0.01"
          inputMode="decimal"
          value={String(draft.amountCents / 100)}
          onChange={(e) =>
            setDraft({ ...draft, amountCents: Math.round((parseFloat(e.target.value) || 0) * 100) })
          }
        />
      </div>

      <div className="flex flex-wrap items-center gap-3">
        <label className="flex items-center gap-2 text-sm text-ink">
          <span className="text-muted-dark">Charged</span>
          <select
            value={draft.basis}
            onChange={(e) => setDraft({ ...draft, basis: e.target.value as PricingBasis })}
            className="h-10 rounded-md border border-divider bg-card px-2 text-sm text-ink focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary"
          >
            <option value="per_person">per person</option>
            <option value="per_group">per group</option>
            <option value="flat">once per booking</option>
          </select>
        </label>

        <label className="flex items-center gap-2 text-sm text-muted-dark">
          <input
            type="checkbox"
            checked={!draft.isRequired}
            onChange={(e) => setDraft({ ...draft, isRequired: !e.target.checked })}
            className="h-4 w-4 rounded border-divider text-primary focus-visible:ring-2 focus-visible:ring-primary"
          />
          Optional
        </label>

        <span className="ml-auto text-sm tabular-nums text-muted-dark">
          {formatPriceItem(draft.amountCents, draft.basis, capacity)}
        </span>
      </div>

      {error ? (
        <p role="alert" className="text-sm font-medium text-error">
          {error}
        </p>
      ) : null}

      <div className="flex items-center justify-between gap-3">
        <Button
          variant="ghost"
          size="md"
          disabled={busy}
          onClick={() => void run(() => removePriceItem(item.id))}
        >
          Remove
        </Button>
        <Button
          size="md"
          disabled={!dirty || busy}
          onClick={() =>
            void run(() =>
              updatePriceItem(item.id, {
                name: draft.name,
                amountCents: draft.amountCents,
                basis: draft.basis,
                isRequired: draft.isRequired,
                conditionNote: draft.conditionNote,
              }),
            )
          }
        >
          {busy ? "Saving..." : "Save"}
        </Button>
      </div>
    </li>
  );
}

function AddPriceItem({ offeringId, onAdded }: { offeringId: string; onAdded: () => void }) {
  const [open, setOpen] = useState(false);
  const [name, setName] = useState("");
  const [amount, setAmount] = useState("");
  const [basis, setBasis] = useState<PricingBasis>("per_person");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  if (!open) {
    return (
      <Button variant="secondary" size="md" onClick={() => setOpen(true)}>
        Add a line item
      </Button>
    );
  }

  return (
    <div className="flex flex-col gap-2 rounded-lg border border-dashed border-divider p-3">
      <div className="grid gap-2 sm:grid-cols-[1fr_7rem]">
        <Field
          label="What it is"
          hint="Day pass, shoe rental, booking fee."
          value={name}
          onChange={(e) => setName(e.target.value)}
          autoFocus
        />
        <Field
          label="Amount"
          type="number"
          min={0}
          step="0.01"
          inputMode="decimal"
          value={amount}
          onChange={(e) => setAmount(e.target.value)}
        />
      </div>
      <label className="flex items-center gap-2 text-sm text-ink">
        <span className="text-muted-dark">Charged</span>
        <select
          value={basis}
          onChange={(e) => setBasis(e.target.value as PricingBasis)}
          className="h-10 rounded-md border border-divider bg-card px-2 text-sm text-ink focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary"
        >
          <option value="per_person">per person</option>
          <option value="per_group">per group</option>
          <option value="flat">once per booking</option>
        </select>
      </label>
      {error ? (
        <p role="alert" className="text-sm font-medium text-error">
          {error}
        </p>
      ) : null}
      <div className="flex items-center justify-end gap-3">
        <Button variant="ghost" size="md" disabled={busy} onClick={() => setOpen(false)}>
          Cancel
        </Button>
        <Button
          size="md"
          disabled={busy}
          onClick={async () => {
            setBusy(true);
            setError(null);
            try {
              await createPriceItem(offeringId, {
                name,
                amountCents: Math.round((parseFloat(amount) || 0) * 100),
                basis,
                isRequired: true,
                conditionNote: null,
              });
              setName("");
              setAmount("");
              setOpen(false);
              onAdded();
            } catch (e) {
              setError(e instanceof Error ? e.message : "That did not save.");
            } finally {
              setBusy(false);
            }
          }}
        >
          {busy ? "Adding..." : "Add"}
        </Button>
      </div>
    </div>
  );
}

// Creating an offering asks for a price in the same form, because the database
// will not accept one without it. An offering with no price items totals zero
// and is bookable for free, and the version of this form that let you "add the
// price later" would have made that state reachable in one tap.
function AddOffering({ venueId, onAdded }: { venueId: string; onAdded: () => void }) {
  const [open, setOpen] = useState(false);
  const [name, setName] = useState("");
  const [capacity, setCapacity] = useState("");
  const [duration, setDuration] = useState("");
  const [priceName, setPriceName] = useState("Admission");
  const [amount, setAmount] = useState("");
  const [basis, setBasis] = useState<PricingBasis>("per_person");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  if (!open) {
    return (
      <Button variant="secondary" size="md" onClick={() => setOpen(true)}>
        Add an experience
      </Button>
    );
  }

  return (
    <div className="flex flex-col gap-3 rounded-lg border border-dashed border-divider p-4">
      <p className="text-sm font-semibold text-ink">New experience</p>

      <Field
        label="What is it called"
        hint="What a crew will see. Bouldering session, The Lost Vault, Lane hire."
        value={name}
        onChange={(e) => setName(e.target.value)}
        autoFocus
      />

      <div className="grid gap-3 sm:grid-cols-2">
        <Field
          label="How many people fit"
          type="number"
          min={1}
          step="1"
          inputMode="numeric"
          value={capacity}
          onChange={(e) => setCapacity(e.target.value)}
        />
        <Field
          label="How long, in minutes"
          type="number"
          min={1}
          step="5"
          inputMode="numeric"
          value={duration}
          onChange={(e) => setDuration(e.target.value)}
        />
      </div>

      <div className="grid gap-3 sm:grid-cols-[1fr_7rem]">
        <Field
          label="First price line"
          hint="You can add more after, like shoe rental."
          value={priceName}
          onChange={(e) => setPriceName(e.target.value)}
        />
        <Field
          label="Amount"
          type="number"
          min={0}
          step="0.01"
          inputMode="decimal"
          value={amount}
          onChange={(e) => setAmount(e.target.value)}
        />
      </div>

      <label className="flex items-center gap-2 text-sm text-ink">
        <span className="text-muted-dark">Charged</span>
        <select
          value={basis}
          onChange={(e) => setBasis(e.target.value as PricingBasis)}
          className="h-10 rounded-md border border-divider bg-card px-2 text-sm text-ink focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary"
        >
          <option value="per_person">per person</option>
          <option value="per_group">per group</option>
          <option value="flat">once per booking</option>
        </select>
      </label>

      {error ? (
        <p role="alert" className="text-sm font-medium text-error">
          {error}
        </p>
      ) : null}

      <div className="flex items-center justify-end gap-3">
        <Button variant="ghost" size="md" disabled={busy} onClick={() => setOpen(false)}>
          Cancel
        </Button>
        <Button
          size="md"
          disabled={busy}
          onClick={async () => {
            setBusy(true);
            setError(null);
            try {
              await createOffering(venueId, {
                name,
                capacity: parseInt(capacity, 10),
                durationMinutes: parseInt(duration, 10),
                priceName,
                priceCents: Math.round((parseFloat(amount) || 0) * 100),
                basis,
              });
              setName("");
              setCapacity("");
              setDuration("");
              setPriceName("Admission");
              setAmount("");
              setOpen(false);
              onAdded();
            } catch (e) {
              setError(e instanceof Error ? e.message : "That did not save.");
            } finally {
              setBusy(false);
            }
          }}
        >
          {busy ? "Adding…" : "Add experience"}
        </Button>
      </div>
    </div>
  );
}

function OfferingsSection({
  venueId,
  offerings,
  reload,
}: {
  // Null while the venue row is in flight. The add form needs a real id to
  // write against, so it stays hidden rather than rendering a button that
  // cannot work yet.
  venueId: string | null;
  offerings: OfferingView[] | null;
  reload: () => void;
}) {
  const [removing, setRemoving] = useState<string | null>(null);

  return (
    <SectionCard
      title="Offerings and prices"
      description="The experiences you run, what they cost, and how many fit."
    >
      {offerings ? (
        <div className="flex flex-col divide-y divide-divider">
          {offerings.map((o, i) => (
            <div key={o.id} className={cn("flex flex-col gap-3", i === 0 ? "pb-4" : "py-4")}>
              <div className="flex items-baseline justify-between gap-3">
                <p className="font-medium text-ink">{o.name}</p>
                <p className="shrink-0 text-xs text-muted-dark">
                  up to {o.capacity} · {o.durationMinutes} min
                </p>
              </div>

              {o.priceItems.length > 0 ? (
                <ul className="flex flex-col gap-2">
                  {o.priceItems.map((item) => (
                    <PriceItemRow
                      key={item.id}
                      item={item}
                      capacity={o.capacity}
                      onSaved={reload}
                    />
                  ))}
                </ul>
              ) : (
                <p className="text-xs text-muted-dark">
                  No pricing set yet. Add a line item so crews can be quoted.
                </p>
              )}

              <div className="flex flex-wrap items-center justify-between gap-3">
                <AddPriceItem offeringId={o.id} onAdded={reload} />
                {/* Two taps, no modal. Removing an offering is reversible in the
                    database (is_active, not a delete) but invisible from here
                    once done, so the confirm exists to stop a mis-tap, not to
                    warn about permanence. */}
                {removing === o.id ? (
                  <span className="flex items-center gap-2 text-sm">
                    <span className="text-muted-dark">Remove {o.name}?</span>
                    <Button variant="ghost" size="md" onClick={() => setRemoving(null)}>
                      Keep
                    </Button>
                    <Button
                      size="md"
                      onClick={async () => {
                        await removeOffering(o.id);
                        setRemoving(null);
                        reload();
                      }}
                    >
                      Remove
                    </Button>
                  </span>
                ) : (
                  <Button variant="ghost" size="md" onClick={() => setRemoving(o.id)}>
                    Remove this offering
                  </Button>
                )}
              </div>
            </div>
          ))}
          {/* This spot has held two different apologies. First a
              <Link to="/settings"> reading "Add or remove an offering", on the
              settings page itself, which did nothing at all. Then an honest note
              saying the editor did not exist and to email us. Now it is the
              editor. */}
          {venueId ? (
            <div className="pt-4">
              <AddOffering venueId={venueId} onAdded={reload} />
            </div>
          ) : null}
        </div>
      ) : (
        <p className="text-muted-dark">Loading…</p>
      )}
    </SectionCard>
  );
}

// ---- Availability and hours -------------------------------------------------
// Each toggle writes on its own, immediately. There is no Save button because
// there is nothing to batch: a switch that has already moved cannot be "unsaved",
// and pairing it with a Save button invites an owner to flip it and walk away.
//
// A day with more than one range is READ-ONLY here. availability_hours exists to
// support split shifts (11:00-14:00 and 17:00-23:00), but this control can only
// express one range, so a round trip through it would delete the evening shift
// with no warning. The calendar screen owns that case.
function AvailabilitySection({
  venueId,
  availability,
  reload,
}: {
  venueId: string | null;
  availability: AvailabilityRange[] | null;
  reload: () => void;
}) {
  const [pendingDay, setPendingDay] = useState<number | null>(null);
  const [error, setError] = useState<string | null>(null);

  const days = availability
    ? DAY_NAMES.map((_, d) => {
        const ranges = availability.filter((r) => r.dayOfWeek === d);
        return { dayOfWeek: d, ranges, open: ranges.length > 0, split: ranges.length > 1 };
      })
    : null;

  async function toggle(dayOfWeek: number, open: boolean) {
    if (!venueId || pendingDay !== null) return;
    setPendingDay(dayOfWeek);
    setError(null);
    try {
      await setDayOpen(venueId, dayOfWeek, open);
      reload();
    } catch (e) {
      setError(
        `${DAY_NAMES[dayOfWeek]} did not save. ${e instanceof Error ? e.message : "Try again."}`,
      );
    } finally {
      setPendingDay(null);
    }
  }

  return (
    <SectionCard
      title="Availability and hours"
      description="Your standard week. Each switch saves on its own. For times, date overrides and the full grid, open the calendar."
    >
      {days ? (
        <div className="flex flex-col divide-y divide-divider">
          {error ? (
            <p role="alert" className="pb-3 text-sm font-medium text-error">
              {error}
            </p>
          ) : null}
          {days.map((day, i) => (
            <div
              key={day.dayOfWeek}
              className={cn("flex items-center gap-3", i === 0 && !error ? "pb-3" : "py-3")}
            >
              <Toggle
                on={day.open}
                disabled={day.split || pendingDay !== null || !venueId}
                label={`${DAY_NAMES[day.dayOfWeek]} open`}
                onChange={() => void toggle(day.dayOfWeek, !day.open)}
              />
              <span
                className={cn("w-24 text-sm font-medium", day.open ? "text-ink" : "text-muted")}
              >
                {DAY_NAMES[day.dayOfWeek]}
              </span>
              <span
                className={cn(
                  "ml-auto text-right text-sm tabular-nums",
                  day.open ? "text-ink" : "text-muted",
                )}
              >
                {pendingDay === day.dayOfWeek ? (
                  "Saving..."
                ) : day.split ? (
                  <>
                    {day.ranges.map((r) => `${to12h(r.opensAt)} to ${to12h(r.closesAt)}`).join(", ")}
                    <span className="block text-xs text-muted-dark">
                      Two shifts. Edit in the calendar.
                    </span>
                  </>
                ) : day.ranges[0] ? (
                  `${to12h(day.ranges[0].opensAt)} to ${to12h(day.ranges[0].closesAt)}`
                ) : (
                  "Closed"
                )}
              </span>
            </div>
          ))}
          <div className="pt-4">
            <Link
              to="/calendar"
              className="text-sm font-semibold text-secondary hover:underline"
            >
              Open calendar for date overrides
            </Link>
          </div>
        </div>
      ) : (
        <p className="text-muted-dark">Loading…</p>
      )}
    </SectionCard>
  );
}

// ---- Account ----------------------------------------------------------------
// Read-only, and short, because everything it used to show was invented.
//
// The email was hardcoded to hello@thevault.co and there is no email column on
// venues; the real address lives in auth.users. The password block was worse:
// this app signs in with an emailed code and has no password at all, so "Last
// changed 3 months ago" described an event that could not have happened, and the
// two password fields wrote nowhere.
//
// Changing the sign-in address is a real flow (auth.updateUser sends
// confirmations to both addresses and does not apply until one is clicked), so
// it needs a pending state this screen does not have. Its own task.
function AccountSection() {
  const { user } = useAuth();

  return (
    <SectionCard title="Account" description="How you sign in.">
      <div>
        <p className="text-sm font-medium text-ink">Email</p>
        <p className="mt-1 text-sm text-muted-dark">
          {user?.email ?? "Loading…"}
        </p>
        <p className="mt-2 text-sm text-muted-dark">
          We email a sign-in code here. There is no password to change.
        </p>
      </div>
    </SectionCard>
  );
}

// ---- Bookings (pause) -------------------------------------------------------
// This one never had a Save button, so it failed differently from the rest: the
// switch moved, nothing was written, and a venue that paused itself mid-rush
// kept receiving requests. Writes on toggle, and rolls the switch back if the
// write fails, because a switch showing "paused" over a venue that is not paused
// is the whole bug again.
function BookingsSection({
  venueId,
  accepting,
}: {
  venueId: string | null;
  accepting: boolean | null;
}) {
  const [paused, setPaused] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (accepting !== null) setPaused(!accepting);
  }, [accepting]);

  async function toggle() {
    if (!venueId || saving) return;
    const next = !paused;
    setPaused(next); // optimistic: the switch should feel instant
    setSaving(true);
    setError(null);
    try {
      await setAcceptingBookings(venueId, !next);
    } catch (e) {
      setPaused(!next); // put it back; the venue's real state did not change
      setError(
        e instanceof Error
          ? `That did not save. ${e.message}`
          : "That did not save. Your booking status is unchanged.",
      );
    } finally {
      setSaving(false);
    }
  }

  return (
    <SectionCard title="Bookings" description="Stop new requests when you are slammed.">
      <div className="flex items-center justify-between gap-4">
        <div>
          <p className="font-medium text-ink">
            {paused ? "Bookings paused" : "Pause new bookings"}
          </p>
          <p className="mt-1 max-w-md text-sm text-muted-dark">
            Crews cannot book you while paused. Existing bookings are unaffected,
            anything already confirmed stays on your calendar.
          </p>
          {error ? (
            <p role="alert" className="mt-2 text-sm font-medium text-error">
              {error}
            </p>
          ) : null}
        </div>
        <Toggle
          on={paused}
          disabled={saving || !venueId}
          label="Pause new bookings"
          onChange={() => void toggle()}
        />
      </div>
    </SectionCard>
  );
}
