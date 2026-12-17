// The page's wash, over the page and out of the way: it takes no pointer
// event, and it is not drawn while the preference is off (visualEffects.ts).
import { useSyncExternalStore } from "react";

import { preferences } from "./preferences.ts";
import { followSurfaceLimit, surfaceLimit } from "./surfaceLimit.ts";
import { visualEffectVars } from "./visualEffects.ts";

export function VisualEffects() {
  const { effectsEnabled, visualEffects: effects } = useSyncExternalStore(preferences.subscribe, preferences.get);
  const limit = useSyncExternalStore(followSurfaceLimit, surfaceLimit);
  if (!effectsEnabled || limit || !effects.enabled) return null;
  return <div data-visual-wash aria-hidden="true" style={visualEffectVars(effects)} />;
}
