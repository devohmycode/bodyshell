import "/src/styles/theme.css";
import { createApp, h, shallowRef, triggerRef } from "vue";
import { i18n } from "/src/i18n";
import Button from "/src/components/ui/AppButton.vue";
import Card from "/src/components/ui/AppCard.vue";
import CommandPalette from "/src/components/ui/CommandPalette.vue";
import { example, groups, labels } from "./example.js";

const { state, toggle, select } = example();
const view = shallowRef(state);
const refresh = () => triggerRef(view);
const open = value => { state.open = value; refresh(); };
i18n.global.locale.value = "en";
createApp({
  render: () => h(Card, { "data-reference": "surface" }, () => [
    h("article", null, [
      h("small", "Notebook  /  04"),
      h("h1", view.value.name),
      h("p", "Low tide uncovered a line of dark stones along the shore."),
      h("footer", [
        h(Button, { "data-reference": "toggle", "aria-pressed": state.preview,
          onClick: () => { toggle(); refresh(); } }, () => "Toggle preview"),
        h(Button, { "data-reference": "open", variant: "primary",
          onClick: () => open(true) }, () => "Open palette"),
      ]),
      h("output", { "data-reference": "result" }, state.result),
    ]),
    h(CommandPalette, { title: labels.title, placeholder: labels.placeholder, emptyText: labels.empty,
      groups, open: state.open, "onUpdate:open": open, onSelect: id => { select(id); refresh(); } }),
  ]),
}).use(i18n).mount("#example");
