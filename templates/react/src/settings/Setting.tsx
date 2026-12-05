// One setting: its label beside its control, and a hint under the control.
import type { ReactNode } from "react";

export function Setting({
  id,
  label,
  hint,
  children,
}: {
  /** The control's id, which the label names. */
  readonly id: string;
  readonly label: ReactNode;
  readonly hint?: ReactNode;
  readonly children: ReactNode;
}) {
  return (
    <div className="grid gap-1.5 sm:grid-cols-[12rem_1fr] sm:items-start sm:gap-4">
      <label htmlFor={id} className="pt-1.5 text-sm font-medium">
        {label}
      </label>
      <div className="grid gap-1">
        {children}
        {hint === undefined ? null : <p className="text-xs text-muted-foreground">{hint}</p>}
      </div>
    </div>
  );
}
