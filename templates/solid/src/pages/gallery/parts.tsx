// What the gallery's sections are laid out with.
import type { JSX } from "solid-js";

export function Section(props: { readonly title: string; readonly children: JSX.Element }) {
  return (
    // One column that may shrink under its content's width: in a narrow
    // window a wide example scrolls inside its own box, not the page.
    <section class="grid grid-cols-[minmax(0,1fr)] gap-3">
      <h2 class="text-base font-semibold">{props.title}</h2>
      <div class="grid grid-cols-[minmax(0,1fr)] gap-4 rounded-xl border bg-card p-4">
        {props.children}
      </div>
    </section>
  );
}

export function Row(props: { readonly children: JSX.Element }) {
  return <div class="flex flex-wrap items-center gap-2">{props.children}</div>;
}

/** A small caption over one example of a section. */
export function Caption(props: { readonly children: JSX.Element }) {
  return <p class="text-xs font-medium text-muted-foreground">{props.children}</p>;
}
