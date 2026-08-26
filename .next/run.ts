import fs from "fs";
import path from "path";
import YAML from "yaml";
import { pick } from "./picker.ts";
import { doneIds } from "./state.ts";
import { commandsFor } from "./match.ts";

// Resolve alongside this script, not against the CWD: the /next skill runs
// `npx tsx .next/run.ts` from the repo root.
const here = import.meta.dirname;
const plan = YAML.parse(fs.readFileSync(path.join(here, "plan.yaml"), "utf8"));
const commands = YAML.parse(fs.readFileSync(path.join(here, "commands.yaml"), "utf8"));
const done = doneIds("C:\\Users\\rizsa\\aventure");

const out = pick(plan, done);
const ready = out.ready.map((r) => ({ ...r, ...commandsFor(plan[r.id], commands) }));

console.log(JSON.stringify({ ready, blocked: out.blocked }, null, 2));
