// Screen V10 — Settings. One scrolling column of section cards, each its own
// edit-and-save context: the Save button stays quiet (disabled) until a field in
// that section changes, then becomes active. Framed as editing existing values,
// not first-time entry. Same Golden Hour shell as the rest of the app.
import { useEffect, useRef, useState } from "react";
import type { ReactNode } from "react";
import { Link, useLocation } from "react-router-dom";
import { Button, cn } from "@aventure/shared/design";
import { useAsync } from "../../lib/useAsync.js";
import { getVenue, getOfferings, getAvailability } from "../../data/repo.js";
import { formatMoney, formatOfferingPrice, groupTotalCents } from "../../lib/format.js";
import type { PricingMode } from "@aventure/shared";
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
// Seeds a draft + baseline from async-loaded data, exposes a dirty flag (draft
// differs from the last saved baseline), and a save() that commits the baseline
// and flashes a brief "Saved" affordance. No backend — state lives here.
function useEditable<T>(loaded: T | null) {
  const [draft, setDraft] = useState<T | null>(null);
  const [baseline, setBaseline] = useState<T | null>(null);
  const [justSaved, setJustSaved] = useState(false);
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);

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
    setJustSaved(false);
  }

  function save() {
    setBaseline(draft);
    setJustSaved(true);
    if (timer.current) clearTimeout(timer.current);
    timer.current = setTimeout(() => setJustSaved(false), 2200);
  }

  return { draft, dirty, justSaved, update, save };
}

