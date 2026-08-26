import { execSync } from "child_process";

// A commit only counts as completing an id if its subject leads with a
// completion verb. "docs: file M91" files a TODO, it does not close one.
const VERB = /^(feat|fix|refactor|perf|chore)(\(.+\))?: /;

// ...and if the id is not preceded by a filing/recording word in the subject.
// Word-anchored so "profile" does not read as "file".
const FILING = /\b(file|record|audit)\w*/i;

export function doneIds(repoRoot: string): string[] {
  const git = (args: string) =>
    execSync(`git log --oneline ${args}`, { cwd: repoRoot }).toString();

  // Refresh the remote refs, but do not require them: offline, or behind an
  // auth prompt, the already-local refs are still worth reading.
  try {
    execSync("git fetch", { cwd: repoRoot });
  } catch {
    // keep going with whatever refs are on disk
  }

  // --all covers every ref including remote-tracking, so origin/main is in here.
  const log = git("--all");

  const ids = new Set<string>();
  for (const line of log.split("\n")) {
    const subject = line.replace(/^[0-9a-f]{7,40}\s+/, "").trim();
    if (!subject || !VERB.test(subject)) continue;
    for (const m of subject.matchAll(/\bM(\d+)\b/g)) {
      if (FILING.test(subject.slice(0, m.index))) continue;
      ids.add("M" + m[1]);
    }
  }
  return [...ids];
}
