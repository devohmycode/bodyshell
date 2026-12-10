// The references of a generation, in named slots: the start and the end frame,
// a character, a style, a subject. The mode of the request proposes the slots:
// none with Text, the two frames with Images, the three ingredients with
// Ingredients. A file is refused with its reason (its type, its size, or a
// face where faces are not taken); a reference can change role, and the ready
// ones of the mode go with the request (jobs.ts). Pure: no DOM, no framework.
import type { GenerationRequest } from "./jobs.ts";
import { accepts, type FileFacts } from "./uploads.ts";

/** How references guide a request: the prompt alone, frames, or ingredients. */
export type ReferenceMode = "text" | "images" | "ingredients";

/** What a reference is for. */
export type ReferenceRole = "start" | "end" | "character" | "style" | "subject";

export const REFERENCE_MODES: ReadonlyArray<ReferenceMode> = ["text", "images", "ingredients"];

/** The slots each mode proposes, in order. */
export const SLOTS: Readonly<Record<ReferenceMode, ReadonlyArray<ReferenceRole>>> = {
  text: [],
  images: ["start", "end"],
  ingredients: ["character", "style", "subject"],
};

/** The images a slot takes when the app gives no rule. */
export const IMAGE_TYPES: ReadonlyArray<string> = ["image/png", "image/jpeg", "image/webp"];

/** What a slot takes. */
export interface ReferenceRules {
  /** As the `accept` of a file input; images in PNG, JPEG or WebP when left out. */
  readonly accept?: ReadonlyArray<string>;
  /** The most a file can weigh, in bytes. */
  readonly maxSize?: number;
  /** The slots where a face is refused, such as a provider's rule on real people. */
  readonly noFaces?: ReadonlyArray<ReferenceRole>;
}

/** Why a reference is refused: its type, its size, a face where none is taken, or a failed sending. */
export type ReferenceRefusal = "type" | "size" | "face" | "failed";

/** Where a reference stands: being sent or checked, ready, or refused. */
export type ReferenceState = "sending" | "ready" | "refused";

/** A reference in a slot. */
export interface Reference {
  readonly id: string;
  readonly role: ReferenceRole;
  readonly name: string;
  /** The media type, such as "image/png". */
  readonly type: string;
  /** In bytes. */
  readonly size: number;
  /** Where the image is: a local address while it is being sent, then the one the app keeps. */
  readonly url: string;
  readonly state: ReferenceState;
  readonly refusal?: ReferenceRefusal;
  /** Where it came from: a file dropped or chosen, a result of the gallery, or a generation made for it. */
  readonly origin: "file" | "gallery" | "generated";
}

/** The references of a request, one at most for each role. */
export type ReferenceSet = ReadonlyArray<Reference>;

const EXTENSIONS: Readonly<Record<string, string>> = {
  png: "image/png",
  jpg: "image/jpeg",
  jpeg: "image/jpeg",
  webp: "image/webp",
  gif: "image/gif",
  svg: "image/svg+xml",
  avif: "image/avif",
};

/** The media type of an image's address, such as one dragged from a gallery: written in a `data:` address, else told by its extension; empty when unknown. */
export function mediaTypeOf(url: string): string {
  const written = /^data:([^;,]+)/i.exec(url)?.[1];
  if (written !== undefined) return written.toLowerCase();
  const extension = /\.([a-z0-9]+)(?:[?#]|$)/i.exec(url)?.[1]?.toLowerCase();
  return extension === undefined ? "" : (EXTENSIONS[extension] ?? "");
}

/** The slots of a mode. */
export function slotsFor(mode: ReferenceMode): ReadonlyArray<ReferenceRole> {
  return SLOTS[mode];
}

/** The mode a role belongs to. */
export function modeOf(role: ReferenceRole): ReferenceMode {
  return role === "start" || role === "end" ? "images" : "ingredients";
}

/**
 * Why a file is refused in a slot, or null: a type the slot does not take, a
 * size over the limit, or a face where faces are not taken. Whether there is a
 * face comes from the app, which may not know (`undefined`).
 */
export function refusalOf(
  file: FileFacts,
  role: ReferenceRole,
  rules: ReferenceRules = {},
  hasFace?: boolean,
): ReferenceRefusal | null {
  if (!accepts(file, rules.accept ?? IMAGE_TYPES)) return "type";
  if (rules.maxSize !== undefined && file.size > rules.maxSize) return "size";
  if (hasFace === true && rules.noFaces?.includes(role) === true) return "face";
  return null;
}

/** The reference in a slot. */
export function inSlot(set: ReferenceSet, role: ReferenceRole): Reference | undefined {
  return set.find((reference) => reference.role === role);
}

/** The set with a reference put in its slot, in place of the one there. */
export function putReference(set: ReferenceSet, reference: Reference): ReferenceSet {
  return [...set.filter((other) => other.role !== reference.role && other.id !== reference.id), reference];
}

/** The set with a reference changed; the same set when it is not there. */
export function changeReference(
  set: ReferenceSet,
  id: string,
  change: Partial<Omit<Reference, "id" | "role">>,
): ReferenceSet {
  return set.some((reference) => reference.id === id)
    ? set.map((reference) => (reference.id === id ? { ...reference, ...change } : reference))
    : set;
}

/** The set without a reference. */
export function removeReference(set: ReferenceSet, id: string): ReferenceSet {
  return set.filter((reference) => reference.id !== id);
}

/** The set with a reference given another role; the one that had it takes the old role in exchange. */
export function assignRole(set: ReferenceSet, id: string, role: ReferenceRole): ReferenceSet {
  const moving = set.find((reference) => reference.id === id);
  if (moving === undefined || moving.role === role) return set;
  return set.map((reference) => {
    if (reference.id === id) return { ...reference, role };
    if (reference.role === role) return { ...reference, role: moving.role };
    return reference;
  });
}

/** The first empty slot of a mode among the roles the model takes, for a file dropped beside the slots; null when all are taken. */
export function firstFree(
  set: ReferenceSet,
  mode: ReferenceMode,
  roles?: ReadonlyArray<ReferenceRole>,
): ReferenceRole | null {
  return (
    slotsFor(mode).find((role) => (roles === undefined || roles.includes(role)) && inSlot(set, role) === undefined) ??
    null
  );
}

/** The ready references of a mode's slots, in the order of the slots, among the roles the model takes when given. */
export function readyReferences(
  set: ReferenceSet,
  mode: ReferenceMode,
  roles?: ReadonlyArray<ReferenceRole>,
): Reference[] {
  return slotsFor(mode)
    .filter((role) => roles === undefined || roles.includes(role))
    .map((role) => inSlot(set, role))
    .filter((reference): reference is Reference => reference !== undefined && reference.state === "ready");
}

/** Whether a mode still waits for a reference being sent. */
export function isSending(set: ReferenceSet, mode: ReferenceMode): boolean {
  return slotsFor(mode).some((role) => inSlot(set, role)?.state === "sending");
}

/**
 * The request with the ready references of a mode, in the slots the model
 * takes when they are given, under provider-neutral names: `reference_mode`,
 * and `references`, a list of `{ role, url }`. The same request with Text, or
 * without a ready reference.
 */
export function withReferences(
  request: GenerationRequest,
  set: ReferenceSet,
  mode: ReferenceMode,
  roles?: ReadonlyArray<ReferenceRole>,
): GenerationRequest {
  const ready = readyReferences(set, mode, roles);
  if (mode === "text" || ready.length === 0) return request;
  return {
    ...request,
    params: { ...request.params, reference_mode: mode, references: ready.map(({ role, url }) => ({ role, url })) },
  };
}
