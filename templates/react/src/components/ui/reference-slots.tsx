// The references of a generation in named slots: the start and end frames, or
// a character, a style and a subject, as the mode proposes. A slot takes an
// image dropped from the desktop or dragged from a gallery, a file chosen, or
// one generated for it. It shows the image being sent, ready with its role,
// or refused with the reason: its type, its size, or a face where none is
// taken. The slots and their rules come from lib/references.ts.
import { cn } from "cn";
import { ImageIcon, ImagePlusIcon, RefreshCwIcon, ShieldAlertIcon, SparklesIcon, XIcon } from "lucide-react";
import { type DragEvent, useEffect, useRef, useState } from "react";

import { Button } from "./button.tsx";
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from "./dropdown-menu.tsx";
import {
  changeReference,
  inSlot,
  mediaTypeOf,
  putReference,
  type Reference,
  type ReferenceMode,
  REFERENCE_MODES,
  type ReferenceRefusal,
  type ReferenceRole,
  type ReferenceRules,
  type ReferenceSet,
  refusalOf,
  removeReference,
  assignRole,
  slotsFor,
} from "./lib/references.ts";
import { formatBytes } from "./lib/uploads.ts";
import { SegmentedControl } from "./segmented-control.tsx";
import { Spinner } from "./spinner.tsx";

export interface ReferenceSlotsLabels {
  /** Names the slots. */
  readonly references: string;
  /** Names the choice of mode. */
  readonly mode: string;
  readonly modes: Readonly<Record<ReferenceMode, string>>;
  /** Said in Text mode, where no slot is proposed. */
  readonly textHint: string;
  readonly roles: Readonly<Record<ReferenceRole, string>>;
  /** In an empty slot. */
  readonly empty: string;
  /** While an image is over a slot. */
  readonly release: string;
  /** Opens the file picker of a slot. */
  readonly choose: (role: string) => string;
  /** Asks the app for an image made for the slot. */
  readonly generate: string;
  readonly sending: string;
  readonly replace: string;
  readonly useAs: string;
  readonly remove: (role: string) => string;
  /** Why a reference is refused; the type and size refusals say what is taken. */
  readonly refusals: {
    readonly type: (accepted: string) => string;
    readonly size: (max: string) => string;
    readonly face: string;
    readonly failed: string;
  };
  /** Says that the model does not take a slot. */
  readonly untaken: (role: string, model: string) => string;
}

/** An image the app gives a slot: one generated for it. */
export interface ReferenceImage {
  readonly url: string;
  readonly name: string;
  readonly type?: string;
  readonly size?: number;
}

/** The media type a gallery sets on a drag to give a reference: `{ url, name, type }` in JSON. */
export const REFERENCE_DRAG_TYPE = "application/x-generation-reference";

let count = 0;
const newId = () => `reference-${Date.now()}-${(count += 1)}`;

