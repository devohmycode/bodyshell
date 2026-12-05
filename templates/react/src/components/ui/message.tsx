// A turn of a conversation: who it is from sets its side, a bubble or plain
// text holds what was said, with an avatar, a header and a footer around it.
// After the Message and Message Bubble of beUI (MIT), in CSS.
import { cva, type VariantProps } from "class-variance-authority";
import { cn } from "cn";

type MessageFrom = "user" | "assistant";

function Message({
  from,
  animateIn = false,
  className,
  ...props
}: React.ComponentProps<"div"> & {
  /** Whose turn it is: the user's stands at the end of the line. */
  readonly from: MessageFrom;
  /** Rises into place when it appears; for a turn that just arrived. */
  readonly animateIn?: boolean;
}) {
  return (
    <div
      data-slot="message"
      data-from={from}
      className={cn(
        "group/message flex w-full items-start gap-2.5 data-[from=user]:flex-row-reverse",
        animateIn && "animate-rise",
        className,
      )}
      {...props}
    />
  );
}

function MessageAvatar({ className, ...props }: React.ComponentProps<"div">) {
  return (
    <div data-slot="message-avatar" className={cn("mt-0.5 shrink-0", className)} {...props} />
  );
}

/** The column beside the avatar: header, what was said, footer. */
function MessageBody({ className, ...props }: React.ComponentProps<"div">) {
  return (
    <div
      data-slot="message-body"
      className={cn(
        "flex max-w-[85%] min-w-0 flex-col gap-1 group-data-[from=assistant]/message:flex-1 group-data-[from=user]/message:items-end",
        className,
      )}
      {...props}
    />
  );
}

function MessageHeader({ className, ...props }: React.ComponentProps<"div">) {
  return (
    <div
      data-slot="message-header"
      className={cn(
        "flex items-baseline gap-2 text-xs text-muted-foreground [&_strong]:font-medium [&_strong]:text-foreground",
        className,
      )}
      {...props}
    />
  );
}

const contentVariants = cva("max-w-full min-w-0 text-sm leading-6 wrap-anywhere", {
  variants: {
    variant: {
      /** Filled with the accent: the user's turn. */
      solid:
        "w-fit rounded-2xl bg-primary px-3.5 py-2 text-primary-foreground group-data-[from=assistant]/message:rounded-bl-md group-data-[from=user]/message:rounded-br-md",
      soft: "w-fit rounded-2xl bg-muted px-3.5 py-2 group-data-[from=assistant]/message:rounded-bl-md group-data-[from=user]/message:rounded-br-md",
      outline:
        "w-fit rounded-2xl border px-3.5 py-2 group-data-[from=assistant]/message:rounded-bl-md group-data-[from=user]/message:rounded-br-md",
      /** No surface: a long answer reads as the page's text. */
      plain: "grid grid-cols-[minmax(0,1fr)] gap-3 py-0.5",
      destructive:
        "w-fit rounded-2xl bg-destructive/10 px-3.5 py-2 text-[color-mix(in_oklch,var(--destructive),var(--foreground)_25%)] group-data-[from=assistant]/message:rounded-bl-md group-data-[from=user]/message:rounded-br-md dark:bg-destructive/20",
    },
  },
  defaultVariants: { variant: "soft" },
});

function MessageContent({
  className,
  variant,
  ...props
}: React.ComponentProps<"div"> & VariantProps<typeof contentVariants>) {
  return (
    <div
      data-slot="message-content"
      className={cn(contentVariants({ variant }), className)}
      {...props}
    />
  );
}

function MessageFooter({ className, ...props }: React.ComponentProps<"div">) {
  return (
    <div
      data-slot="message-footer"
      className={cn("flex items-center gap-1 text-xs text-muted-foreground", className)}
      {...props}
    />
  );
}

/** Three dots that breathe while the other side writes. */
function MessageTyping({
  labels,
  className,
}: {
  readonly labels: { readonly typing: string };
  readonly className?: string;
}) {
  return (
    <span
      data-slot="message-typing"
      role="status"
      aria-label={labels.typing}
      className={cn("inline-flex h-6 items-center gap-1", className)}
    >
      {[0, 1, 2].map((dot) => (
        <span
          key={dot}
          aria-hidden
          style={{ animationDelay: `${dot * 140}ms` }}
          className="size-1.5 animate-typing rounded-full bg-current"
        />
      ))}
    </span>
  );
}

export {
  Message,
  MessageAvatar,
  MessageBody,
  MessageContent,
  type MessageFrom,
  MessageFooter,
  MessageHeader,
  MessageTyping,
};
