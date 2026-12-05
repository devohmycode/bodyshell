// The page's wash: one image, blurred and faint, with a grain over it.
// Pure: what the preference keeps, and the CSS variables the layer reads
// (visualEffects.css). The component that draws it is VisualEffects.tsx.

/** What an overlay may blend with. `normal` draws the image as it is. */
export const blendModes = [
  "normal",
  "multiply",
  "screen",
  "overlay",
  "soft-light",
  "difference",
] as const;
type BlendMode = (typeof blendModes)[number];

/**
 * The wash, as this browser keeps it. Off by default: a page with none looks
 * as it did. Amounts are percentages, except the blur (px) and the grain's
 * scale (1 is the grain's own size).
 */
export interface VisualEffects {
  readonly enabled: boolean;
  /** A CSS colour, an image's address, or empty for the built-in wash (`BUILTIN_WASH`). */
  readonly source: string;
  readonly blur: number;
  readonly opacity: number;
  readonly contrast: number;
  readonly brightness: number;
  readonly grain: number;
  readonly grainScale: number;
  readonly blend: BlendMode;
}

/**
 * The built-in wash: the colour drawn while no colour nor image is chosen,
 * and what the colour field shows then. (Decurion draws the grain alone in
 * that case; here the wash shows as soon as it is turned on.)
 */
export const BUILTIN_WASH = "#7f97a3";

export const defaultVisualEffects: VisualEffects = {
  enabled: false,
  source: "",
  blur: 64,
  opacity: 15,
  contrast: 100,
  brightness: 100,
  grain: 5,
  grainScale: 0.5,
  blend: "normal",
};

const LIMITS = {
  blur: [0, 128],
  opacity: [0, 50],
  contrast: [50, 200],
  brightness: [50, 200],
  grain: [0, 20],
  grainScale: [0.2, 2],
} as const;

/** A finite number inside its range, else the default. */
function clamp(value: unknown, key: keyof typeof LIMITS): number {
  const [min, max] = LIMITS[key];
  const fallback = defaultVisualEffects[key];
  if (typeof value !== "number" || !Number.isFinite(value)) return fallback;
  return Math.min(max, Math.max(min, value));
}

/** One colour or one image address; anything else is the built-in wash. */
function readSource(value: unknown): string {
  if (typeof value !== "string" || value.length > 2_000_000) return "";
  if (/^#[0-9a-f]{6}$/i.test(value)) return value.toLowerCase();
  if (value.startsWith("blob:") || /^data:image\/(?:png|jpeg|webp|gif);base64,/i.test(value)) {
    return value;
  }
  return "";
}

/** What was saved, field by field: a field that is no longer valid keeps its default. */
export function readVisualEffects(value: unknown): VisualEffects {
  const saved =
    typeof value === "object" && value !== null ? (value as Record<string, unknown>) : {};
  const blend = blendModes.find((mode) => mode === saved["blend"]);
  return {
    enabled: saved["enabled"] === true,
    source: readSource(saved["source"]),
    blur: clamp(saved["blur"], "blur"),
    opacity: clamp(saved["opacity"], "opacity"),
    contrast: clamp(saved["contrast"], "contrast"),
    brightness: clamp(saved["brightness"], "brightness"),
    grain: clamp(saved["grain"], "grain"),
    grainScale: clamp(saved["grainScale"], "grainScale"),
    blend: blend ?? defaultVisualEffects.blend,
  };
}

/**
 * The variables the layer reads. Empty when the wash is off, so the layer
 * draws nothing and the page is unchanged.
 */
export function visualEffectVars(effects: VisualEffects): Record<string, string> {
  if (!effects.enabled) return {};
  return {
    "--wash-blur": `${effects.blur}px`,
    "--wash-opacity": String(effects.opacity / 100),
    "--wash-contrast": `${effects.contrast}%`,
    "--wash-brightness": `${effects.brightness}%`,
    "--wash-grain": String(effects.grain / 100),
    "--wash-grain-scale": String(effects.grainScale),
    "--wash-blend": effects.blend,
    "--wash-image":
      effects.source.startsWith("#") || effects.source === "" ? "none" : `url("${effects.source}")`,
    "--wash-fill": effects.source.startsWith("#")
      ? effects.source
      : effects.source === ""
        ? BUILTIN_WASH
        : "transparent",
  };
}
