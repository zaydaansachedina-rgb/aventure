const contains = (hay: string, needles: string[]) =>
  needles.some((n) => hay.toLowerCase().includes(String(n).toLowerCase()));

export type Match = { commands: string[]; stop_after: string | null };

export function commandsFor(item: any, commands: any): Match {
  const out: string[] = [];
  let stopAfter: string | null = null;
  const files: string[] = item?.files ?? [];
  const constraints: string[] = [].concat(item?.constraints ?? []);

  for (const [name, rule] of Object.entries<any>(commands.predictable ?? {})) {
    let hit = false;
    if (rule.when_gate?.includes(item?.gate)) hit = true;
    if (rule.when_effort?.includes(item?.effort)) hit = true;
    if (rule.when_desc_contains && contains(item?.desc ?? "", rule.when_desc_contains)) hit = true;
    if (rule.when_note_contains && contains(item?.note ?? "", rule.when_note_contains)) hit = true;
    if (rule.when_files && files.some((f) => rule.when_files.some((p: string) => f.includes(p)))) hit = true;
    if (rule.when_constraint_contains && contains(constraints.join(" "), rule.when_constraint_contains)) hit = true;
    if (!hit) continue;

    // The list is never truncated. The first matched checkpoint becomes the
    // point the human reviews after.
    out.push("/" + name);
    if (rule.checkpoint === true && stopAfter === null) stopAfter = "/" + name;
  }
  return { commands: out, stop_after: stopAfter };
}
