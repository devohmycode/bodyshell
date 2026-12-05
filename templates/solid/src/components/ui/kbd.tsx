// A key of the keyboard, as a list's foot or a line names it; hidden on a
// small screen, which has no keyboard to speak of. And the sign that stands
// for a name where there is no mark for it: its initial, in a small box.
import { cn } from "cn";
import type { JSX } from "solid-js";

function Kbd(props: { readonly children: JSX.Element; readonly class?: string }) {
  return (
    <kbd
      class={cn(
        "rounded border bg-muted px-1 font-sans text-[0.65rem] leading-4 max-sm:hidden",
        props.class,
      )}
    >
      {props.children}
    </kbd>
  );
}

/** A name's initial in a small box, drawn for the eye: the name is written beside it. */
function Glyph(props: { readonly text: string; readonly dim?: boolean }) {
  return (
    <span
      aria-hidden="true"
      class={cn(
        "grid size-5 shrink-0 place-items-center rounded-md border bg-muted text-[0.7rem] leading-none font-semibold",
        props.dim === true && "opacity-55",
      )}
    >
      {props.text}
    </span>
  );
}

export { Glyph, Kbd };
