// What a generation composer works from: a catalogue of models, each with what
// it makes, the settings it takes and its price; the settings of a request;
// the settings a model does not take; the cost before sending; why Generate is
// unavailable; and the request the job queue sends (jobs.ts). Camera moves and
// styles are here too. Pure: no DOM, no framework.
import type { GenerationRequest, JobKind } from "./jobs.ts";
import type { ReferenceRole } from "./references.ts";

/** What a model makes, from what. */
export type GenerationMode = "text-to-image" | "image-to-image" | "text-to-video" | "image-to-video" | "text-to-speech";

/** The kind of job each mode makes. */
export const MODE_KINDS: Readonly<Record<GenerationMode, JobKind>> = {
  "text-to-image": "image",
  "image-to-image": "image",
  "text-to-video": "video",
  "image-to-video": "video",
  "text-to-speech": "speech",
};

/** The settings a model may take or not. */
export type SettingKey = "aspectRatio" | "resolution" | "duration" | "count" | "seed" | "fps" | "camera" | "styles";

export const SETTING_KEYS: ReadonlyArray<SettingKey> = [
  "aspectRatio",
  "resolution",
  "duration",
  "count",
  "seed",
  "fps",
  "camera",
  "styles",
];

/** The values the parameter bar offers; those a model does not take are shown greyed. */
export const ASPECT_RATIOS: ReadonlyArray<string> = ["21:9", "16:9", "4:3", "1:1", "3:4", "9:16"];
export const RESOLUTIONS: ReadonlyArray<string> = ["480p", "720p", "1080p", "4k"];
export const DURATIONS: ReadonlyArray<number> = [4, 5, 6, 8, 10, 15];
export const COUNTS: ReadonlyArray<number> = [1, 2, 3, 4];
export const FRAME_RATES: ReadonlyArray<number> = [24, 25, 30, 60];

/** The camera moves the presets offer; a model that takes a camera move takes all of them. */
export const CAMERA_MOVES = ["static", "pan", "tracking", "dolly-in", "dolly-out", "crane", "orbit", "pov"] as const;
export type CameraMove = (typeof CAMERA_MOVES)[number];

/** How a model is priced: an amount for each output, or for each second of each output. */
export interface ModelPricing {
  readonly amount: number;
  /** "credits", "USD"… */
  readonly unit: string;
  readonly per: "output" | "second";
  /** What multiplies the amount at each resolution, such as `{ "1080p": 2 }`; 1 for the others. */
  readonly resolutionFactors?: Readonly<Record<string, number>>;
}

/** Whether a model can be chosen: a deprecated one still runs; an unavailable one, or one that needs a paid plan, does not. */
export type ModelStatus = "available" | "deprecated" | "unavailable" | "paid";

/** A model of the catalogue. A setting the model takes has its values; one it does not take is absent. */
export interface GenerationModel {
  readonly id: string;
  readonly label: string;
  /** The provider, for its name and its mark. */
  readonly provider: string;
  /** The id of the adapter that sends its requests (provider-adapters.ts). */
  readonly adapter: string;
  readonly modes: ReadonlyArray<GenerationMode>;
  readonly description?: string;
  readonly status?: ModelStatus;
  readonly aspectRatios?: ReadonlyArray<string>;
  readonly resolutions?: ReadonlyArray<string>;
  /** The lengths it makes, in seconds. */
  readonly durations?: ReadonlyArray<number>;
  /** The most outputs one request gives; 1 or absent when it gives one. */
  readonly maxCount?: number;
  readonly seed?: boolean;
  readonly frameRates?: ReadonlyArray<number>;
  readonly camera?: boolean;
  readonly styles?: boolean;
  /** The reference slots it takes (references.ts); none when absent. */
  readonly references?: ReadonlyArray<ReferenceRole>;
  readonly maxPromptLength?: number;
  readonly pricing?: ModelPricing;
  /** How long one request usually takes. */
  readonly expectedMs?: number;
}

/** A camera move, and how strong it is, from 0 to 1. */
export interface CameraChoice {
  readonly move: CameraMove;
  readonly intensity: number;
}

