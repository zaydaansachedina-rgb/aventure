import fs from "fs";
import path from "path";
import YAML from "yaml";
import { doneIds } from "./state.ts";

// Resolve alongside this script, not against the CWD, the same way run.ts does.
const here = import.meta.dirname;
const plan = YAML.parse(fs.readFileSync(path.join(here, "plan.yaml"), "utf8"));
const git = doneIds(path.resolve(here, ".."));
const overrides = Object.keys(plan).filter((k) => k !== "gates" && plan[k]?.done === true);

console.log("from git (" + git.length + "): " + JSON.stringify(git));
console.log("done: true overrides (" + overrides.length + "): " + JSON.stringify(overrides));
