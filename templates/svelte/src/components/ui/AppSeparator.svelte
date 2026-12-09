<script lang="ts">
  // A thin line that sets groups apart, across or upright; across, it can carry a word in its middle. Screen
  // readers skip it.
  import { Separator } from 'bits-ui'

  interface Props {
    orientation?: 'horizontal' | 'vertical'
    /** A word in the middle of a horizontal separator. */
    label?: string
  }

  let { orientation = 'horizontal', label }: Props = $props()

  const labelled = $derived(Boolean(label) && orientation === 'horizontal')
</script>

<Separator.Root {orientation} decorative>
  {#snippet child({ props })}
    <div {...props} class={['separator', labelled && 'separator--labelled']}>
      {#if labelled}
        <span>{label}</span>
      {/if}
    </div>
  {/snippet}
</Separator.Root>

<style>
  .separator {
    flex: 0 0 auto;
    background: hsl(var(--line));
  }

  .separator[data-orientation='horizontal'] {
    width: 100%;
    height: 1px;
  }

  .separator[data-orientation='vertical'] {
    width: 1px;
    min-height: 1em;
    align-self: stretch;
  }

  /* With a label, the line is drawn on each side of it. */
  .separator--labelled[data-orientation='horizontal'] {
    display: flex;
    height: auto;
    align-items: center;
    background: none;
    color: hsl(var(--muted));
    font-size: 0.78rem;
    gap: 10px;
  }

  .separator--labelled::before,
  .separator--labelled::after {
    height: 1px;
    flex: 1;
    background: hsl(var(--line));
    content: '';
  }
</style>
