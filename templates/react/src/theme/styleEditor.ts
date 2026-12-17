import {
  components,
  properties,
  readStylePreferences,
  supportsProperty,
  type ComponentStyle,
  type StylePreferences,
} from "./componentStyles.ts";

export const targets = ["global", ...components] as const;
export const states = ["normal", "hover", "focused", "disabled", "error"] as const;
export type Target = (typeof targets)[number];
export type Property = keyof ComponentStyle;

export function keysFor(target: Target) {
  return (Object.keys(properties) as Property[]).filter((key) =>
    supportsProperty(target === "global" ? undefined : target, key),
  );
}

export function optionsFor(property: Property) {
  const choices = properties[property];
  const [start, end] = choices;
  if (typeof start === "number" && typeof end === "number")
    return Array.from({ length: end - start + 1 }, (_, index) => index + start);
  return [...choices];
}

export function layer(draft: StylePreferences, target: Target) {
  return target === "global" ? draft.global : draft.components?.[target];
}

// Editing any layer keeps its siblings, including zeros. An omitted property
// resets the whole layer. The same reader validates saved data and drafts.
export function edited(draft: StylePreferences, target: Target, property?: Property, value?: string) {
  const updated = property
    ? {
        ...layer(draft, target),
        [property]: value ? (typeof properties[property][0] === "number" ? Number(value) : value) : undefined,
      }
    : {};
  return readStylePreferences(
    target === "global"
      ? { ...draft, global: updated }
      : { ...draft, components: { ...draft.components, [target]: updated } },
  );
}

export function observeAppearance(refresh: () => void) {
  const observer = new MutationObserver(refresh);
  observer.observe(document.documentElement, { attributes: true, attributeFilter: ["class", "style"] });
  const contrast = matchMedia("(forced-colors: active), (prefers-contrast: more)");
  contrast.addEventListener("change", refresh);
  return () => {
    observer.disconnect();
    contrast.removeEventListener("change", refresh);
  };
}