/** A style, and its weight, from 0 to 1. */
export interface StyleChoice {
  readonly id: string;
  readonly weight: number;
}

/** What a request asks. A setting the model does not take keeps its value, so that it comes back with another model. */
export interface GenerationSettings {
  readonly modelId: string;
  readonly mode: GenerationMode;
  readonly prompt: string;
  readonly aspectRatio: string;
  readonly resolution: string;
  /** Seconds. */
  readonly duration: number;
  readonly count: number;
  /** A fixed seed, or null for a new one at each request. */
  readonly seed: number | null;
  readonly fps: number;
  readonly camera: CameraChoice | null;
  readonly styles: ReadonlyArray<StyleChoice>;
}

/** Whether a model takes a setting. */
export function takes(model: GenerationModel, key: SettingKey): boolean {
  switch (key) {
    case "aspectRatio":
      return (model.aspectRatios?.length ?? 0) > 0;
    case "resolution":
      return (model.resolutions?.length ?? 0) > 0;
    case "duration":
      return (model.durations?.length ?? 0) > 0;
    case "count":
      return (model.maxCount ?? 1) > 1;
    case "seed":
      return model.seed === true;
    case "fps":
      return (model.frameRates?.length ?? 0) > 0;
    case "camera":
      return model.camera === true;
    case "styles":
      return model.styles === true;
  }
}

/** The settings a model does not take, which a composer shows greyed. */
export function untaken(model: GenerationModel): SettingKey[] {
  return SETTING_KEYS.filter((key) => !takes(model, key));
}

/** Whether a model takes a value of a setting; any value of a setting it takes otherwise. */
export function takesValue(
  model: GenerationModel,
  key: "aspectRatio" | "resolution" | "duration" | "count" | "fps",
  value: string | number,
): boolean {
  if (!takes(model, key)) return false;
  switch (key) {
    case "aspectRatio":
      return model.aspectRatios?.includes(String(value)) ?? false;
    case "resolution":
      return model.resolutions?.includes(String(value)) ?? false;
    case "duration":
      return model.durations?.includes(Number(value)) ?? false;
    case "count":
      return Number(value) >= 1 && Number(value) <= (model.maxCount ?? 1);
    case "fps":
      return model.frameRates?.includes(Number(value)) ?? false;
  }
}

/** Whether a model can be chosen. */
export const isChoosable = (model: GenerationModel) => model.status !== "unavailable" && model.status !== "paid";

/** The models that make a mode, in the catalogue's order. */
export function modelsFor(models: ReadonlyArray<GenerationModel>, mode: GenerationMode): GenerationModel[] {
  return models.filter((model) => model.modes.includes(mode));
}

/** The modes the catalogue makes, in a fixed order. */
export function modesOf(models: ReadonlyArray<GenerationModel>): GenerationMode[] {
  const order: ReadonlyArray<GenerationMode> = [
    "text-to-image",
    "image-to-image",
    "text-to-video",
    "image-to-video",
    "text-to-speech",
  ];
  return order.filter((mode) => models.some((model) => model.modes.includes(mode)));
}

/** The lines of a resolution, to compare them: "1080p" is 1080, "4k" is 2160. */
export function resolutionLines(resolution: string): number {
  const text = resolution.toLowerCase();
  if (/^\d+k$/.test(text)) return Number.parseInt(text, 10) * 540;
  const lines = Number.parseInt(text, 10);
  return Number.isFinite(lines) ? lines : 0;
}

/** The longest output of a model, in seconds, or null when it takes no duration. */
export function longest(model: GenerationModel): number | null {
  return takes(model, "duration") ? Math.max(...(model.durations ?? [])) : null;
}

/** The highest resolution of a model, or null when it takes none. */
export function highest(model: GenerationModel): string | null {
  const list = model.resolutions ?? [];
  return list.length === 0
    ? null
    : list.reduce((best, item) => (resolutionLines(item) > resolutionLines(best) ? item : best));
}

const nearest = (list: ReadonlyArray<number>, value: number) =>
  list.reduce((best, item) => (Math.abs(item - value) < Math.abs(best - value) ? item : best));

