// One choice among a few, all in sight: a label over radio buttons, each
// with a line under it if need be, in a column or in a row, then a hint and
// what is wrong with the answer. On Kobalte's RadioGroup: the group is one
// stop for Tab, the arrow keys move and choose, a click on a label too.
import type { PolymorphicProps } from "@kobalte/core/polymorphic";
import * as RadioGroupPrimitive from "@kobalte/core/radio-group";
import { cn } from "cn";
import { For, Show, splitProps, type ValidComponent } from "solid-js";

export interface RadioOption {
  readonly value: string;
  readonly label: string;
  readonly description?: string | undefined;
  readonly disabled?: boolean | undefined;
}

type RadioGroupProps<T extends ValidComponent = "div"> =
  RadioGroupPrimitive.RadioGroupRootProps<T> & {
    /** Names the group, over its buttons. */
    readonly label: string;
    readonly options: ReadonlyArray<RadioOption>;
    /** A hint under the buttons. */
    readonly description?: string | undefined;
    /** What is wrong with the answer, in the reader's language. */
    readonly error?: string | undefined;
    readonly class?: string | undefined;
  };

/** Radio buttons: `value` is the chosen option's, `onChange` gives the new one. */
function RadioGroup<T extends ValidComponent = "div">(
  props: PolymorphicProps<T, RadioGroupProps<T>>,
) {
  const [local, others] = splitProps(props as RadioGroupProps, [
    "label",
    "options",
    "description",
    "error",
    "orientation",
    "class",
  ]);
  const across = () => local.orientation === "horizontal";
  return (
    <RadioGroupPrimitive.Root
      data-slot="radio-group"
      orientation={local.orientation ?? "vertical"}
      validationState={local.error === undefined ? "valid" : "invalid"}
      class={cn("grid gap-2", local.class)}
      {...others}
    >
      <RadioGroupPrimitive.Label class="text-sm font-medium wrap-anywhere data-disabled:opacity-50">
        {local.label}
      </RadioGroupPrimitive.Label>
      <div class={cn("flex gap-2.5", across() ? "flex-row flex-wrap gap-x-5" : "flex-col")}>
        <For each={local.options}>
          {(option) => (
            <RadioGroupPrimitive.Item
              value={option.value}
              disabled={option.disabled === true}
              class="flex items-start gap-2"
            >
              <RadioGroupPrimitive.ItemInput class="peer" />
              <RadioGroupPrimitive.ItemControl
                data-slot="radio-group-control"
                class="relative mt-0.5 grid size-4 shrink-0 place-items-center rounded-full border border-input bg-background transition-colors after:absolute after:-inset-2 peer-focus-visible:border-ring peer-focus-visible:ring-3 peer-focus-visible:ring-ring/50 data-checked:border-primary data-disabled:cursor-not-allowed data-disabled:opacity-50 data-invalid:border-destructive dark:bg-input/30"
              >
                <RadioGroupPrimitive.ItemIndicator class="size-2 rounded-full bg-primary" />
              </RadioGroupPrimitive.ItemControl>
              <div class="grid gap-0.5">
                <RadioGroupPrimitive.ItemLabel class="text-sm wrap-anywhere data-disabled:opacity-50">
                  {option.label}
                </RadioGroupPrimitive.ItemLabel>
                <Show when={option.description}>
                  {(description) => (
                    <RadioGroupPrimitive.ItemDescription class="text-xs wrap-anywhere text-muted-foreground data-disabled:opacity-50">
                      {description()}
                    </RadioGroupPrimitive.ItemDescription>
                  )}
                </Show>
              </div>
            </RadioGroupPrimitive.Item>
          )}
        </For>
      </div>
      <Show when={local.description}>
        {(description) => (
          <RadioGroupPrimitive.Description class="text-xs wrap-anywhere text-muted-foreground">
            {description()}
          </RadioGroupPrimitive.Description>
        )}
      </Show>
      <RadioGroupPrimitive.ErrorMessage class="text-xs text-destructive">
        {local.error}
      </RadioGroupPrimitive.ErrorMessage>
    </RadioGroupPrimitive.Root>
  );
}

export { RadioGroup };
