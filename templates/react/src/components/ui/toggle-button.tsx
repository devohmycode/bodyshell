// A button that stays pressed: it holds a label or an icon, and its look
// shows whether it is on or off, by a ring as well as a tint. After the
// ToggleButton of the Bodyshell Vue template, on Base UI.
import { Toggle } from "@base-ui/react/toggle";
import { cn } from "cn";
import type { ReactNode } from "react";

const SIZES = {
  sm: "h-7 gap-1.5 px-2.5 text-[0.8rem]",
  md: "h-8 gap-2 px-3 text-sm",
  icon: "size-8",
} as const;

function ToggleButton({
  pressed,
  onPressedChange,
  label,
  size = "md",
  disabled = false,
  className,
  children,
}: {
  readonly pressed: boolean;
  readonly onPressedChange: (pressed: boolean) => void;
  /** Names the button when it holds an icon alone. */
  readonly label?: string;
  readonly size?: keyof typeof SIZES;
  readonly disabled?: boolean;
  readonly className?: string;
  readonly children: ReactNode;
}) {
  return (
    <Toggle
      data-slot="toggle-button"
      pressed={pressed}
      onPressedChange={(next) => onPressedChange(next)}
      disabled={disabled}
      {...(label === undefined ? {} : { "aria-label": label })}
      className={cn(
        "inline-flex shrink-0 items-center justify-center rounded-lg border border-border bg-background font-medium whitespace-nowrap transition-colors outline-none hover:bg-muted focus-visible:ring-3 focus-visible:ring-ring/50 disabled:pointer-events-none disabled:opacity-50 data-pressed:border-primary data-pressed:bg-primary/15 data-pressed:shadow-[inset_0_0_0_1px_var(--primary)] dark:bg-foreground/4 [&_svg]:pointer-events-none [&_svg]:shrink-0 [&_svg:not([class*='size-'])]:size-4",
        SIZES[size],
        className,
      )}
    >
      {children}
    </Toggle>
  );
}

export { ToggleButton };
