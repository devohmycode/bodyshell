// A key of the keyboard, as a list's foot or a line names it; hidden on a
// small screen, which has no keyboard to speak of. And the sign that stands
// for a name where there is no mark for it: its initial, in a small box.
import { cn } from "cn";
import type { ReactNode } from "react";

function Kbd({
  children,
  className,
}: {
  readonly children: ReactNode;
  readonly className?: string;
}) {
  return (
    <kbd
      className={cn(
        "rounded border bg-muted px-1 font-sans text-[0.65rem] leading-4 max-sm:hidden",
        className,
      )}
    >
      {children}
    </kbd>
  );
}

/** A name's initial in a small box, drawn for the eye: the name is written beside it. */
function Glyph({ text, dim = false }: { readonly text: string; readonly dim?: boolean }) {
  return (
    <span
      aria-hidden
      className={cn(
        "grid size-5 shrink-0 place-items-center rounded-md border bg-muted text-[0.7rem] leading-none font-semibold",
        dim && "opacity-55",
      )}
    >
      {text}
    </span>
  );
}

export { Glyph, Kbd };
