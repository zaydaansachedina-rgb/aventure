import { Button } from "@aventure/shared/design";
import type { CrewSkill } from "@aventure/shared";

const skills: CrewSkill[] = ["audio", "lighting", "stage", "security"];

export function App() {
  return (
    <main className="min-h-screen bg-surface-muted font-sans text-text-primary">
      <div className="mx-auto max-w-2xl px-6 py-16">
        <p className="text-sm font-medium uppercase tracking-wide text-brand-600">
          Aventure
        </p>
        <h1 className="mt-2 text-3xl font-bold">Crew</h1>
        <p className="mt-3 text-text-secondary">
          Find gigs and manage your bookings.
        </p>

        <div className="mt-8 flex flex-wrap gap-2">
          {skills.map((skill) => (
            <span
              key={skill}
              className="rounded-full bg-brand-50 px-3 py-1 text-sm text-brand-700"
            >
              {skill}
            </span>
          ))}
        </div>

        <div className="mt-8">
          <Button>Browse open shifts</Button>
        </div>
      </div>
    </main>
  );
}
