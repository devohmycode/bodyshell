// The files joined to a message: as tiles with a preview, as chips in a
// line of text, or as rows with their details. A file being sent shows how
// far it is, a failed one says why, and each can be removed. After the
// Attachments of AI Elements (Apache-2.0) and of assistant-ui (MIT).
import { cn } from "cn";
import {
  FileArchiveIcon,
  FileCodeIcon,
  FileIcon,
  FileSpreadsheetIcon,
  FileTextIcon,
  FilmIcon,
  ImageIcon,
  MusicIcon,
  XIcon,
} from "lucide-react";

import { ProgressRing } from "./progress.tsx";

interface AttachmentData {
  readonly id: string;
  readonly name: string;
  /** The media type: "image/png", "application/pdf"… */
  readonly type?: string;
  /** The size, written out: "1,2 Mo". */
  readonly size?: string;
  /** An address the picture can be shown from. */
  readonly url?: string;
  /** How far the sending is, from 0 to 1; left out once the file is in. */
  readonly progress?: number;
  /** Why the sending failed. */
  readonly error?: string;
}

type AttachmentVariant = "grid" | "inline" | "list";
type AttachmentKind = "image" | "video" | "audio" | "code" | "archive" | "sheet" | "text" | "file";

interface AttachmentsLabels {
  /** What the list holds: "Attachments". */
  readonly list: string;
  readonly remove: (name: string) => string;
  /** A sending under way: "Envoi : 40 %". */
  readonly sending: (percent: number) => string;
  /** The figure alone, as it is written: "40 %". */
  readonly percent: (percent: number) => string;
}

const EXTENSIONS: Readonly<Record<string, AttachmentKind>> = {
  png: "image",
  jpg: "image",
  jpeg: "image",
  gif: "image",
  webp: "image",
  svg: "image",
  avif: "image",
  mp4: "video",
  mov: "video",
  webm: "video",
  mkv: "video",
  mp3: "audio",
  wav: "audio",
  ogg: "audio",
  flac: "audio",
  m4a: "audio",
  ts: "code",
  tsx: "code",
  js: "code",
  jsx: "code",
  vue: "code",
  rs: "code",
  py: "code",
  go: "code",
  cs: "code",
  css: "code",
  html: "code",
  json: "code",
  toml: "code",
  yaml: "code",
  yml: "code",
  sh: "code",
  zip: "archive",
  tar: "archive",
  gz: "archive",
  "7z": "archive",
  rar: "archive",
  csv: "sheet",
  xlsx: "sheet",
  xls: "sheet",
  ods: "sheet",
  txt: "text",
  md: "text",
  pdf: "text",
  doc: "text",
  docx: "text",
  odt: "text",
  rtf: "text",
};

const ICONS: Readonly<Record<AttachmentKind, typeof FileIcon>> = {
  image: ImageIcon,
  video: FilmIcon,
  audio: MusicIcon,
  code: FileCodeIcon,
  archive: FileArchiveIcon,
  sheet: FileSpreadsheetIcon,
  text: FileTextIcon,
  file: FileIcon,
};

const extensionOf = (name: string): string => {
  const dot = name.lastIndexOf(".");
  return dot > 0 ? name.slice(dot + 1).toLowerCase() : "";
};

/** What kind of file it is, from its media type, then from its extension. */
function attachmentKind(file: Pick<AttachmentData, "name" | "type">): AttachmentKind {
  const type = file.type ?? "";
  if (type.startsWith("image/")) return "image";
  if (type.startsWith("video/")) return "video";
  if (type.startsWith("audio/")) return "audio";
  return EXTENSIONS[extensionOf(file.name)] ?? (type.startsWith("text/") ? "text" : "file");
}

const percentOf = (progress: number): number => Math.round(Math.min(Math.max(progress, 0), 1) * 100);

function RemoveButton({
  label,
  onClick,
  className,
}: {
  readonly label: string;
  readonly onClick: () => void;
  readonly className?: string;
}) {
  return (
    <button
      type="button"
      aria-label={label}
      title={label}
      onClick={onClick}
      className={cn(
        "flex size-5 shrink-0 items-center justify-center rounded-full text-muted-foreground outline-none hover:bg-muted hover:text-foreground focus-visible:ring-3 focus-visible:ring-ring/50",
        className,
      )}
    >
      <XIcon aria-hidden className="size-3" />
    </button>
  );
}

