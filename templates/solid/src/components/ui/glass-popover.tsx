// A popover of liquid glass on a GlassStage: its button lets go of its label and its glass grows up into the
// popover, then folds back. A button marked `data-glass-close` inside it closes it (its own click does the
// rest); so do Escape, Tab out of it and a press outside. Values from the liquid-glass kit (glass-popup.tsx,
// its MORPH).
import { cn } from "cn";
import { createUniqueId, type JSX, onCleanup, onMount, Show } from "solid-js";

import { useGlassStage } from "./glass-stage.tsx";
import { MorphPopup } from "./lib/glass/popup.ts";

function GlassPopover(props: {
  /** What the glass button shows: an icon and its label (a GlassSwap comes back letter by letter). */
  readonly trigger: JSX.Element;
  /** The button's accessible name, when what it shows is not text. */
  readonly triggerLabel?: string | undefined;
  readonly title: JSX.Element;
  readonly description?: JSX.Element;
  /** The popover's content: mark the buttons that close it `data-glass-close`. */
  readonly children?: JSX.Element;
  readonly onOpenChange?: ((open: boolean) => void) | undefined;
  readonly class?: string | undefined;
}) {
  const stage = useGlassStage();
  let root!: HTMLDivElement;
  let trigger!: HTMLButtonElement;
  let wrap!: HTMLSpanElement;
  let shadow!: HTMLSpanElement;
  let panel!: HTMLDivElement;
  let list!: HTMLDivElement;
  const id = createUniqueId();

  onMount(() => {
    const made = new MorphPopup(stage, { root, trigger, wrap, panel, list, shadow }, -1, 26);
    made.onOpenChange = (open) => props.onOpenChange?.(open);
    const remove = stage.add(made);
    onCleanup(() => {
      remove();
      made.dispose();
    });
  });

  return (
    <div
      ref={root}
      data-slot="glass-popover"
      data-glass-skip=""
      class={cn("relative z-2 flex flex-col items-center", props.class)}
    >
      <span ref={wrap} class="block">
        <button
          ref={trigger}
          type="button"
          aria-haspopup="dialog"
          aria-expanded="false"
          aria-controls={`${id}-panel`}
          aria-label={props.triggerLabel}
          class="inline-flex h-12 origin-center cursor-pointer touch-none items-center justify-center gap-2 rounded-full border-0 bg-transparent px-5 text-[15px] leading-none font-medium whitespace-nowrap text-foreground outline-none focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring data-away:*:opacity-0 in-data-[glass=css]:bg-background/60 in-data-[glass=css]:ring-1 in-data-[glass=css]:ring-foreground/10 in-data-[glass=wait]:bg-background/60 [&_svg]:size-4 [&_svg]:shrink-0"
        >
          {props.trigger}
        </button>
      </span>
      <span
        ref={shadow}
        aria-hidden="true"
        class="pointer-events-none absolute top-0 left-0 opacity-0 shadow-[0_20px_48px_rgb(0_0_0/0.105),0_3px_10px_rgb(0_0_0/0.045)]"
      />
      <div
        ref={panel}
        id={`${id}-panel`}
        role="dialog"
        aria-labelledby={`${id}-title`}
        aria-describedby={props.description === undefined ? undefined : `${id}-description`}
        hidden
        class="absolute top-1/2 left-1/2 z-2 w-72 max-w-[calc(100vw-16px)] -translate-x-1/2 -translate-y-1/2 text-foreground in-data-[glass=css]:rounded-3xl in-data-[glass=css]:border in-data-[glass=css]:bg-background/85 in-data-[glass=css]:backdrop-blur-lg"
      >
        <div ref={list} class="flex origin-center flex-col gap-3 p-4">
          <h2
            id={`${id}-title`}
            class="px-1 text-base leading-[1.3] font-semibold tracking-[-.01em]"
          >
            {props.title}
          </h2>
          <Show when={props.description !== undefined}>
            <p
              id={`${id}-description`}
              class="-mt-2 px-1 text-sm leading-relaxed text-muted-foreground"
            >
              {props.description}
            </p>
          </Show>
          {props.children}
        </div>
      </div>
    </div>
  );
}

export { GlassPopover };
