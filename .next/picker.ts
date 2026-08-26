export function pick(plan: any, done: string[]) {
  const out: { ready: any[]; blocked: any[] } = { ready: [], blocked: [] };
  const gates = plan.gates ?? {};
  for (const [id, t] of Object.entries<any>(plan)) {
    if (id === "gates") continue;
    if (done.includes(id) || t.done === true) continue;
    const unmet = (t.needs ?? []).filter((d: string) => !done.includes(d));
    if (unmet.length) {
      out.blocked.push({ id, desc: t.desc, why: `needs ${unmet.join(", ")}` });
    } else if (t.gate && t.gate !== "code") {
      const g = gates[t.gate];
      if (!g) {
        out.blocked.push({ id, desc: t.desc, why: `unknown gate: ${t.gate}` });
      } else if (g.done < g.needed) {
        out.blocked.push({ id, desc: t.desc, why: `human gate: ${g.desc} (${g.done}/${g.needed})` });
      } else {
        out.ready.push({ id, desc: t.desc });
      }
    } else {
      out.ready.push({ id, desc: t.desc });
    }
  }
  const P: Record<string, number> = { P0: 0, P1: 1 };
  const E: Record<string, number> = { S: 0, M: 1, L: 2 };
  out.ready.sort((a, b) => {
    const ta = plan[a.id];
    const tb = plan[b.id];
    return (
      (P[ta.priority] ?? 99) - (P[tb.priority] ?? 99) ||
      (E[ta.effort] ?? 99) - (E[tb.effort] ?? 99)
    );
  });
  return out;
}
