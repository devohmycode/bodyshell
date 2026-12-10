// A label that changes as the liquid-glass kit's GlassSwap does: text comes in letter by letter, an icon
// rises in as one piece. Each letter comes out of a blur and the dark, an icon out of a soft blur. Nothing
// plays for what is there from the start; under reduced motion the new label fades in.
import { cn } from "cn";
import { children, createMemo, For, Index, type JSX, onMount, Show, untrack } from "solid-js";

import { useGlassConfig } from "./glass-stage.tsx";
import { enterLabel, type SwapTempo } from "./lib/glass/motion.ts";

function GlassSwap(props: {
  /** The label: text comes in letter by letter, anything else as one piece. */
  readonly children: JSX.Element;
  /** What tells one label from the next when it is not text (an icon's name). */
  readonly swapKey?: string | undefined;
  /** The tempo of the change: the GlassConfig's around, else default; quick plays it in 250 ms. */
  readonly tempo?: SwapTempo | undefined;
  /** Text rises in as one piece too, as an icon does. */
  readonly whole?: boolean | undefined;
  readonly class?: string | undefined;
}) {
  const content = children(() => props.children);
  const plain = createMemo(() => {
    const value = content();
    return typeof value === "string" || typeof value === "number" ? String(value) : null;
  });
  const text = () => (props.whole ? null : plain());
  const key = createMemo(() => props.swapKey ?? plain() ?? "");
  const config = useGlassConfig();
  let shown: string | null = null;

  // Each key makes an element of its own, which plays its entrance once it is on the page.
  return (
    <For each={[key()]}>
      {(current) => {
        let element!: HTMLSpanElement;
        onMount(() => {
          const before = shown;
          shown = current;
          if (before !== null && before !== current)
            enterLabel(
              element,
              untrack(() => props.tempo ?? config.tempo ?? "default"),
            );
        });
        return (
          <span
            ref={element}
            data-slot="glass-swap"
            class={cn("inline-flex items-center", props.class)}
          >
            <Show when={text()} fallback={content()}>
              {(letters) => (
                <>
                  <span aria-hidden="true">
                    <Index each={Array.from(letters())}>
                      {(letter) => (
                        <span data-glass-letter="" class="inline-block whitespace-pre">
                          {letter()}
                        </span>
                      )}
                    </Index>
                  </span>
                  <span class="sr-only">{letters()}</span>
                </>
              )}
            </Show>
          </span>
        );
      }}
    </For>
  );
}

export { GlassSwap };
