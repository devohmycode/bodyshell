<script lang="ts">
  // The frosted veil over the whole window: a blurred background picture or video, faint and tinted, with a
  // grain on top. It lets every click through.
  import { builtinMediaUrl, noiseTextureUrl } from '@/appearance/catalog'
  import type { OverlaySettings } from '@/appearance/types'
  import MediaSurface from './MediaSurface.svelte'

  interface Props {
    overlay: OverlaySettings
    paused: boolean
  }

  let { overlay, paused }: Props = $props()

  const src = $derived(
    overlay.media.source === 'custom' && overlay.media.url
      ? overlay.media.url
      : builtinMediaUrl(overlay.media.id),
  )

  const blendsWithUi = $derived(overlay.blend !== 'normal' && overlay.blendTarget === 'ui')
  const blendsWithFill = $derived(overlay.blend !== 'normal' && overlay.blendTarget === 'fill')

  const filter = $derived(
    `filter: blur(${overlay.blur}px) contrast(${overlay.contrast}%) brightness(${overlay.brightness}%) ` +
      'contrast(calc(100% * 100 / var(--style-contrast, 100))) brightness(calc(100% * 100 / var(--style-brightness, 100)))',
  )
</script>

<div class="overlay" style:mix-blend-mode={blendsWithUi ? overlay.blend : undefined}>
  <div class="overlay__group" style:opacity={overlay.opacity / 100}>
    {#if blendsWithFill}
      <div class="overlay__tint" style:background={overlay.tint}></div>
    {/if}
    <div class="overlay__media" style:mix-blend-mode={blendsWithFill ? overlay.blend : undefined}>
      <MediaSurface {src} kind={overlay.media.kind} {paused} style={filter} />
    </div>
  </div>
  {#if overlay.noise > 0}
    <div
      class="overlay__noise"
      style:background-image="url({noiseTextureUrl()})"
      style:background-size="{256 * overlay.noiseScale}px"
      style:opacity={overlay.noise / 100}
    ></div>
  {/if}
</div>

<style>
  .overlay {
    position: absolute;
    z-index: 5;
    inset: 0;
    overflow: hidden;
    pointer-events: none;
  }

  .overlay__group,
  .overlay__tint,
  .overlay__media,
  .overlay__noise {
    position: absolute;
    inset: 0;
  }

  .overlay__group {
    isolation: isolate;
  }

  .overlay__media :global(.surface) {
    transform: scale(1.12);
  }

  .overlay__noise {
    background-repeat: repeat;
    mix-blend-mode: overlay;
  }
</style>
