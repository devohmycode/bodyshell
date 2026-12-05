// The page's wash, over the page and out of the way: it takes no pointer
// event, and it is not drawn while the preference is off (visualEffects.ts).
import { Show } from "solid-js";

import { preferences } from "./preferences.ts";
import { visualEffectVars } from "./visualEffects.ts";

export function VisualEffects() {
  const effects = () => preferences().visualEffects;
  return (
    <Show when={effects().enabled}>
      <div data-visual-wash aria-hidden="true" style={visualEffectVars(effects())} />
    </Show>
  );
}
