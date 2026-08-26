import fs from "fs";
import YAML from "yaml";
import { doneIds } from "./state.ts";

const plan = YAML.parse(fs.readFileSync("plan.yaml", "utf8"));
const git = doneIds("C:\\Users\\rizsa\\aventure");
const overrides = Object.keys(plan).filter((k) => k !== "gates" && plan[k]?.done === true);

console.log("from git (" + git.length + "): " + JSON.stringify(git));
console.log("done: true overrides (" + overrides.length + "): " + JSON.stringify(overrides));
