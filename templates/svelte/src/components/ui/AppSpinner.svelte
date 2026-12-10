<script lang="ts">
  // A turning circle that says something is under way; a screen reader announces its label ("Loading" by
  // default).
  import { LoaderCircle } from '@lucide/svelte'
  import { t } from '@/i18n/index.svelte'

  interface Props {
    size?: number
    /** What a screen reader announces. */
    label?: string
  }

  let { size = 16, label }: Props = $props()
</script>

<LoaderCircle
  class="spinner"
  role="status"
  aria-label={label ?? t('controls.spinner.label')}
  {size}
/>

<style>
  /* Global: the icon is drawn by its own component. */
  :global(svg.spinner) {
    flex: 0 0 auto;
    animation: spinner-turn 0.9s linear infinite;
  }

  @keyframes spinner-turn {
    to {
      transform: rotate(360deg);
    }
  }

  /* A spinner that stands still says nothing: it turns slowly instead. */
  @media (prefers-reduced-motion: reduce) {
    :global(svg.spinner) {
      animation-duration: 3s;
    }
  }
</style>
