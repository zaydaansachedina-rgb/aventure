import { useEffect, useRef, useState } from "react";
import { useNavigate } from "react-router-dom";
import { useSession } from "../../lib/session";
import { useAsync } from "../../lib/useAsync";
import { getAvailability, listOfferings, type OfferingRow } from "../../data/queries";
import { supabase } from "../../lib/supabase";
import "./settings.css";

// V10 — Settings. Real venue basics, offerings, availability, and account, all
// read from Supabase and saved back per section. Pause + logout are real.
type Section = "basics" | "offerings" | "availability" | "account";
const DAY_NAMES = ["Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday", "Sunday"];

function fmtClock(t: string) {
  const [h, m] = t.split(":").map(Number) as [number, number];
  const ap = h >= 12 ? "PM" : "AM";
  const h12 = h % 12 || 12;
  return `${h12}:${String(m).padStart(2, "0")} ${ap}`;
}

export function SettingsScreen() {
  const navigate = useNavigate();
  const { venue, session, signOut } = useSession();
  const av = useAsync(() => (venue ? getAvailability(venue.id) : Promise.resolve({ hours: [], overrides: [] })), [venue?.id]);
  const off = useAsync(() => (venue ? listOfferings(venue.id) : Promise.resolve([] as OfferingRow[])), [venue?.id]);

  // Editable local copies, seeded from the venue/session once loaded.
  const [name, setName] = useState("");
  const [address, setAddress] = useState("");
  const [contact, setContact] = useState("");
  const [phone, setPhone] = useState("");
  const [offerings, setOfferings] = useState<OfferingRow[]>([]);
  const [openDays, setOpenDays] = useState<boolean[]>(Array(7).fill(false));
  const [paused, setPaused] = useState(false);
  const [pwOpen, setPwOpen] = useState(false);
  const [pwNew, setPwNew] = useState("");

  const [dirty, setDirty] = useState<Record<Section, boolean>>({ basics: false, offerings: false, availability: false, account: false });
  const [saved, setSaved] = useState<Record<Section, boolean>>({ basics: false, offerings: false, availability: false, account: false });
  const timers = useRef<Record<string, number | undefined>>({});

  useEffect(() => {
    if (!venue) return;
    setName(venue.name);
    setAddress(venue.addressRaw ?? venue.addressLine1 ?? "");
    setContact(venue.contactName);
    setPhone(venue.doorbellPhone);
    setPaused(!venue.acceptingBookings);
  }, [venue?.id]);
  useEffect(() => { if (off.data) setOfferings(off.data); }, [off.data]);
  useEffect(() => {
    if (!av.data) return;
    const days = Array(7).fill(false);
    for (const h of av.data.hours) days[h.day_of_week] = true;
    setOpenDays(days);
  }, [av.data]);

  const hoursLabel = av.data?.hours[0] ? `${fmtClock(av.data.hours[0].opens_at)} to ${fmtClock(av.data.hours[0].closes_at)}` : "11:00 AM to 11:00 PM";
  const stdRange = av.data?.hours[0] ? { opens: av.data.hours[0].opens_at, closes: av.data.hours[0].closes_at } : { opens: "11:00", closes: "23:00" };

  const markDirty = (s: Section) => { setDirty((d) => ({ ...d, [s]: true })); setSaved((v) => ({ ...v, [s]: false })); };
  function flashSaved(s: Section) {
    setDirty((d) => ({ ...d, [s]: false }));
    setSaved((v) => ({ ...v, [s]: true }));
    window.clearTimeout(timers.current[s]);
    timers.current[s] = window.setTimeout(() => setSaved((v) => ({ ...v, [s]: false })), 2200);
  }

  async function saveBasics() {
    if (!venue) return;
    const { error } = await supabase.from("venues").update({ name, address_raw: address, contact_name: contact, doorbell_phone: phone }).eq("id", venue.id);
    if (error) return alert(error.message);
    flashSaved("basics");
  }
  async function saveOfferings() {
    await Promise.all(offerings.map((o) => supabase.from("offerings").update({ group_price_cents: o.group_price_cents, capacity: o.capacity }).eq("id", o.id)));
    flashSaved("offerings");
  }
  async function saveAvailability() {
    if (!venue) return;
    await supabase.from("availability_hours").delete().eq("venue_id", venue.id);
    const rows = openDays.map((open, dow) => open ? { venue_id: venue.id, day_of_week: dow, opens_at: stdRange.opens, closes_at: stdRange.closes } : null).filter(Boolean);
    if (rows.length) await supabase.from("availability_hours").insert(rows as object[]);
    flashSaved("availability");
  }
  async function saveAccount() {
    if (pwNew) {
      const { error } = await supabase.auth.updateUser({ password: pwNew });
      if (error) return alert(error.message);
      setPwNew(""); setPwOpen(false);
    }
    flashSaved("account");
  }
  async function onLogout() {
    await signOut();
    navigate("/login");
  }

  if (!venue || av.loading || off.loading) return <div className="scr-settings"><div className="wrap"><p style={{ color: "var(--muted)" }}>Loading settings…</p></div></div>;

  const noteCls = (s: Section) => `saved-note${saved[s] ? " show" : ""}`;

  return (
    <div className="scr-settings">
      <div className="wrap">
        <header className="topbar">
          <h1 className="greet">Settings</h1>
          <div className="sub">Edit anything you set up during onboarding. Changes save per section.</div>
        </header>

        {/* Venue basics */}
        <section className="card">
          <div className="card-head"><h2>Venue basics</h2><div className="cd">What crews and our booking engine see.</div></div>
          <div className="card-body">
            <div className="fld"><label htmlFor="vname">Venue name</label><input id="vname" type="text" value={name} onChange={(e) => { setName(e.target.value); markDirty("basics"); }} /></div>
            <div className="fld"><label htmlFor="vaddr">Address</label><input id="vaddr" type="text" value={address} onChange={(e) => { setAddress(e.target.value); markDirty("basics"); }} /></div>
            <div className="two">
              <div className="fld"><label htmlFor="vcontact">Contact name</label><input id="vcontact" type="text" value={contact} onChange={(e) => { setContact(e.target.value); markDirty("basics"); }} /></div>
              <div className="fld"><label htmlFor="vsms">SMS number for bookings</label><input id="vsms" type="tel" value={phone} onChange={(e) => { setPhone(e.target.value); markDirty("basics"); }} /><span className="help">Where we text you when a crew wants to book.</span></div>
            </div>
          </div>
          <div className="save-row">
            <span className={noteCls("basics")}><svg viewBox="0 0 24 24" fill="none" stroke="currentColor"><path d="M5 12l4 4 10-10" /></svg>Saved</span>
            <button className="btn-save" disabled={!dirty.basics} onClick={saveBasics}>Save changes</button>
          </div>
        </section>

        {/* Offerings */}
        <section className="card">
          <div className="card-head"><h2>Offerings and prices</h2><div className="cd">The experiences you run, what a group pays, and how many fit.</div></div>
          <div className="card-body">
            {offerings.map((o, i) => (
              <div className="offer" key={o.id}>
                <div className="oname">{o.name}</div>
                <div className="ofields">
                  <div className="ofield"><span className="mini">Group price</span><div className="money"><span className="affix">$</span>
                    <input type="number" value={Math.round(o.group_price_cents / 100)} min="0"
                      onChange={(e) => { const v = [...offerings]; v[i] = { ...o, group_price_cents: Number(e.target.value) * 100 }; setOfferings(v); markDirty("offerings"); }} /></div></div>
                  <div className="ofield"><span className="mini">Capacity</span>
                    <input type="number" value={o.capacity} min="1"
                      onChange={(e) => { const v = [...offerings]; v[i] = { ...o, capacity: Number(e.target.value) }; setOfferings(v); markDirty("offerings"); }} /></div>
                </div>
              </div>
            ))}
          </div>
          <div className="save-row">
            <span className={noteCls("offerings")}><svg viewBox="0 0 24 24" fill="none" stroke="currentColor"><path d="M5 12l4 4 10-10" /></svg>Saved</span>
            <button className="btn-save" disabled={!dirty.offerings} onClick={saveOfferings}>Save changes</button>
          </div>
        </section>

        {/* Availability */}
        <section className="card">
          <div className="card-head"><h2>Availability and hours</h2><div className="cd">Standard week. For date overrides and the full grid, open the calendar.</div></div>
          <div className="card-body">
            {DAY_NAMES.map((dn, i) => (
              <div className={`day${openDays[i] ? "" : " off"}`} key={dn}>
                <label className="toggle">
                  <input type="checkbox" checked={openDays[i]} aria-label={`${dn} open`} onChange={(e) => { const v = [...openDays]; v[i] = e.target.checked; setOpenDays(v); markDirty("availability"); }} />
                  <span className="track" /><span className="knob" />
                </label>
                <span className="dn">{dn}</span>
                <span className="dh">{openDays[i] ? hoursLabel : "Closed"}</span>
              </div>
            ))}
          </div>
          <div className="save-row">
            <span className={noteCls("availability")}><svg viewBox="0 0 24 24" fill="none" stroke="currentColor"><path d="M5 12l4 4 10-10" /></svg>Saved</span>
            <button className="btn-save" disabled={!dirty.availability} onClick={saveAvailability}>Save changes</button>
          </div>
        </section>

        {/* Account */}
        <section className="card">
          <div className="card-head"><h2>Account</h2><div className="cd">How you sign in.</div></div>
          <div className="card-body">
            <div className="fld"><label htmlFor="email">Email</label><input id="email" type="email" value={session?.user.email ?? ""} readOnly /></div>
            <div className="row-between acct-pw">
              <div><div className="rt">Password</div><div className="rs">Set a new password below.</div></div>
              <button className="ghost" type="button" onClick={() => setPwOpen((o) => !o)}>{pwOpen ? "Cancel" : "Change password"}</button>
            </div>
            <div className={`pw-extra${pwOpen ? " show" : ""}`}>
              <div className="two">
                <div className="fld" style={{ marginBottom: 0 }}><label htmlFor="pw-new">New password</label>
                  <input id="pw-new" type="password" placeholder="At least 8 characters" value={pwNew} onChange={(e) => { setPwNew(e.target.value); markDirty("account"); }} /></div>
                <div className="fld" style={{ marginBottom: 0 }}><label htmlFor="pw-confirm">Confirm new password</label>
                  <input id="pw-confirm" type="password" /></div>
              </div>
            </div>
          </div>
          <div className="save-row">
            <span className={noteCls("account")}><svg viewBox="0 0 24 24" fill="none" stroke="currentColor"><path d="M5 12l4 4 10-10" /></svg>Saved</span>
            <button className="btn-save" disabled={!dirty.account} onClick={saveAccount}>Save changes</button>
          </div>
        </section>

        {/* Bookings (pause) */}
        <section className="card">
          <div className="card-head"><h2>Bookings</h2><div className="cd">Stop new requests when you are slammed.</div></div>
          <div className="card-body" style={{ paddingBottom: 18 }}>
            <div className="row-between">
              <div><div className="rt">{paused ? "Bookings paused" : "Pause new bookings"}</div><div className="rs">Crews can't book you while paused. Bookings already confirmed stay on your calendar.</div></div>
              <label className="toggle">
                <input type="checkbox" aria-label="Pause new bookings" checked={paused}
                  onChange={async (e) => { setPaused(e.target.checked); await supabase.from("venues").update({ accepting_bookings: !e.target.checked }).eq("id", venue.id); }} />
                <span className="track" /><span className="knob" />
              </label>
            </div>
          </div>
        </section>

        <div className="logout-row"><button className="logout" style={{ background: "none", border: "none", cursor: "pointer", padding: 0, fontFamily: "inherit" }} onClick={onLogout}>Log out</button></div>
      </div>
    </div>
  );
}
