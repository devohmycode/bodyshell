<script lang="ts">
  // A bar that fills as a task goes on; while the amount is not known (`null`), a stripe slides along it
  // instead.
  import { Progress } from 'bits-ui'

  interface Props {
    /** From 0 to `max`; `null` while the amount is not known. */
    value: number | null
    max?: number
    label: string
  }

  let { value, max = 100, label }: Props = $props()

  const width = $derived.by(() => {
    if (value === null) return undefined
    const share = max > 0 ? value / max : 0
    return `${Math.min(1, Math.max(0, share)) * 100}%`
  })
</script>

<Progress.Root {value} {max} aria-label={label}>
  {#snippet child({ props })}
    <div {...props} class="progress">
      <div class="progress__bar" style:width></div>
    </div>
  {/snippet}
</Progress.Root>

<style>
  .progress {
    position: relative;
    overflow: hidden;
    width: 100%;
    min-width: 60px;
    height: 8px;
    border-radius: 999px;
    background: hsl(var(--fg) / 12%);
  }

  .progress__bar {
    height: 100%;
    border-radius: inherit;
    background: hsl(var(--accent));
    transition: width 0.2s ease-out;
  }

  .progress[data-state='indeterminate'] .progress__bar {
    width: 40%;
    animation: progress-slide 1.4s ease-in-out infinite;
  }

  @keyframes progress-slide {
    from {
      transform: translateX(-100%);
    }

    to {
      transform: translateX(250%);
    }
  }

  @media (prefers-reduced-motion: reduce) {
    .progress__bar {
      transition: none;
    }

    .progress[data-state='indeterminate'] .progress__bar {
      width: 100%;
      animation: none;
      opacity: 0.5;
    }
  }
</style>
