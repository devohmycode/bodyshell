import "/src/index.css";
import { createElement as h, useReducer, useState } from "react";
import { createRoot } from "react-dom/client";
import { Button } from "/src/components/ui/button.tsx";
import { Card } from "/src/components/ui/card.tsx";
import { CommandPalette } from "/src/components/ui/command-palette.tsx";
import { example, groups, labels } from "./example.js";

function Document() {
  const [{ state, toggle, select }] = useState(example);
  const [, refresh] = useReducer(value => value + 1, 0);
  const open = value => { state.open = value; refresh(); };
  return h(Card, { "data-reference": "surface" },
    h("article", null,
      h("small", null, "Notebook  /  04"),
      h("h1", null, state.name),
      h("p", null, "Low tide uncovered a line of dark stones along the shore."),
      h("footer", null,
        h(Button, { "data-reference": "toggle", "aria-pressed": state.preview, variant: "outline",
          onClick: () => { toggle(); refresh(); } }, "Toggle preview"),
        h(Button, { "data-reference": "open", onClick: () => open(true) }, "Open palette"),
      ),
      h("output", { "data-reference": "result" }, state.result),
    ),
    h(CommandPalette, { labels, groups, open: state.open, onOpenChange: open,
      onSelect: id => { select(id); refresh(); } }),
  );
}

createRoot(document.querySelector("#example")).render(h(Document));
