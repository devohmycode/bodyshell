import { readFile, writeFile } from "node:fs/promises";
import { calibrate, compare } from "./budgets.mjs";

const read = async (path) => JSON.parse(await readFile(path, "utf8"));
const args = process.argv.slice(2);
const creating = args[0] === "--calibrate";
if (creating) args.shift();
if (args.length !== 3) {
  throw new Error(
    "Usage: node scripts/bench-interactions/compare.mjs [--calibrate] <budget.json> <metrics.json> <profiles.json>",
  );
}
const [file, timings, inventory] = args;
const source = await read(timings);
const metrics = source.measurements ?? source;
const profiles = await read(inventory);
if (creating) {
  const budget = calibrate(metrics, profiles);
  await writeFile(file, JSON.stringify(budget, null, 2) + "\n", { flag: "wx" });
  console.log("Created", file);
} else {
  const baseline = await read(file);
  const result = compare(baseline.budget ?? baseline, metrics, profiles);
  for (const message of result.activity) console.log("IDLE", message);
  for (const message of result.failures) console.error("FAIL", message);
  console.log(result.failures.length, "budget violation(s)");
  if (result.failures.length) process.exitCode = 1;
}
