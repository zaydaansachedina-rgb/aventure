import { Button } from "@aventure/shared/design";
import type { CrewSkill } from "@aventure/shared";

const skills: CrewSkill[] = ["audio", "lighting", "stage", "security"];

export function App() {
  return (
    <main className="min-h-screen bg-cream font-sans text-ink">
      <div className="mx-auto max-w-2xl px-6 py-16">
        <p className="text-sm font-semibold uppercase tracking-wide text-secondary">
          Aventure
        </p>
        <h1 className="mt-2 font-display text-4xl font-semibold">Crew</h1>
        <p className="mt-3 text-muted-dark">Find gigs and manage your bookings.</p>

        <div className="mt-8 flex flex-wrap gap-2">
          {skills.map((skill) => (
            <span
              key={skill}
              className="rounded-full border border-divider bg-card px-3 py-1 text-sm text-ink"
            >
              {skill}
            </span>
          ))}
        </div>

        <div className="mt-8">
          <Button size="lg">Browse open shifts</Button>
        </div>
      </div>
    </main>
  );
}
