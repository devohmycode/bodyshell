// What a list, a search or a page says while it has nothing to show: a sign,
// a title, a line and what to do next. After the Empty State of affectUI
// (MIT).
import { cn } from "cn";
import { type JSX, splitProps } from "solid-js";

function Empty(props: JSX.HTMLAttributes<HTMLDivElement>) {
  const [local, others] = splitProps(props, ["class"]);
  return (
    <div
      data-slot="empty"
      class={cn(
        "flex flex-col items-center justify-center gap-3 rounded-xl border border-dashed px-6 py-10 text-center text-balance",
        local.class,
      )}
      {...others}
    />
  );
}

function EmptyIcon(props: JSX.HTMLAttributes<HTMLDivElement>) {
  const [local, others] = splitProps(props, ["class"]);
  return (
    <div
      data-slot="empty-icon"
      aria-hidden="true"
      class={cn(
        "grid size-10 place-items-center rounded-lg bg-muted text-muted-foreground [&_svg:not([class*='size-'])]:size-5",
        local.class,
      )}
      {...others}
    />
  );
}

function EmptyTitle(props: JSX.HTMLAttributes<HTMLHeadingElement>) {
  const [local, others] = splitProps(props, ["class"]);
  return <h3 data-slot="empty-title" class={cn("text-sm font-medium", local.class)} {...others} />;
}

function EmptyDescription(props: JSX.HTMLAttributes<HTMLParagraphElement>) {
  const [local, others] = splitProps(props, ["class"]);
  return (
    <p
      data-slot="empty-description"
      class={cn("max-w-sm text-sm text-muted-foreground", local.class)}
      {...others}
    />
  );
}

function EmptyActions(props: JSX.HTMLAttributes<HTMLDivElement>) {
  const [local, others] = splitProps(props, ["class"]);
  return (
    <div
      data-slot="empty-actions"
      class={cn("mt-1 flex flex-wrap items-center justify-center gap-2", local.class)}
      {...others}
    />
  );
}

export { Empty, EmptyActions, EmptyDescription, EmptyIcon, EmptyTitle };
