// A dropdown menu of liquid glass on a GlassStage: the menu grows over its button from the button's own glass.
// The press throws the button down; the menu comes down from above and settles, and folds back into the button
// when it closes. From the keys it opens and closes at once: arrows, Home, End, a letter, Enter or Space to choose,
// Escape to close. Values from the liquid-glass kit (glass-popup.tsx, its MORPH).
import { cn } from "cn";
import { type ReactNode, useEffect, useId, useRef } from "react";

import { useGlassStage } from "./glass-stage.tsx";
import { MorphPopup } from "./lib/glass/popup.ts";

/** One entry of a glass menu: an item, or a line between items. */
export type GlassMenuItem =
  | {
      readonly label: ReactNode;
      readonly icon?: ReactNode;
      /** Shown in the destructive colour. */
      readonly danger?: boolean;
      readonly disabled?: boolean;
      readonly onSelect?: () => void;
    }
  | "separator";

function GlassDropdownMenu({
  trigger,
  triggerLabel,
  label,
  items,
  onOpenChange,
  className,
}: {
  /** What the glass button shows: its label (a GlassSwap comes back letter by letter) and an icon. */
  readonly trigger: ReactNode;
  /** The button's accessible name, when what it shows is not text. */
  readonly triggerLabel?: string;
  /** The menu's accessible name. */
  readonly label: string;
  readonly items: readonly GlassMenuItem[];
  readonly onOpenChange?: (open: boolean) => void;
  readonly className?: string;
}) {
  const stage = useGlassStage();
  const root = useRef<HTMLDivElement>(null);
  const triggerRef = useRef<HTMLButtonElement>(null);
  const wrap = useRef<HTMLSpanElement>(null);
  const shadow = useRef<HTMLSpanElement>(null);
  const panel = useRef<HTMLDivElement>(null);
  const list = useRef<HTMLDivElement>(null);
  const latest = useRef(onOpenChange);
  latest.current = onOpenChange;
  const id = useId();

  useEffect(() => {
    if (!root.current || !triggerRef.current || !wrap.current || !panel.current || !list.current) return;
    const elements = {
      root: root.current,
      trigger: triggerRef.current,
      wrap: wrap.current,
      panel: panel.current,
      list: list.current,
      shadow: shadow.current,
    };
    const made = new MorphPopup(stage, elements, 1, 24);
    made.onOpenChange = (open) => latest.current?.(open);
    const remove = stage.add(made);
    return () => {
      remove();
      made.dispose();
    };
  }, [stage]);

  return (
    <div
      ref={root}
      data-slot="glass-dropdown-menu"
      data-glass-skip=""
      className={cn("relative z-2 flex flex-col items-center", className)}
    >
      <span ref={wrap} className="block">
        <button
          ref={triggerRef}
          type="button"
          aria-haspopup="menu"
          aria-expanded="false"
          aria-controls={`${id}-menu`}
          aria-label={triggerLabel}
          className="inline-flex h-12 origin-center cursor-pointer touch-none items-center justify-center gap-2 rounded-full border-0 bg-transparent px-6 text-[15px] leading-none font-medium whitespace-nowrap text-foreground outline-none focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring data-away:*:opacity-0 in-data-[glass=css]:bg-background/60 in-data-[glass=css]:ring-1 in-data-[glass=css]:ring-foreground/10 in-data-[glass=wait]:bg-background/60 [&_svg]:size-4 [&_svg]:shrink-0"
        >
          {trigger}
        </button>
      </span>
      <span
        ref={shadow}
        aria-hidden="true"
        className="pointer-events-none absolute top-0 left-0 opacity-0 shadow-[0_20px_48px_rgb(0_0_0/0.105),0_3px_10px_rgb(0_0_0/0.045)]"
      />
      <div
        ref={panel}
        id={`${id}-menu`}
        hidden
        className="absolute top-1/2 left-1/2 z-2 min-w-44 -translate-x-1/2 -translate-y-1/2 text-[15px] leading-tight font-medium text-foreground in-data-[glass=css]:rounded-3xl in-data-[glass=css]:border in-data-[glass=css]:bg-background/85 in-data-[glass=css]:backdrop-blur-lg"
      >
        <div ref={list} role="menu" aria-label={label} className="flex origin-center flex-col p-1.5">
          {items.map((item, index) =>
            item === "separator" ? (
              <div key={index} role="separator" className="mx-3.5 my-1 h-px bg-foreground/15" />
            ) : (
              <div
                key={index}
                role="menuitem"
                tabIndex={-1}
                aria-disabled={item.disabled ? true : undefined}
                onClick={item.disabled ? undefined : item.onSelect}
                className={cn(
                  "flex h-10 cursor-pointer items-center gap-2.5 rounded-2xl px-3.5 whitespace-nowrap outline-none focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring aria-disabled:cursor-default aria-disabled:opacity-40 data-highlighted:bg-foreground/10 [&_svg]:size-4 [&_svg]:shrink-0",
                  item.danger && "text-destructive",
                )}
              >
                {item.icon}
                {item.label}
              </div>
            ),
          )}
        </div>
      </div>
    </div>
  );
}

export { GlassDropdownMenu };