/** What a drag brings: files from the desktop, or an image from a gallery. */
function dragged(event: DragEvent): { readonly file: File } | { readonly image: ReferenceImage } | null {
  const file = event.dataTransfer.files[0];
  if (file !== undefined) return { file };
  const json = event.dataTransfer.getData(REFERENCE_DRAG_TYPE);
  if (json !== "") {
    try {
      const image = JSON.parse(json) as Partial<ReferenceImage>;
      if (typeof image.url === "string")
        return {
          image: {
            url: image.url,
            name: typeof image.name === "string" ? image.name : image.url,
            ...(typeof image.type === "string" ? { type: image.type } : {}),
          },
        };
    } catch {
      return null;
    }
  }
  const url = event.dataTransfer
    .getData("text/uri-list")
    .split(/\r?\n/)
    .find((line) => line !== "" && !line.startsWith("#"));
  return url === undefined ? null : { image: { url, name: url.split(/[/?#]/).filter(Boolean).pop() ?? url } };
}

const carries = (event: DragEvent) => {
  const types = event.dataTransfer.types;
  return types.includes("Files") || types.includes(REFERENCE_DRAG_TYPE) || types.includes("text/uri-list");
};

function Slot({
  role,
  reference,
  roles,
  mode,
  untaken,
  rules,
  labels,
  onFile,
  onImage,
  onGenerate,
  onRemove,
  onRole,
}: {
  readonly role: ReferenceRole;
  readonly reference: Reference | undefined;
  /** The other roles of the mode, for "Use as". */
  readonly roles: ReadonlyArray<ReferenceRole>;
  readonly mode: ReferenceMode;
  /** Why the model does not take this slot, or null. */
  readonly untaken: string | null;
  readonly rules: ReferenceRules;
  readonly labels: ReferenceSlotsLabels;
  readonly onFile: (file: File) => void;
  readonly onImage: (image: ReferenceImage) => void;
  readonly onGenerate: (() => void) | undefined;
  readonly onRemove: () => void;
  readonly onRole: (role: ReferenceRole) => void;
}) {
  const input = useRef<HTMLInputElement>(null);
  const depth = useRef(0);
  const [over, setOver] = useState(false);
  const name = labels.roles[role];
  const off = untaken !== null;
  // The formats taken, by their short names: "PNG, JPEG, WEBP"; a whole family stays as written, "image/*".
  const accepted = (rules.accept ?? ["image/png", "image/jpeg", "image/webp"])
    .map((type) =>
      type.endsWith("/*")
        ? type
        : type
            .replace(/^\w+\//, "")
            .replace(/^\./, "")
            .toUpperCase(),
    )
    .join(", ");
  const reason = (refusal: ReferenceRefusal) =>
    refusal === "type"
      ? labels.refusals.type(accepted)
      : refusal === "size"
        ? labels.refusals.size(rules.maxSize === undefined ? "" : formatBytes(rules.maxSize))
        : labels.refusals[refusal];
  const choose = () => input.current?.click();
  return (
    <div
      role="group"
      aria-label={name}
      data-slot="reference-slot"
      data-over={over ? "" : undefined}
      onDragEnter={(event) => {
        if (off || !carries(event)) return;
        event.preventDefault();
        depth.current += 1;
        setOver(true);
      }}
      onDragOver={(event) => {
        if (off || !carries(event)) return;
        event.preventDefault();
        event.dataTransfer.dropEffect = "copy";
      }}
      onDragLeave={() => {
        depth.current = Math.max(0, depth.current - 1);
        if (depth.current === 0) setOver(false);
      }}
      onDrop={(event) => {
        if (off || !carries(event)) return;
        event.preventDefault();
        depth.current = 0;
        setOver(false);
        const what = dragged(event);
        if (what === null) return;
        if ("file" in what) onFile(what.file);
        else onImage(what.image);
      }}
      className={cn(
        "relative grid min-w-0 gap-1.5 rounded-lg border border-dashed p-1.5 text-xs transition-colors",
        over && "border-primary bg-primary/5",
        reference?.state === "refused" && "border-destructive/60 bg-destructive/5",
        reference?.state === "ready" && "border-solid",
        off && "opacity-50",
      )}
    >
      <span className="flex items-center justify-between gap-1 px-0.5 font-medium">
        {name}
        {reference !== undefined && reference.state === "ready" && (
          <span className="truncate text-muted-foreground">{reference.name}</span>
        )}
      </span>
      <div
        className={cn(
          "relative grid place-items-center overflow-hidden rounded-md bg-muted",
          mode === "images" ? "aspect-video" : "aspect-square",
        )}
      >
        {reference === undefined ? (
          <button
            type="button"
            disabled={off}
            aria-label={labels.choose(name)}
            onClick={choose}
            className="absolute inset-0 grid place-items-center content-center gap-1 rounded-md p-2 text-center text-muted-foreground outline-none hover:bg-muted-foreground/10 focus-visible:ring-3 focus-visible:ring-ring/50 disabled:cursor-not-allowed"
          >
            <ImagePlusIcon aria-hidden className="size-5" />
            <span>{over ? labels.release : (untaken ?? labels.empty)}</span>
          </button>
        ) : (
          <>
            {reference.url !== "" && (
              <img
                src={reference.url}
                alt=""
                // A file that is not an image the page can show leaves the slot plain.
                onError={(event) => {
                  event.currentTarget.style.visibility = "hidden";
                }}
                className={cn("size-full object-cover", reference.state !== "ready" && "opacity-40")}
              />
            )}
            {reference.state === "sending" && (
              <span className="absolute inset-0 grid place-items-center content-center gap-1 bg-background/40 text-foreground">
                <Spinner labels={{ loading: labels.sending }} />
                {labels.sending}
              </span>
            )}
            {reference.state === "refused" && (
              <span
                role="alert"
                className="absolute inset-0 grid place-items-center content-center gap-1 bg-background/70 p-2 text-center text-foreground"
              >
                <ShieldAlertIcon aria-hidden className="size-4 text-destructive" />
                {reason(reference.refusal ?? "failed")}
              </span>
            )}
          </>
        )}
      </div>
      <div className="flex min-h-6 flex-wrap items-center gap-1">
        {reference === undefined && onGenerate !== undefined && !off && (
          <Button variant="ghost" size="xs" onClick={onGenerate}>
            <SparklesIcon data-icon="inline-start" />
            {labels.generate}
          </Button>
        )}
        {reference !== undefined && reference.state !== "sending" && (
          <>
            <Button variant="ghost" size="xs" onClick={choose} disabled={off}>
              <RefreshCwIcon data-icon="inline-start" />
              {labels.replace}
            </Button>
            {reference.state === "ready" && roles.length > 0 && (
              <DropdownMenu>
                <DropdownMenuTrigger render={<Button variant="ghost" size="xs" />}>
                  <ImageIcon data-icon="inline-start" />
                  {labels.useAs}
                </DropdownMenuTrigger>
                <DropdownMenuContent align="start">
                  {roles.map((other) => (
                    <DropdownMenuItem key={other} onClick={() => onRole(other)}>
                      {labels.roles[other]}
                    </DropdownMenuItem>
                  ))}
                </DropdownMenuContent>
              </DropdownMenu>
            )}
            <Button
              variant="ghost"
              size="icon-xs"
              aria-label={labels.remove(name)}
              onClick={onRemove}
              className="ml-auto"
            >
              <XIcon />
            </Button>
          </>
        )}
      </div>
      <input
        ref={input}
        type="file"
        hidden
        tabIndex={-1}
        accept={(rules.accept ?? ["image/png", "image/jpeg", "image/webp"]).join(",")}
        onChange={(event) => {
          const file = event.currentTarget.files?.[0];
          if (file !== undefined) onFile(file);
          event.currentTarget.value = "";
        }}
      />
    </div>
  );
}

function ReferenceSlots({
  value,
  onValueChange,
  mode,
  onModeChange,
  modes = REFERENCE_MODES,
  roles,
  model,
  rules = {},
  upload,
  detectFace,
  onGenerate,
  labels,
  className,
}: {
  readonly value: ReferenceSet;
  readonly onValueChange: (value: ReferenceSet) => void;
  readonly mode: ReferenceMode;
  readonly onModeChange: (mode: ReferenceMode) => void;
  /** The modes offered. */
  readonly modes?: ReadonlyArray<ReferenceMode>;
  /** The slots the model takes; the others are greyed. All of them when left out. */
  readonly roles?: ReadonlyArray<ReferenceRole>;
  /** The model's name, for the reason a slot is greyed. */
  readonly model?: string;
  readonly rules?: ReferenceRules;
  /** Sends a file where the app keeps it, and gives its address; without it, the page's own address of the file. */
  readonly upload?: (file: File, role: ReferenceRole) => Promise<string>;
  /** Says whether an image shows a face, for the slots that take none: a file dropped or chosen, or an image dragged from a gallery. */
  readonly detectFace?: (image: ReferenceImage & { readonly file?: File }) => Promise<boolean>;
  /** Makes an image for a slot, such as with a generation; without it, no Generate button. */
  readonly onGenerate?: (role: ReferenceRole) => Promise<ReferenceImage>;
  readonly labels: ReferenceSlotsLabels;
  readonly className?: string;
}) {
  // The answers of an upload or a generation come later: they change the set as it is then.
  const latest = useRef(value);
  latest.current = value;
  const commit = (update: (set: ReferenceSet) => ReferenceSet) => {
    const next = update(latest.current);
    latest.current = next;
    onValueChange(next);
  };
  // The page's own addresses of files are let go when the slots go.
  const owned = useRef(new Set<string>());
  useEffect(() => {
    const addresses = owned.current;
    return () => addresses.forEach((url) => URL.revokeObjectURL(url));
  }, []);

  const addFile = async (file: File, role: ReferenceRole) => {
    const id = newId();
    const url = URL.createObjectURL(file);
    owned.current.add(url);
    const base: Reference = {
      id,
      role,
      name: file.name,
      type: file.type,
      size: file.size,
      url,
      state: "sending",
      origin: "file",
    };
    const early = refusalOf(file, role, rules);
    if (early !== null) {
      commit((set) => putReference(set, { ...base, state: "refused", refusal: early }));
      return;
    }
    commit((set) => putReference(set, base));
    try {
      const face =
        detectFace === undefined
          ? undefined
          : await detectFace({ url, name: file.name, type: file.type, size: file.size, file });
      const late = refusalOf(file, role, rules, face);
      if (late !== null) {
        commit((set) => changeReference(set, id, { state: "refused", refusal: late }));
        return;
      }
      const kept = upload === undefined ? url : await upload(file, role);
      commit((set) => changeReference(set, id, { state: "ready", url: kept }));
    } catch {
      commit((set) => changeReference(set, id, { state: "refused", refusal: "failed" }));
    }
  };

  const addImage = async (image: ReferenceImage, role: ReferenceRole) => {
    const id = newId();
    const type = image.type ?? mediaTypeOf(image.url);
    const facts = { name: image.name, type, size: image.size ?? 0 };
    const base: Reference = {
      id,
      role,
      name: image.name,
      type,
      size: facts.size,
      url: image.url,
      state: "sending",
      origin: "gallery",
    };
    const early = refusalOf(facts, role, rules);
    if (early !== null) {
      commit((set) => putReference(set, { ...base, state: "refused", refusal: early }));
      return;
    }
    commit((set) => putReference(set, base));
    try {
      const face = detectFace === undefined ? undefined : await detectFace({ ...image, type });
      const late = refusalOf(facts, role, rules, face);
      commit((set) =>
        changeReference(set, id, late === null ? { state: "ready" } : { state: "refused", refusal: late }),
      );
    } catch {
      commit((set) => changeReference(set, id, { state: "refused", refusal: "failed" }));
    }
  };

  const generate = async (role: ReferenceRole) => {
    if (onGenerate === undefined) return;
    const id = newId();
    commit((set) =>
      putReference(set, {
        id,
        role,
        name: labels.generate,
        type: "",
        size: 0,
        url: "",
        state: "sending",
        origin: "generated",
      }),
    );
    try {
      const image = await onGenerate(role);
      const type = image.type ?? mediaTypeOf(image.url);
      const refusal = refusalOf({ name: image.name, type, size: image.size ?? 0 }, role, rules);
      commit((set) =>
        changeReference(set, id, {
          name: image.name,
          type,
          url: image.url,
          size: image.size ?? 0,
          state: refusal === null ? "ready" : "refused",
          ...(refusal === null ? {} : { refusal }),
        }),
      );
    } catch {
      commit((set) => changeReference(set, id, { state: "refused", refusal: "failed" }));
    }
  };

  const slots = slotsFor(mode);
  return (
    <div
      role="group"
      aria-label={labels.references}
      data-slot="reference-slots"
      className={cn("grid gap-2", className)}
    >
      {modes.length > 1 && (
        <SegmentedControl
          label={labels.mode}
          value={mode}
          onValueChange={(next) => onModeChange(next as ReferenceMode)}
          options={modes.map((item) => ({ value: item, label: labels.modes[item] }))}
          className="max-w-full overflow-x-auto [&>*]:shrink-0 [&>*]:whitespace-nowrap"
        />
      )}
      {slots.length === 0 ? (
        <p className="px-1 text-xs text-muted-foreground">{labels.textHint}</p>
      ) : (
        <div className="grid grid-cols-[repeat(auto-fill,minmax(8.5rem,1fr))] gap-2">
          {slots.map((role) => {
            const reference = inSlot(value, role);
            const untaken =
              roles === undefined || roles.includes(role) ? null : labels.untaken(labels.roles[role], model ?? "");
            return (
              <Slot
                key={role}
                role={role}
                reference={reference}
                roles={slots.filter((other) => other !== role && (roles === undefined || roles.includes(other)))}
                mode={mode}
                untaken={untaken}
                rules={rules}
                labels={labels}
                onFile={(file) => void addFile(file, role)}
                onImage={(image) => void addImage(image, role)}
                onGenerate={onGenerate === undefined ? undefined : () => void generate(role)}
                onRemove={() => {
                  if (reference === undefined) return;
                  if (owned.current.delete(reference.url)) URL.revokeObjectURL(reference.url);
                  commit((set) => removeReference(set, reference.id));
                }}
                onRole={(other) => reference !== undefined && commit((set) => assignRole(set, reference.id, other))}
              />
            );
          })}
        </div>
      )}
    </div>
  );
}

export { ReferenceSlots };
