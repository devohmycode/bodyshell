// A label that changes as the liquid-glass kit's GlassSwap does: text comes in letter by letter, an icon
// rises in as one piece. Each letter comes out of a blur and the dark, an icon out of a soft blur. Nothing
// plays for what is there from the start; under reduced motion the new label fades in.
import { cn } from "cn";
import { type ReactNode, useLayoutEffect, useRef } from "react";

import { enterLabel, type SwapTempo } from "./lib/glass/motion.ts";

function GlassSwap({
  children,
  swapKey,
  tempo = "default",
  whole = false,
  className,
}: {
  /** The label: text comes in letter by letter, anything else as one piece. */
  readonly children: ReactNode;
  /** What tells one label from the next when it is not text (an icon's name). */
  readonly swapKey?: string;
  readonly tempo?: SwapTempo;
  /** Text rises in as one piece too, as an icon does. */
  readonly whole?: boolean;
  readonly className?: string;
}) {
  const plain = typeof children === "string" || typeof children === "number" ? String(children) : null;
  const text = whole ? null : plain;
  const key = swapKey ?? plain ?? "";
  const element = useRef<HTMLSpanElement>(null);
  const shown = useRef<string | null>(null);

  useLayoutEffect(() => {
    const before = shown.current;
    shown.current = key;
    if (before !== null && before !== key && element.current !== null) enterLabel(element.current, tempo);
  }, [key, tempo]);

  return (
    <span key={key} ref={element} data-slot="glass-swap" className={cn("inline-flex items-center", className)}>
      {text === null ? (
        children
      ) : (
        <>
          <span aria-hidden="true">
            {Array.from(text).map((letter, index) => (
              <span key={index} data-glass-letter="" className="inline-block whitespace-pre">
                {letter}
              </span>
            ))}
          </span>
          <span className="sr-only">{text}</span>
        </>
      )}
    </span>
  );
}

export { GlassSwap };