function Attachment({
  file,
  variant,
  onRemove,
  labels,
}: {
  readonly file: AttachmentData;
  readonly variant: AttachmentVariant;
  readonly onRemove?: (id: string) => void;
  readonly labels: AttachmentsLabels;
}) {
  const kind = attachmentKind(file);
  const Icon = ICONS[kind];
  const sending = file.progress !== undefined && file.error === undefined;
  const failed = file.error !== undefined;
  const picture = kind === "image" && file.url !== undefined ? file.url : undefined;
  const remove =
    onRemove === undefined ? undefined : (
      <RemoveButton label={labels.remove(file.name)} onClick={() => onRemove(file.id)} />
    );
  const state = sending ? (
    <span className="sr-only" role="status">
      {labels.sending(percentOf(file.progress ?? 0))}
    </span>
  ) : null;

  if (variant === "inline") {
    return (
      <li
        data-slot="attachment"
        data-state={failed ? "error" : sending ? "sending" : "ready"}
        title={failed ? file.error : file.name}
        className={cn(
          "flex h-7 max-w-52 items-center gap-1.5 rounded-md border bg-card pr-1 pl-1.5 text-xs",
          failed && "border-destructive/50 text-[color-mix(in_oklch,var(--destructive),var(--foreground)_25%)]",
        )}
      >
        {sending ? (
          <ProgressRing value={percentOf(file.progress ?? 0)} size={14} className="shrink-0 text-primary" />
        ) : picture === undefined ? (
          <Icon aria-hidden className="size-3.5 shrink-0 text-muted-foreground" />
        ) : (
          <img src={picture} alt="" className="size-4 shrink-0 rounded-[3px] object-cover" />
        )}
        <span className="min-w-0 flex-1 truncate">{file.name}</span>
        {state}
        {remove ?? <span className="w-0.5" />}
      </li>
    );
  }

  if (variant === "list") {
    return (
      <li
        data-slot="attachment"
        data-state={failed ? "error" : sending ? "sending" : "ready"}
        className={cn(
          "grid grid-cols-[auto_minmax(0,1fr)_auto] items-center gap-x-3 rounded-lg border bg-card p-2 text-sm",
          failed && "border-destructive/50",
        )}
      >
        <span className="flex size-9 items-center justify-center overflow-hidden rounded-md bg-muted text-muted-foreground">
          {picture === undefined ? (
            <Icon aria-hidden className="size-4" />
          ) : (
            <img src={picture} alt="" className="size-full object-cover" />
          )}
        </span>
        <span className="grid grid-cols-[minmax(0,1fr)]">
          <span className="truncate font-medium">{file.name}</span>
          {failed ? (
            <span className="truncate text-xs text-[color-mix(in_oklch,var(--destructive),var(--foreground)_25%)]">
              {file.error}
            </span>
          ) : sending ? (
            <span aria-hidden className="mt-1.5 mb-1 h-1 overflow-hidden rounded-full bg-muted">
              <span
                style={{ width: `${percentOf(file.progress ?? 0)}%` }}
                className="block h-full rounded-full bg-primary transition-[width] duration-200 ease-out"
              />
            </span>
          ) : (
            <span className="truncate text-xs text-muted-foreground">
              {[extensionOf(file.name).toUpperCase(), file.size].filter(Boolean).join(" · ")}
            </span>
          )}
        </span>
        <span className="flex items-center gap-1.5">
          {sending && (
            <span aria-hidden className="text-xs text-muted-foreground tabular-nums">
              {labels.percent(percentOf(file.progress ?? 0))}
            </span>
          )}
          {state}
          {remove}
        </span>
      </li>
    );
  }

  return (
    <li
      data-slot="attachment"
      data-state={failed ? "error" : sending ? "sending" : "ready"}
      title={failed ? file.error : file.name}
      className="group/attachment relative grid w-20 grid-cols-[minmax(0,1fr)] gap-1"
    >
      <span
        className={cn(
          "relative flex size-20 flex-col items-center justify-center gap-1 overflow-hidden rounded-lg border bg-muted/60 text-muted-foreground",
          failed && "border-destructive/60",
        )}
      >
        {picture === undefined ? (
          <>
            <Icon aria-hidden className="size-5" />
            <span className="text-[0.65rem] font-medium tracking-wide uppercase">{extensionOf(file.name)}</span>
          </>
        ) : (
          <img src={picture} alt="" className="size-full object-cover" />
        )}
        {sending && (
          <span className="absolute inset-0 flex items-center justify-center bg-background/70 text-primary">
            <ProgressRing value={percentOf(file.progress ?? 0)} size={22} strokeWidth={2.5} />
          </span>
        )}
      </span>
      <span
        className={cn(
          "truncate text-center text-[0.7rem]",
          failed ? "text-[color-mix(in_oklch,var(--destructive),var(--foreground)_25%)]" : "text-muted-foreground",
        )}
      >
        {file.name}
      </span>
      {state}
      {onRemove !== undefined && (
        <RemoveButton
          label={labels.remove(file.name)}
          onClick={() => onRemove(file.id)}
          className="absolute -top-1.5 -right-1.5 border bg-background opacity-0 shadow-sm group-focus-within/attachment:opacity-100 group-hover/attachment:opacity-100 pointer-coarse:opacity-100"
        />
      )}
    </li>
  );
}

function Attachments({
  items,
  variant = "grid",
  onRemove,
  labels,
  className,
}: {
  readonly items: ReadonlyArray<AttachmentData>;
  /** Tiles with a preview, chips in a line, or rows with details. */
  readonly variant?: AttachmentVariant;
  /** Called with a file's id; without it, no remove button. */
  readonly onRemove?: (id: string) => void;
  readonly labels: AttachmentsLabels;
  readonly className?: string;
}) {
  if (items.length === 0) return null;
  return (
    <ul
      data-slot="attachments"
      data-variant={variant}
      aria-label={labels.list}
      className={cn(
        variant === "list" ? "grid grid-cols-[minmax(0,1fr)] gap-1.5" : "flex flex-wrap gap-2",
        variant === "grid" && "gap-3 pt-1.5",
        className,
      )}
    >
      {items.map((file) => (
        <Attachment
          key={file.id}
          file={file}
          variant={variant}
          labels={labels}
          {...(onRemove === undefined ? {} : { onRemove })}
        />
      ))}
    </ul>
  );
}

export {
  type AttachmentData,
  attachmentKind,
  type AttachmentKind,
  Attachments,
  type AttachmentsLabels,
  type AttachmentVariant,
};
