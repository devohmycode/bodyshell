import { surfaceLimit } from "./surfaceLimit.ts";

// The existing appearance stays in control until a material is chosen.
export const materials = ["auto", "opaque", "tinted", "glass"] as const;
export const shadows = ["auto", "none", "low", "raised"] as const;
export type Material = (typeof materials)[number];
export interface SurfaceEffects {
  material: Material;
  shadow: (typeof shadows)[number];
  opacity: number;
  blur: number;
  grain: number;
}
export const ranges = {
  tinted: { opacity: [85, 97, 94], grain: [0, 5, 0] },
  glass: { opacity: [50, 95, 72], grain: [0, 5, 2] },
} as const;

export function readSurfaceEffects(raw?: unknown): SurfaceEffects {
  const values = raw && typeof raw === "object" ? (raw as Record<string, unknown>) : {};
  const material = materials.find((v) => v === values["material"]) ?? "auto";
  const range = material === "tinted" ? ranges.tinted : ranges.glass;
  function amount(key: string, [min, max, initial]: readonly [number, number, number]) {
    const n = values[key];
    return typeof n === "number" && Number.isInteger(n) && n >= min && n <= max ? n : initial;
  }
  return {
    material,
    shadow: shadows.find((v) => v === values["shadow"]) ?? "auto",
    opacity: amount("opacity", range.opacity),
    blur: amount("blur", [8, 40, 24]),
    grain: amount("grain", range.grain),
  };
}

// Check the darkest and lightest backdrops including the full grain amplitude.
// A single opacity must work on both the panel and the floating dialog.
function safeOpacity(root: HTMLElement, request: SurfaceEffects) {
  const canvas = document.createElement("canvas");
  canvas.width = canvas.height = 1;
  const context = canvas.getContext("2d", { willReadFrequently: true });
  if (!context) return 100;
  const values = getComputedStyle(root);
  function rgb(key: string) {
    const value = values.getPropertyValue(key).trim();
    const css = value;
    if (!value || !CSS.supports("color", css)) return null;
    context!.clearRect(0, 0, 1, 1);
    context!.fillStyle = css;
    context!.fillRect(0, 0, 1, 1);
    const pixel = context!.getImageData(0, 0, 1, 1).data;
    return pixel[3] === 255 ? Array.from(pixel.slice(0, 3), (c) => c / 255) : null;
  }
  const weights = [0.2126, 0.7152, 0.0722];
  function luminance(channels: number[]) {
    return channels.reduce(
      (sum, c, i) => sum + weights[i]! * (c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4),
      0,
    );
  }
  const max = request.material === "glass" ? ranges.glass.opacity[1] : ranges.tinted.opacity[1];
  let opacity = request.opacity;
  for (const [bg, fg] of [
    ["--card", "--card-foreground"],
    ["--popover", "--popover-foreground"],
  ] as const) {
    const fill = rgb(bg);
    const ink = rgb(fg);
    if (!fill || !ink) return 100;
    const text = luminance(ink);
    const grain = request.grain / 100;
    while (opacity <= max) {
      const alpha = opacity / 100;
      const readable = [0, 1].every((edge) => {
        const surface = luminance(fill.map((c) => (c * alpha + edge * (1 - alpha)) * (1 - grain) + edge * grain));
        return (Math.max(surface, text) + 0.05) / (Math.min(surface, text) + 0.05) >= 4.5;
      });
      if (readable) break;
      opacity++;
    }
  }
  return opacity > max ? 100 : opacity;
}

export function surfacePainter(root: HTMLElement) {
  let last = "";
  let adjusted: number | null = null;
  return (input: SurfaceEffects, enabled: boolean, themeKey: string) => {
    const request = readSurfaceEffects(input);
    const limit = surfaceLimit();
    const key = JSON.stringify([request, enabled, limit, themeKey]);
    if (last === key) return adjusted;
    last = key;
    const forced = !enabled || limit !== null;
    let material = forced ? "opaque" : request.material;
    const opacity = material === "glass" || material === "tinted" ? safeOpacity(root, request) : 100;
    if (opacity === 100 && material !== "auto") material = "opaque";
    root.toggleAttribute("data-effects-off", forced);
    root.toggleAttribute("data-glass-flat", material === "opaque" || material === "tinted");
    const props = ["--surface-opacity", "--surface-blur", "--surface-grain", "--surface-shadow"];
    if (material === "auto") {
      delete root.dataset["surfaceEffect"];
      for (const name of props) root.style.removeProperty(name);
    } else {
      root.dataset["surfaceEffect"] = material;
      root.style.setProperty("--surface-opacity", opacity + "%");
      root.style.setProperty("--surface-blur", material === "glass" ? request.blur + "px" : "0px");
      root.style.setProperty("--surface-grain", material === "opaque" ? "0" : String(request.grain / 100));
      const shadow = forced ? "none" : request.shadow;
      if (shadow === "auto") root.style.removeProperty("--surface-shadow");
      else root.style.setProperty("--surface-shadow", shadow === "none" ? "none" : "var(--surface-" + shadow + ")");
    }
    adjusted =
      !forced && (request.material === "glass" || request.material === "tinted") && opacity > request.opacity
        ? opacity
        : null;
    return adjusted;
  };
}
