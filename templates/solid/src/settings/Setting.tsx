// One setting: its label beside its control, and a hint under the control.
import { type JSX, Show } from "solid-js";

export function Setting(props: {
  /** The control's id, which the label names. */
  readonly id: string;
  readonly label: JSX.Element;
  readonly hint?: JSX.Element;
  readonly children: JSX.Element;
}) {
  return (
    <div class="grid gap-1.5 sm:grid-cols-[12rem_1fr] sm:items-start sm:gap-4">
      <label for={props.id} class="pt-1.5 text-sm font-medium">
        {props.label}
      </label>
      <div class="grid gap-1">
        {props.children}
        <Show when={props.hint !== undefined}>
          <p class="text-xs text-muted-foreground">{props.hint}</p>
        </Show>
      </div>
    </div>
  );
}
