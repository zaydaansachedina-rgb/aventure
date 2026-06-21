import { Button } from "@aventure/shared/design";
import type { Venue } from "@aventure/shared";

const sampleVenue: Pick<Venue, "name" | "city" | "capacity"> = {
  name: "The Warehouse",
  city: "Brooklyn",
  capacity: 800,
};

export function App() {
  return (
    <main className="min-h-screen bg-surface-muted font-sans text-text-primary">
      <div className="mx-auto max-w-2xl px-6 py-16">
        <p className="text-sm font-medium uppercase tracking-wide text-brand-600">
          Aventure
        </p>
        <h1 className="mt-2 text-3xl font-bold">Venue</h1>
        <p className="mt-3 text-text-secondary">
          Post events and book the crew you need.
        </p>

        <div className="mt-8 rounded-lg bg-surface-base p-5 shadow-sm">
          <h2 className="text-lg font-semibold">{sampleVenue.name}</h2>
          <p className="text-sm text-text-secondary">
            {sampleVenue.city} · capacity {sampleVenue.capacity}
          </p>
        </div>

        <div className="mt-8">
          <Button>Post an event</Button>
        </div>
      </div>
    </main>
  );
}
