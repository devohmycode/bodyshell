// Empty layers leave every size, state and variant to the component's own stylesheet.
export const components = ["button", "text-field", "dropdown-menu", "card"] as const;
export type ComponentName = (typeof components)[number];

export const properties = {
  palette: ["background", "surface", "field", "popup", "accent"],
  radius: [0, 32],
  paddingInline: [0, 48],
  paddingBlock: [0, 48],
  gap: [0, 32],
  density: ["compact", "regular", "comfortable"],
  borderWidth: [0, 4],
  borderRole: ["border", "field-border", "accent", "text"],
  shadow: ["none", "low", "raised"],
  focusWidth: [1, 6],
  focusOffset: [0, 8],
  focusRole: ["focus", "text", "accent"],
  secondaryRole: ["text-muted", "text"],
} as const;

type Values = typeof properties;
export type ComponentStyle = {
  -readonly [K in keyof Values]?: Values[K][0] extends number ? number : Values[K][number];
};
export type ComponentStyles = Partial<Record<ComponentName, ComponentStyle>>;
export interface StylePreferences {
  global?: ComponentStyle;
  components?: ComponentStyles;
}

function record(value: unknown): Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value) ? (value as Record<string, unknown>) : {};
}

export function supportsProperty(name: ComponentName | undefined, key: string) {
  if (name === "button" && key === "secondaryRole") return false;
  return name !== "card" || !key.startsWith("focus");
}

function readStyle(value: unknown, name?: ComponentName): ComponentStyle {
  const raw = record(value);
  const style: ComponentStyle = {};
  for (const [key, choices] of Object.entries(properties)) {
    if (!Object.hasOwn(raw, key)) continue;
    if (!supportsProperty(name, key)) continue;
    const item = raw[key];
    const [min, max] = choices;
    const valid =
      typeof min === "number" && typeof max === "number"
        ? typeof item === "number" && Number.isInteger(item) && item >= min && item <= max
        : choices.some((choice) => choice === item);
    if (valid) Object.assign(style, { [key]: item });
  }
  return style;
}

export function readStylePreferences(value: unknown): StylePreferences {
  const raw = record(value);
  const overrides = record(raw["components"]);
  const result: StylePreferences = {};
  const global = readStyle(raw["global"]);
  if (Object.keys(global).length) result.global = global;
  for (const name of components) {
    const style = readStyle(overrides[name], name);
    if (Object.keys(style).length) (result.components ??= {})[name] = style;
  }
  return result;
}

export type Pair = NonNullable<ComponentStyle["palette"]>;
export interface StyleLayers {
  defaults?: ComponentStyles;
  theme?: ComponentStyles;
  preferences?: StylePreferences;
}

export interface StyleConstraints {
  highContrast?: boolean;
  readable?: (pair: Pair) => boolean;
}

/** Resolve from scratch so removal restores the next valid layer, including an explicit zero. */
export function resolveComponentStyle(
  name: ComponentName,
  layers: StyleLayers,
  constraints: StyleConstraints = {},
): ComponentStyle {
  const { defaults, theme, preferences } = layers;
  const result: ComponentStyle = {};
  for (const layer of [defaults?.[name], theme?.[name], preferences?.global, preferences?.components?.[name]]) {
    if (!layer) continue;
    const style = readStyle(layer, name);
    if (style.palette && constraints.readable?.(style.palette) === false) delete style.palette;
    Object.assign(result, style);
  }
  if (constraints.highContrast && Object.keys(result).length) {
    delete result.palette;
    delete result.secondaryRole;
    result.borderRole = "text";
    result.borderWidth = Math.max(1, result.borderWidth ?? 1);
    result.shadow = "none";
    if (name !== "card") {
      result.focusRole = "text";
      result.focusWidth = Math.max(2, result.focusWidth ?? 2);
    }
  }
  return result;
}

export function spacing(style: ComponentStyle, key: "gap" | "paddingInline" | "paddingBlock", normal: number) {
  if (style[key] !== undefined) return style[key];
  if (!style.density || style.density === "regular") return undefined;
  return Math.max(0, normal + (style.density === "compact" ? -2 : 2));
}
