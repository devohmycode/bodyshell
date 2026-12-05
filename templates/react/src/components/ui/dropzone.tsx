// An area to drop files on, which also opens the file picker with a click,
// Enter or Space. It lights up while files are dragged over it and hands
// every file to `onFiles`: a queue of uploads (lib/uploads.ts) says which it
// refuses and why, and upload-list.tsx shows them.
import { cn } from "cn";
import { UploadIcon } from "lucide-react";
import { type DragEvent, type ReactNode, useRef, useState } from "react";

export interface DropzoneLabels {
  /** What to do: "Drop files here, or choose them". */
  readonly prompt: string;
  /** While files are over the area: "Release to add the files". */
  readonly release: string;
}

function Dropzone({
  onFiles,
  accept,
  multiple = true,
  disabled = false,
  hint,
  labels,
  className,
}: {
  readonly onFiles: (files: File[]) => void;
  /** What the file picker offers, as the `accept` of a file input: ".pdf", "image/*". Dropped files all come. */
  readonly accept?: ReadonlyArray<string>;
  /** Several files at once; without it, the first one alone. */
  readonly multiple?: boolean;
  readonly disabled?: boolean;
  /** What is taken, in words: "Images or PDF, up to 2 MB each". */
  readonly hint?: ReactNode;
  readonly labels: DropzoneLabels;
  readonly className?: string;
}) {
  const input = useRef<HTMLInputElement>(null);
  // The pointer enters a child of the area before it leaves the area itself: count both.
  const depth = useRef(0);
  const [over, setOver] = useState(false);
  /** A drag the area answers: one that carries files, while it is enabled. */
  const taken = (event: DragEvent) => !disabled && event.dataTransfer.types.includes("Files");
  const take = (list: FileList | null) => {
    const files = [...(list ?? [])];
    if (files.length > 0) onFiles(multiple ? files : files.slice(0, 1));
  };
  return (
    <div
      role="button"
      tabIndex={disabled ? -1 : 0}
      aria-disabled={disabled ? true : undefined}
      data-slot="dropzone"
      data-over={over ? "" : undefined}
      onClick={() => {
        if (!disabled) input.current?.click();
      }}
      onKeyDown={(event) => {
        if (disabled || (event.key !== "Enter" && event.key !== " ")) return;
        event.preventDefault();
        input.current?.click();
      }}
      onDragEnter={(event) => {
        if (!taken(event)) return;
        event.preventDefault();
        depth.current += 1;
        setOver(true);
      }}
      onDragOver={(event) => {
        if (!taken(event)) return;
        event.preventDefault();
        event.dataTransfer.dropEffect = "copy";
      }}
      onDragLeave={(event) => {
        if (!taken(event)) return;
        depth.current = Math.max(0, depth.current - 1);
        if (depth.current === 0) setOver(false);
      }}
      onDrop={(event) => {
        if (!taken(event)) return;
        event.preventDefault();
        depth.current = 0;
        setOver(false);
        take(event.dataTransfer.files);
      }}
      className={cn(
        "flex cursor-pointer flex-col items-center justify-center gap-1.5 rounded-lg border border-dashed px-4 py-6 text-center text-sm outline-none transition-colors hover:bg-muted/50 focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/50 data-over:border-primary data-over:bg-primary/5 aria-disabled:cursor-not-allowed aria-disabled:opacity-50 aria-disabled:hover:bg-transparent",
        className,
      )}
    >
      <UploadIcon aria-hidden className="size-5 text-muted-foreground" />
      <span className="font-medium">{over ? labels.release : labels.prompt}</span>
      {hint === undefined ? null : <span className="text-xs text-muted-foreground">{hint}</span>}
      <input
        ref={input}
        type="file"
        hidden
        tabIndex={-1}
        multiple={multiple}
        disabled={disabled}
        accept={accept?.join(",")}
        // The click the area gives the picker must not come back to the area.
        onClick={(event) => event.stopPropagation()}
        onChange={(event) => {
          take(event.currentTarget.files);
          // The same file can be chosen again.
          event.currentTarget.value = "";
        }}
      />
    </div>
  );
}

export { Dropzone };
