// The card a screen is built from: a header with a title, a quiet line and
// an action, the content and a footer. After the Card of affectUI (MIT) and
// of shadcn/ui.
import { cn } from "cn";
import { type JSX, splitProps } from "solid-js";

function Card(props: JSX.HTMLAttributes<HTMLDivElement>) {
  const [local, others] = splitProps(props, ["class"]);
  return (
    <div
      data-slot="card"
      class={cn(
        "group/card flex flex-col gap-4 overflow-hidden rounded-xl bg-card py-4 text-sm text-card-foreground ring-1 ring-foreground/10",
        local.class,
      )}
      {...others}
    />
  );
}

function CardHeader(props: JSX.HTMLAttributes<HTMLDivElement>) {
  const [local, others] = splitProps(props, ["class"]);
  return (
    <div
      data-slot="card-header"
      class={cn(
        "grid auto-rows-min items-start gap-1 px-4 has-data-[slot=card-action]:grid-cols-[1fr_auto]",
        local.class,
      )}
      {...others}
    />
  );
}

function CardTitle(props: JSX.HTMLAttributes<HTMLHeadingElement>) {
  const [local, others] = splitProps(props, ["class"]);
  return (
    <h3
      data-slot="card-title"
      class={cn("text-base leading-snug font-medium", local.class)}
      {...others}
    />
  );
}

function CardDescription(props: JSX.HTMLAttributes<HTMLParagraphElement>) {
  const [local, others] = splitProps(props, ["class"]);
  return (
    <p
      data-slot="card-description"
      class={cn("text-sm text-muted-foreground", local.class)}
      {...others}
    />
  );
}

/** Stands at the header's end, beside the title and its line. */
function CardAction(props: JSX.HTMLAttributes<HTMLDivElement>) {
  const [local, others] = splitProps(props, ["class"]);
  return (
    <div
      data-slot="card-action"
      class={cn("col-start-2 row-span-2 row-start-1 self-start justify-self-end", local.class)}
      {...others}
    />
  );
}

function CardContent(props: JSX.HTMLAttributes<HTMLDivElement>) {
  const [local, others] = splitProps(props, ["class"]);
  return <div data-slot="card-content" class={cn("px-4", local.class)} {...others} />;
}

function CardFooter(props: JSX.HTMLAttributes<HTMLDivElement>) {
  const [local, others] = splitProps(props, ["class"]);
  return (
    <div
      data-slot="card-footer"
      class={cn("-mb-4 flex items-center gap-2 border-t bg-muted/40 px-4 pt-4 pb-4", local.class)}
      {...others}
    />
  );
}

export { Card, CardAction, CardContent, CardDescription, CardFooter, CardHeader, CardTitle };