/** The settings that start a request with a model: its first mode and its first value of each setting. */
export function defaultSettings(model: GenerationModel): GenerationSettings {
  return fitSettings(
    {
      modelId: model.id,
      mode: model.modes[0] ?? "text-to-image",
      prompt: "",
      aspectRatio: "16:9",
      resolution: "720p",
      duration: 5,
      count: 1,
      seed: null,
      fps: 24,
      camera: null,
      styles: [],
    },
    model,
  ).settings;
}

/** What `fitSettings` changed, so that a composer can say it. */
export type FitChange = SettingKey | "mode" | "model";

/**
 * The settings brought to a model: its mode when the model does not make the
 * one asked, and for each setting it takes, the nearest value it takes. A
 * setting it does not take keeps its value, so that it comes back with
 * another model. The same settings come back when nothing changes.
 */
export function fitSettings(
  settings: GenerationSettings,
  model: GenerationModel,
): { readonly settings: GenerationSettings; readonly changed: FitChange[] } {
  const changed: FitChange[] = [];
  const next: { -readonly [K in keyof GenerationSettings]: GenerationSettings[K] } = { ...settings };
  if (next.modelId !== model.id) {
    next.modelId = model.id;
    changed.push("model");
  }
  if (!model.modes.includes(next.mode) && model.modes[0] !== undefined) {
    next.mode = model.modes[0];
    changed.push("mode");
  }
  const ratios = model.aspectRatios ?? [];
  if (ratios.length > 0 && !ratios.includes(next.aspectRatio)) {
    next.aspectRatio = ratios.includes("16:9") ? "16:9" : (ratios[0] ?? next.aspectRatio);
    changed.push("aspectRatio");
  }
  const resolutions = model.resolutions ?? [];
  if (resolutions.length > 0 && !resolutions.includes(next.resolution)) {
    const wanted = resolutionLines(next.resolution);
    next.resolution = resolutions.reduce((best, item) =>
      Math.abs(resolutionLines(item) - wanted) < Math.abs(resolutionLines(best) - wanted) ? item : best,
    );
    changed.push("resolution");
  }
  const durations = model.durations ?? [];
  if (durations.length > 0 && !durations.includes(next.duration)) {
    next.duration = nearest(durations, next.duration);
    changed.push("duration");
  }
  const most = Math.max(1, model.maxCount ?? 1);
  if (takes(model, "count") && next.count > most) {
    next.count = most;
    changed.push("count");
  }
  const rates = model.frameRates ?? [];
  if (rates.length > 0 && !rates.includes(next.fps)) {
    next.fps = nearest(rates, next.fps);
    changed.push("fps");
  }
  return { settings: changed.length === 0 ? settings : next, changed };
}

/** The settings with another model: the first choosable one that makes the mode, when the mode changes. */
export function chooseMode(
  settings: GenerationSettings,
  models: ReadonlyArray<GenerationModel>,
  mode: GenerationMode,
): GenerationSettings {
  const current = models.find((model) => model.id === settings.modelId);
  const model =
    current !== undefined && current.modes.includes(mode) ? current : modelsFor(models, mode).find(isChoosable);
  if (model === undefined) return settings;
  return fitSettings({ ...settings, mode }, model).settings;
}

/** What a request costs, and how: a rate, the seconds it counts and the outputs. */
export interface CostEstimate {
  readonly amount: number;
  readonly unit: string;
  /** What one output, or one second of one, costs at the resolution asked. */
  readonly rate: number;
  readonly per: "output" | "second";
  /** The seconds counted, for a price per second. */
  readonly seconds: number | null;
  readonly count: number;
}

/** The cost of a request with a model, or null when the model has no price. Only the settings it takes count. */
export function estimateCost(model: GenerationModel, settings: GenerationSettings): CostEstimate | null {
  const pricing = model.pricing;
  if (pricing === undefined) return null;
  const factor = takes(model, "resolution") ? (pricing.resolutionFactors?.[settings.resolution] ?? 1) : 1;
  const rate = pricing.amount * factor;
  const count = takes(model, "count") ? Math.max(1, settings.count) : 1;
  const seconds =
    pricing.per === "second" ? (takes(model, "duration") ? settings.duration : (longest(model) ?? 1)) : null;
  const amount = Math.round(rate * count * (seconds ?? 1) * 100) / 100;
  return { amount, unit: pricing.unit, rate, per: pricing.per, seconds, count };
}

