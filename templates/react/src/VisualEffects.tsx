// The page's wash, over the page and out of the way: it takes no pointer
// event, and it is not drawn while the preference is off (visualEffects.ts).
import { useSyncExternalStore } from "react";

import { preferences } from "./preferences.ts";
import { visualEffectVars } from "./visualEffects.ts";

export function VisualEffects() {
  const effects = useSyncExternalStore(
    preferences.subscribe,
    () => preferences.get().visualEffects,
  );
  if (!effects.enabled) return null;
  return <div data-visual-wash aria-hidden="true" style={visualEffectVars(effects)} />;
}
