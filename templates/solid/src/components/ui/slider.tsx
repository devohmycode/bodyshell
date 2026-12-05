// A value within a range, by steps: its label and its value over a track
// filled up to the thumb, one thumb per value (two make a range). On
// Kobalte's Slider: the arrow keys move a thumb by one step, Page Up and
// Page Down by a larger one, Home and End to the ends; a click on the track
// moves the nearest thumb there.
import type { PolymorphicProps } from "@kobalte/core/polymorphic";
import * as SliderPrimitive from "@kobalte/core/slider";
import { cn } from "cn";
import { For, splitProps, type ValidComponent } from "solid-js";

type SliderProps<T extends ValidComponent = "div"> = SliderPrimitive.SliderRootProps<T> & {
  /** Names the slider, over its track. */
  readonly label: string;
  /** Writes a value as it is shown and read aloud, such as "40%"; the bare number otherwise. */
  readonly format?: ((value: number) => string) | undefined;
  readonly class?: string | undefined;
};

/** A thumb, which a screen reader reads as `format` writes its value. */
function Thumb(props: { readonly index: number; readonly format: ((value: number) => string) | undefined }) {
  const slider = SliderPrimitive.useSliderContext();
  const text = () => {
    const value = slider.state.getThumbValue(props.index);
    return props.format === undefined || value === undefined ? undefined : props.format(value);
  };
  return (
    <SliderPrimitive.Thumb
      data-slot="slider-thumb"
      aria-valuetext={text()}
      class="top-1/2 block size-4 -translate-y-1/2 rounded-full border-2 border-primary bg-background shadow-sm transition-shadow outline-none focus-visible:ring-3 focus-visible:ring-ring/50 data-disabled:cursor-not-allowed"
    >
      <SliderPrimitive.Input />
    </SliderPrimitive.Thumb>
  );
}

/** A slider: `value` holds one number per thumb, `onChange` gives the new ones. */
function Slider<T extends ValidComponent = "div">(props: PolymorphicProps<T, SliderProps<T>>) {
  const [local, others] = splitProps(props as SliderProps, ["label", "format", "class"]);
  // One thumb per value given; the count of thumbs does not change afterwards.
  const thumbs = (props.value ?? props.defaultValue ?? [props.minValue ?? 0]).map((_, index) => index);
  return (
    <SliderPrimitive.Root
      data-slot="slider"
      class={cn("grid w-full gap-2 select-none data-disabled:opacity-50", local.class)}
      getValueLabel={({ values }) => values.map((value) => local.format?.(value) ?? String(value)).join(" – ")}
      {...others}
    >
      <div class="flex items-baseline justify-between gap-3 text-sm">
        <SliderPrimitive.Label class="font-medium wrap-anywhere">{local.label}</SliderPrimitive.Label>
        <SliderPrimitive.ValueLabel class="text-muted-foreground tabular-nums" />
      </div>
      <SliderPrimitive.Track
        data-slot="slider-track"
        class="relative h-1.5 w-full touch-none rounded-full bg-muted before:absolute before:-inset-y-2 before:inset-x-0 data-disabled:cursor-not-allowed"
      >
        <SliderPrimitive.Fill class="absolute h-full rounded-full bg-primary" />
        <For each={thumbs}>{(index) => <Thumb index={index} format={local.format} />}</For>
      </SliderPrimitive.Track>
    </SliderPrimitive.Root>
  );
}

export { Slider };
