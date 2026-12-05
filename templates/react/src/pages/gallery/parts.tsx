// What the gallery's sections are laid out with.
import type { ReactNode } from "react";

export function Section({
  title,
  children,
}: {
  readonly title: string;
  readonly children: ReactNode;
}) {
  return (
    // One column that may shrink under its content's width: in a narrow
    // window a wide example scrolls inside its own box, not the page.
    <section className="grid grid-cols-[minmax(0,1fr)] gap-3">
      <h2 className="text-base font-semibold">{title}</h2>
      <div className="grid grid-cols-[minmax(0,1fr)] gap-4 rounded-xl border bg-card p-4">{children}</div>
    </section>
  );
}

export function Row({ children }: { readonly children: ReactNode }) {
  return <div className="flex flex-wrap items-center gap-2">{children}</div>;
}

/** A small caption over one example of a section. */
export function Caption({ children }: { readonly children: ReactNode }) {
  return <p className="text-xs font-medium text-muted-foreground">{children}</p>;
}