/** Why a request cannot be sent. */
export type ComposerIssue = "model" | "unavailable" | "paid" | "empty" | "too-long" | "balance";

/** Why Generate is unavailable, or null when the request can go. */
export function composerIssue(
  settings: GenerationSettings,
  model: GenerationModel | undefined,
  balance?: { readonly amount: number; readonly unit: string } | null,
): ComposerIssue | null {
  if (model === undefined) return "model";
  if (model.status === "unavailable") return "unavailable";
  if (model.status === "paid") return "paid";
  if (settings.prompt.trim() === "") return "empty";
  if (model.maxPromptLength !== undefined && settings.prompt.length > model.maxPromptLength) return "too-long";
  const cost = estimateCost(model, settings);
  if (balance != null && cost !== null && cost.unit === balance.unit && cost.amount > balance.amount) return "balance";
  return null;
}

/** A seed for a request, from 0 to 2^31 - 1. */
export function randomSeed(random: () => number = Math.random): number {
  return Math.floor(random() * 2_147_483_647);
}

/**
 * The request the queue sends for these settings: the kind of the mode, the
 * prompt, and the parameters the model takes, under provider-neutral names
 * (`aspect_ratio`, `resolution`, `duration`, `num_outputs`, `seed`, `fps`,
 * `camera`, `styles`). A seed left free is drawn now.
 */
export function toRequest(
  settings: GenerationSettings,
  model: GenerationModel,
  random: () => number = Math.random,
): GenerationRequest {
  const params: Record<string, unknown> = {};
  if (takes(model, "aspectRatio")) params["aspect_ratio"] = settings.aspectRatio;
  if (takes(model, "resolution")) params["resolution"] = settings.resolution;
  if (takes(model, "duration")) params["duration"] = settings.duration;
  if (takes(model, "count")) params["num_outputs"] = settings.count;
  if (takes(model, "seed")) params["seed"] = settings.seed ?? randomSeed(random);
  if (takes(model, "fps")) params["fps"] = settings.fps;
  if (takes(model, "camera") && settings.camera !== null) params["camera"] = { ...settings.camera };
  if (takes(model, "styles") && settings.styles.length > 0)
    params["styles"] = settings.styles.map((style) => ({ ...style }));
  return { kind: MODE_KINDS[settings.mode], modelId: model.id, prompt: settings.prompt.trim(), params };
}

/** The styles with one more, at the end; the same list when it is already there. */
export function addStyle(styles: ReadonlyArray<StyleChoice>, id: string, weight = 0.6): ReadonlyArray<StyleChoice> {
  return styles.some((style) => style.id === id) ? styles : [...styles, { id, weight }];
}

/** The styles without one. */
export function removeStyle(styles: ReadonlyArray<StyleChoice>, id: string): ReadonlyArray<StyleChoice> {
  return styles.filter((style) => style.id !== id);
}

/** The styles with a weight changed, kept between 0 and 1. */
export function weighStyle(styles: ReadonlyArray<StyleChoice>, id: string, weight: number): ReadonlyArray<StyleChoice> {
  const kept = Math.min(1, Math.max(0, weight));
  return styles.map((style) => (style.id === id ? { ...style, weight: kept } : style));
}

/** The styles with one moved to a place, kept within the list; the same list when it does not move. */
export function moveStyle(styles: ReadonlyArray<StyleChoice>, id: string, index: number): ReadonlyArray<StyleChoice> {
  const from = styles.findIndex((style) => style.id === id);
  const style = styles[from];
  if (style === undefined) return styles;
  const to = Math.min(Math.max(0, index), styles.length - 1);
  if (to === from) return styles;
  const rest = styles.filter((other) => other.id !== id);
  return [...rest.slice(0, to), style, ...rest.slice(to)];
}
