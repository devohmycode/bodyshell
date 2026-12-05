<script lang="ts">
  // An image or a looping, muted video that covers its box; the video pauses while `paused` is true.
  interface Props {
    src: string
    kind: 'image' | 'video'
    paused?: boolean
    style?: string
  }

  let { src, kind, paused = false, style }: Props = $props()

  let video = $state<HTMLVideoElement | null>(null)

  $effect(() => {
    const element = video
    if (!element || kind !== 'video' || !src) return
    if (paused) element.pause()
    else void element.play().catch(() => undefined)
  })
</script>

{#if kind === 'image'}
  <img class="surface" {src} alt="" {style} />
{:else}
  <video class="surface" bind:this={video} {src} {style} autoplay muted loop playsinline></video>
{/if}

<style>
  .surface {
    display: block;
    width: 100%;
    height: 100%;
    object-fit: cover;
  }
</style>
