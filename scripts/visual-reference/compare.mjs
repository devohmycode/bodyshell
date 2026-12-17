import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { join, resolve } from "node:path";

const [, , baseline, candidate] = process.argv;
assert(baseline && candidate && resolve(baseline) !== resolve(candidate), "Pass two different capture directories");
const inputs = JSON.parse(await readFile(new URL("cases.json", import.meta.url), "utf8"));
const changed = [];
let count = 0;
for (const target of ["react", "vue", "electron", "tauri", "standalone-react", "standalone-vue"]) {
  const light = new Map();
  for (const theme of ["light", "dark"]) {
    const dir = join(target, theme);
    const load = async root => JSON.parse(await readFile(join(root, dir, "state.json"), "utf8"));
    const state = await load(candidate);
    assert.deepEqual(state, await load(baseline), dir + ": environment, scenario or outcome changed");
    assert.equal(state.target, target);
    assert.equal(state.theme, theme);
    assert.deepEqual(state.inputs, inputs);
    assert.equal(state.filter, inputs.final.filter);
    assert.equal(state.pressed, String(inputs.final.pressed));
    assert.equal(state.focusRestored, true);
    const key = target.startsWith("standalone") ? "standalone" : ["react", "electron"].includes(target) ? "react" : "vue";
    assert.equal(state.message, inputs.final.messages[key]);
    assert.deepEqual(state.shots, ["control.png", "surface.png", "command.png", "result.png"]);
    for (const name of state.shots) {
      const file = join(dir, name);
      const data = await readFile(join(candidate, file));
      assert.equal(data.subarray(0, 8).toString("hex"), "89504e470d0a1a0a", file);
      if (!data.equals(await readFile(join(baseline, file)))) changed.push(file);
      if (theme === "light") light.set(name, data);
      else if (name !== "result.png") assert(!data.equals(light.get(name)), file + ": theme has no effect");
      count++;
    }
  }
}
if (changed.length) {
  console.error("Changed captures:", ...changed);
  process.exitCode = 1;
} else {
  console.log(count, "identical PNGs across two complete runs");
}
