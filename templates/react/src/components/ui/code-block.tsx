// Code to read and to copy: a header with the file's name or the language
// and a copy button, line numbers, lines picked out, long lines that scroll
// inside, and a small built-in colorizer. While the code streams, the
// header says so. After the Code Block of affectUI and of beUI (MIT).
import { cn } from "cn";
import { CheckIcon, CopyIcon, FileCodeIcon } from "lucide-react";
import { useMemo } from "react";

import { Button } from "./button.tsx";
import { useCopied } from "./lib/clipboard.ts";
import { type TokenKind, tokenize } from "./lib/highlight.ts";
import { ShimmerText } from "./thinking-loader.tsx";

const TOKEN_CLASSES: Readonly<Record<TokenKind, string | undefined>> = {
  plain: undefined,
  comment: "text-muted-foreground italic",
  string: "text-[color-mix(in_oklch,var(--success),var(--foreground)_35%)]",
  number: "text-[color-mix(in_oklch,var(--warning),var(--foreground)_45%)]",
  keyword: "font-medium text-primary dark:text-[color-mix(in_oklch,var(--primary),var(--foreground)_45%)]",
  property: "text-[color-mix(in_oklch,var(--chart-2),var(--foreground)_40%)]",
};

function CodeBlock({
  code,
  language = "text",
  filename,
  showLineNumbers = true,
  highlightLines = [],
  maxHeight = 320,
  wrap = false,
  status = "complete",
  labels,
  className,
}: {
  readonly code: string;
  /** Picks the colours: ts, tsx, js, json, css, bash, python, yaml, toml. */
  readonly language?: string;
  /** Shown in the header in place of the language. */
  readonly filename?: string;
  readonly showLineNumbers?: boolean;
  /** Lines to pick out, counted from 1. */
  readonly highlightLines?: ReadonlyArray<number>;
  /** Height, in pixels, from which the code scrolls. */
  readonly maxHeight?: number;
  /** Breaks long lines instead of scrolling sideways. */
  readonly wrap?: boolean;
  readonly status?: "complete" | "streaming";
  readonly labels: {
    readonly copy: string;
    readonly copied: string;
    /** What the header says while the code streams. */
    readonly writing: string;
  };
  readonly className?: string;
}) {
  const [copied, copy] = useCopied();
  const lines = useMemo(() => tokenize(code, language), [code, language]);
  const picked = useMemo(() => new Set(highlightLines), [highlightLines]);
  const name = filename ?? language;

  return (
    <figure
      data-slot="code-block"
      data-status={status}
      className={cn("overflow-hidden rounded-xl border bg-card text-sm", className)}
    >
      <figcaption className="flex h-9 items-center gap-2 border-b bg-muted/40 pr-1.5 pl-3">
        <FileCodeIcon aria-hidden className="size-3.5 shrink-0 text-muted-foreground" />
        <span className="min-w-0 flex-1 truncate font-mono text-xs">{name}</span>
        {status === "streaming" && (
          <span role="status" className="shrink-0 text-xs">
            <ShimmerText>{labels.writing}</ShimmerText>
          </span>
        )}
        <Button
          variant="ghost"
          size="icon-xs"
          aria-label={copied ? labels.copied : labels.copy}
          title={copied ? labels.copied : labels.copy}
          onClick={() => copy(code)}
          className="text-muted-foreground"
        >
          {copied ? <CheckIcon className="text-success" /> : <CopyIcon />}
        </Button>
        <span role="status" className="sr-only">
          {copied ? labels.copied : ""}
        </span>
      </figcaption>
      <pre
        // A box that scrolls must take the keyboard's focus to be scrolled by it.
        tabIndex={0}
        aria-label={name}
        aria-busy={status === "streaming"}
        style={{ maxHeight }}
        className="overflow-auto py-2.5 font-mono text-xs leading-5 outline-none focus-visible:ring-3 focus-visible:ring-ring/50 focus-visible:ring-inset"
      >
        <code className={cn("grid min-w-full", !wrap && "w-max")}>
          {lines.map((line, index) => (
            <span
              key={index}
              data-highlighted={picked.has(index + 1) || undefined}
              className="flex px-3 data-highlighted:bg-primary/10 data-highlighted:shadow-[inset_2px_0_0_var(--primary)]"
            >
              {showLineNumbers && (
                <span
                  aria-hidden
                  className="w-7 shrink-0 pr-3 text-right text-muted-foreground/70 tabular-nums select-none"
                >
                  {index + 1}
                </span>
              )}
              <span className={cn("min-w-0 flex-1", wrap ? "break-words whitespace-pre-wrap" : "whitespace-pre")}>
                {line.length === 0
                  ? "\n"
                  : line.map((token, at) => (
                      <span key={at} className={TOKEN_CLASSES[token.kind]}>
                        {token.text}
                      </span>
                    ))}
              </span>
            </span>
          ))}
        </code>
      </pre>
    </figure>
  );
}

export { CodeBlock };
