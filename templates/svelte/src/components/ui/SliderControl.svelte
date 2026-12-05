<script lang="ts">
  // A slider over a range of numbers; the part before the thumb takes the accent colour.
  interface Props {
    value: number
    min: number
    max: number
    step: number
    label: string
    disabled?: boolean
    onchange?: (value: number) => void
  }

  let { value = $bindable(), min, max, step, label, disabled = false, onchange }: Props = $props()

  const fill = $derived(max === min ? '0%' : `${((value - min) / (max - min)) * 100}%`)

  function onInput(event: Event & { currentTarget: HTMLInputElement }) {
    value = Number(event.currentTarget.value)
    onchange?.(value)
  }
</script>

<input
  class="slider"
  type="range"
  {min}
  {max}
  {step}
  {value}
  {disabled}
  aria-label={label}
  style:--fill={fill}
  oninput={onInput}
/>

<style>
  .slider {
    width: 210px;
    height: 18px;
    margin: 0;
    appearance: none;
    background: transparent;
  }

  .slider::-webkit-slider-runnable-track {
    height: 4px;
    border-radius: 999px;
    background: linear-gradient(
      to right,
      hsl(var(--accent)) var(--fill),
      hsl(var(--line)) var(--fill)
    );
  }

  .slider::-webkit-slider-thumb {
    width: 16px;
    height: 16px;
    margin-top: -6px;
    border: 2px solid hsl(var(--accent));
    border-radius: 50%;
    appearance: none;
    background: hsl(var(--bg));
    box-shadow: 0 0 0 3px hsl(var(--bg) / 80%);
  }

  .slider::-moz-range-track {
    height: 4px;
    border: 0;
    border-radius: 999px;
    background: hsl(var(--line));
  }

  .slider::-moz-range-progress {
    height: 4px;
    border-radius: 999px;
    background: hsl(var(--accent));
  }

  .slider::-moz-range-thumb {
    width: 14px;
    height: 14px;
    border: 2px solid hsl(var(--accent));
    border-radius: 50%;
    background: hsl(var(--bg));
  }
</style>
