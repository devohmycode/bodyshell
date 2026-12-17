// Run against generated projects so module filtering is exercised as well as Rust.
import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { existsSync, readFileSync, readdirSync } from "node:fs";
import { join } from "node:path";
import { applyEvent } from "./replay.mjs";

const [minimal, ...projects] = process.argv.slice(2);
assert.ok(minimal && projects.length, "Pass a minimal project followed by an agent or full project");
const read = (root, file) => readFileSync(join(root, file), "utf8");
const fixture = JSON.parse(readFileSync(new URL("./demo.json", import.meta.url), "utf8"));
let history = [];
const snapshots = fixture.map(event => (history = applyEvent(history, event)));

for (const file of ["src/replay.rs", "src/recording.json", "src/pages/chat.rs",
  "src/pages/orchestration.rs", "src/pages/compare.rs"]) {
  assert.ok(!existsSync(join(minimal, file)), file);
}
for (const file of ["src/app.rs", "src/main.rs", "locales/fr.toml"]) {
  assert.doesNotMatch(read(minimal, file), /Page::(?:Chat|Compare|Orchestration)\b|\breplay\b|Replay offline session/i);
}
for (const file of readdirSync(join(minimal, "src"), { recursive: true })) {
  if (file.endsWith(".rs")) {
    assert.doesNotMatch(read(minimal, join("src", file)), /open-recording|allow-edit|next-recording|restart-recording/);
  }
}
for (const cwd of projects) {
  assert.deepEqual(JSON.parse(read(cwd, "src/recording.json")), fixture, "Recording drift");
  const stdout = execFileSync("cargo", ["test", "replay::tests::replay_recording", "--", "--exact", "--nocapture"],
    { cwd, encoding: "utf8", stdio: ["ignore", "pipe", "inherit"] });
  const actual = stdout.split(/\r?\n/).filter(line => line.startsWith("history="))
    .map(line => JSON.parse(line.slice("history=".length)));
  assert.equal(actual.length, snapshots.length);
  snapshots.forEach((snapshot, i) => assert.deepEqual(actual[i], snapshot, `After event ${i + 1} in ${cwd}`));
  console.log(`${cwd}: ${actual.length} matching snapshots across ${history.length} runs`);
}