export function SettingsScreen() {
  const venue = useAsync(getVenue, []);
  const offerings = useAsync(getOfferings, []);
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
        <OfferingsSection offerings={offerings.data} />
      </div>
      <AvailabilitySection availability={availability.data} />
      <AccountSection />
      <BookingsSection accepting={venue.data?.acceptingBookings ?? null} />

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
function SectionCard({
  title,
  description,
  children,
  dirty,
  justSaved,
  onSave,
}: {
  title: string;
  description: string;
  children: ReactNode;
  dirty?: boolean;
  justSaved?: boolean;
  onSave?: () => void;
}) {
  return (
    <Card>
      <div className="-mx-5 -mt-5 mb-5 border-b border-divider px-5 pb-4">
        <h2 className="font-display text-lg font-semibold text-ink">{title}</h2>
        <p className="mt-0.5 text-sm text-muted-dark">{description}</p>
      </div>

      <div className="flex flex-col gap-4">{children}</div>

      {onSave ? (
        <div className="-mx-5 -mb-5 mt-5 flex items-center justify-end gap-3 rounded-b-lg border-t border-divider bg-cream px-5 py-3">
          {justSaved ? (
            <span className="mr-auto text-sm font-medium text-success">
              Saved
            </span>
          ) : null}
          <Button onClick={onSave} disabled={!dirty}>
            Save changes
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
}: {
  on: boolean;
  onChange: () => void;
  label: string;
}) {
  return (
    <button
      type="button"
      role="switch"
      aria-checked={on}
      aria-label={label}
      onClick={onChange}
      className={cn(
        "relative h-6 w-11 shrink-0 rounded-full transition-colors",
        "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-secondary focus-visible:ring-offset-2 focus-visible:ring-offset-cream",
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

// ---- Venue basics -----------------------------------------------------------
interface BasicsDraft {
  name: string;
  city: string;
  contactName: string;
  doorbellPhone: string;
}

function VenueBasicsSection({
  venue,
}: {
  venue: { name: string; city: string; contactName: string; doorbellPhone: string } | null;
}) {
  const loaded: BasicsDraft | null = venue
    ? {
        name: venue.name,
        city: venue.city,
        contactName: venue.contactName,
        doorbellPhone: venue.doorbellPhone,
      }
    : null;
  const { draft, dirty, justSaved, update, save } = useEditable(loaded);

  return (
    <SectionCard
      title="Venue basics"
      description="What crews and the booking engine see."
      dirty={dirty}
      justSaved={justSaved}
      onSave={save}
    >
      {draft ? (
        <>
          <Field
            label="Venue name"
            value={draft.name}
            onChange={(e) => update({ ...draft, name: e.target.value })}
          />
          <Field
            label="Address and city"
            value={draft.city}
            onChange={(e) => update({ ...draft, city: e.target.value })}
          />
          <div className="grid gap-4 sm:grid-cols-2">
            <Field
              label="Contact name"
              value={draft.contactName}
              onChange={(e) => update({ ...draft, contactName: e.target.value })}
            />
            <Field
              label="Doorbell SMS number"
              type="tel"
              hint="Where a text lands when a crew wants to book."
              value={draft.doorbellPhone}
              onChange={(e) => update({ ...draft, doorbellPhone: e.target.value })}
            />
          </div>
        </>
      ) : (
        <p className="text-muted-dark">Loading…</p>
      )}
    </SectionCard>
  );
}

// ---- Offerings and prices ---------------------------------------------------
interface OfferingDraft {
  id: string;
  name: string;
  priceCents: number;
  pricingMode: PricingMode;
  capacity: number;
}

function OfferingsSection({
  offerings,
}: {
  offerings:
    | { id: string; name: string; priceCents: number; pricingMode: PricingMode; capacity: number }[]
    | null;
}) {
  const loaded: OfferingDraft[] | null = offerings
    ? offerings.map((o) => ({
        id: o.id,
        name: o.name,
        priceCents: o.priceCents,
        pricingMode: o.pricingMode,
        capacity: o.capacity,
      }))
    : null;
  const { draft, dirty, justSaved, update, save } = useEditable(loaded);

  function patch(id: string, next: Partial<OfferingDraft>) {
    if (!draft) return;
    update(draft.map((o) => (o.id === id ? { ...o, ...next } : o)));
  }

  return (
    <SectionCard
      title="Offerings and prices"
      description="The experiences you run, what they cost, and how many fit."
      dirty={dirty}
      justSaved={justSaved}
      onSave={save}
    >
      {draft ? (
        <div className="flex flex-col divide-y divide-divider">
          {draft.map((o, i) => (
            <div key={o.id} className={cn("flex flex-col gap-3", i === 0 ? "pb-4" : "py-4")}>
              <p className="font-medium text-ink">{o.name}</p>
              <div className="grid gap-4 sm:grid-cols-2">
                <Field
                  // The label carries the mode, so the number in the box is never
                  // ambiguous. Without it an owner editing "$25" cannot tell
                  // whether they are looking at a head rate or a room rate.
                  label={
                    o.pricingMode === "per_person"
                      ? "Price per person (dollars)"
                      : "Price for the whole group (dollars)"
                  }
                  type="number"
                  min={0}
                  inputMode="numeric"
                  value={String(o.priceCents / 100)}
                  onChange={(e) =>
                    patch(o.id, {
                      priceCents: Math.round((parseFloat(e.target.value) || 0) * 100),
                    })
                  }
                />
                <Field
                  label="Capacity"
                  type="number"
                  min={1}
                  inputMode="numeric"
                  value={String(o.capacity)}
                  onChange={(e) =>
                    patch(o.id, { capacity: Math.max(1, parseInt(e.target.value, 10) || 1) })
                  }
                />
              </div>
              <p className="text-xs text-muted-dark">
                {formatOfferingPrice(o.priceCents, o.pricingMode, o.capacity)}
                {o.pricingMode === "per_person"
                  ? `, so ${formatMoney(groupTotalCents(o.priceCents, o.pricingMode, o.capacity))} for a full group.`
                  : "."}
              </p>
            </div>
          ))}
          <div className="pt-4">
            <Link
              to="/settings"
              className="text-sm font-semibold text-secondary hover:underline"
            >
              Add or remove an offering
            </Link>
          </div>
        </div>
      ) : (
        <p className="text-muted-dark">Loading…</p>
      )}
    </SectionCard>
  );
}

// ---- Availability and hours -------------------------------------------------
interface DayDraft {
  dayOfWeek: number;
  open: boolean;
  opensAt: string;
  closesAt: string;
}

function AvailabilitySection({
  availability,
}: {
  availability: { dayOfWeek: number; opensAt: string; closesAt: string }[] | null;
}) {
  const loaded: DayDraft[] | null = availability
    ? DAY_NAMES.map((_, d) => {
        const range = availability.find((r) => r.dayOfWeek === d);
        return {
          dayOfWeek: d,
          open: Boolean(range),
          opensAt: range?.opensAt ?? "11:00",
          closesAt: range?.closesAt ?? "23:00",
        };
      })
    : null;
  const { draft, dirty, justSaved, update, save } = useEditable(loaded);

  return (
    <SectionCard
      title="Availability and hours"
      description="Your standard week. For date overrides and the full grid, open the calendar."
      dirty={dirty}
      justSaved={justSaved}
      onSave={save}
    >
      {draft ? (
        <div className="flex flex-col divide-y divide-divider">
          {draft.map((day, i) => (
            <div
              key={day.dayOfWeek}
              className={cn("flex items-center gap-3", i === 0 ? "pb-3" : "py-3")}
            >
              <Toggle
                on={day.open}
                label={`${DAY_NAMES[day.dayOfWeek]} open`}
                onChange={() =>
                  update(
                    draft.map((d) =>
                      d.dayOfWeek === day.dayOfWeek ? { ...d, open: !d.open } : d,
                    ),
                  )
                }
              />
              <span
                className={cn(
                  "w-24 text-sm font-medium",
                  day.open ? "text-ink" : "text-muted",
                )}
              >
                {DAY_NAMES[day.dayOfWeek]}
              </span>
              <span
                className={cn(
                  "ml-auto text-sm tabular-nums",
                  day.open ? "text-ink" : "text-muted",
                )}
              >
                {day.open
                  ? `${to12h(day.opensAt)} to ${to12h(day.closesAt)}`
                  : "Closed"}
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
function AccountSection() {
  // No email on the venue record yet, so seed a sensible existing value to edit.
  const { draft, dirty, justSaved, update, save } = useEditable<{ email: string }>({
    email: "hello@thevault.co",
  });
  const [changingPw, setChangingPw] = useState(false);

  return (
    <SectionCard
      title="Account"
      description="How you sign in."
      dirty={dirty}
      justSaved={justSaved}
      onSave={save}
    >
      {draft ? (
        <Field
          label="Email"
          type="email"
          value={draft.email}
          onChange={(e) => update({ email: e.target.value })}
        />
      ) : null}

      <div className="flex items-center justify-between gap-4 border-t border-divider pt-4">
        <div>
          <p className="font-medium text-ink">Password</p>
          <p className="text-sm text-muted-dark">Last changed 3 months ago.</p>
        </div>
        <Button
          variant="secondary"
          size="md"
          onClick={() => setChangingPw((v) => !v)}
        >
          {changingPw ? "Cancel" : "Change password"}
        </Button>
      </div>

      {changingPw ? (
        <div className="grid gap-4 sm:grid-cols-2">
          <Field label="New password" type="password" placeholder="At least 8 characters" />
          <Field label="Confirm new password" type="password" />
        </div>
      ) : null}
    </SectionCard>
  );
}

// ---- Bookings (pause) -------------------------------------------------------
function BookingsSection({ accepting }: { accepting: boolean | null }) {
  const [paused, setPaused] = useState(false);

  // Mirror the loaded state once it arrives (accepting === false means paused).
  useEffect(() => {
    if (accepting !== null) setPaused(!accepting);
  }, [accepting]);

  return (
    <SectionCard
      title="Bookings"
      description="Stop new requests when you are slammed."
    >
      <div className="flex items-center justify-between gap-4">
        <div>
          <p className="font-medium text-ink">
            {paused ? "Bookings paused" : "Pause new bookings"}
          </p>
          <p className="mt-0.5 max-w-md text-sm text-muted-dark">
            Crews cannot book you while paused. Existing bookings are unaffected,
            anything already confirmed stays on your calendar.
          </p>
        </div>
        <Toggle
          on={paused}
          label="Pause new bookings"
          onChange={() => setPaused((v) => !v)}
        />
      </div>
    </SectionCard>
  );
}
