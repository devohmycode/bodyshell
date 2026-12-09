<script lang="ts">
  // A pulsing grey block that holds the place of content while it loads (a line of text, a picture); hidden
  // from screen readers.
  interface Props {
    /** Any CSS length; the block fills its container without one. */
    width?: string
    height?: string
    radius?: string
  }

  let { width, height, radius }: Props = $props()
</script>

<div
  class="skeleton"
  aria-hidden="true"
  style:width
  style:height
  style:border-radius={radius}
></div>

<style>
  .skeleton {
    height: 14px;
    border-radius: var(--radius-sm);
    animation: skeleton-pulse 2s cubic-bezier(0.4, 0, 0.6, 1) infinite;
    background: hsl(var(--fg) / 12%);
  }

  @keyframes skeleton-pulse {
    50% {
      opacity: 0.45;
    }
  }

  @media (prefers-reduced-motion: reduce) {
    .skeleton {
      animation: none;
    }
  }
</style>
