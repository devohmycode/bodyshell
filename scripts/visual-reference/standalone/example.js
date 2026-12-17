import { surfacePainter } from "/src/surfaceEffects.ts";
import inputs from "./cases.json";
import "/src/surfaceEffects.css";
import "./example.css";

const theme = new URLSearchParams(location.search).get("theme") === "dark" ? "dark" : "light";
document.documentElement.classList.toggle("dark", theme === "dark");
const paint = surfacePainter(document.documentElement);

export const groups = [{ label: "Document", items: [
  { id: "rename", label: "Rename" },
  { id: "pin", label: "Pin" },
  { id: "archive", label: "Archive" },
] }];
export const labels = { title: "Command palette", placeholder: "Find a command", empty: "No matches" };

export function example() {
  const state = { preview: false, open: false, name: "Field notes", result: "" };
  function material() {
    paint(state.preview ? inputs.surface : { ...inputs.surface, material: "opaque" }, true, theme);
  }
  material();
  return {
    state,
    toggle() {
      state.preview = !state.preview;
      material();
    },
    select(id) {
      if (id === "rename") state.name = "Coastal survey";
      state.result = { rename: "Renamed", pin: "Pinned", archive: "Archived" }[id];
    },
  };
}
