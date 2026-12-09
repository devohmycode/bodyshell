<script lang="ts">
  // A picture of a person or a thing, with their initials (or a figure) while it loads or when there is none.
  import { User } from '@lucide/svelte'
  import { Avatar } from 'bits-ui'

  interface Props {
    src?: string
    alt?: string
    /** Gives the initials shown when there is no image, or while it loads. */
    name?: string
    size?: 'xs' | 'sm' | 'md' | 'lg'
    shape?: 'circle' | 'rounded'
    /** Draws a blurred, saturated copy of the image behind it. */
    glow?: boolean
  }

  let { src, alt, name, size = 'md', shape = 'circle', glow = false }: Props = $props()

  let status = $state<string>('loading')

  const initials = $derived(
    (name ?? '')
      .split(/\s+/)
      .filter(Boolean)
      .slice(0, 2)
      .map((word) => word.charAt(0).toUpperCase())
      .join(''),
  )
</script>

<Avatar.Root
  class="avatar avatar--{size} avatar--{shape}"
  onLoadingStatusChange={(value) => {
    status = value
  }}
>
  {#if glow && src && status === 'loaded'}
    <img class="avatar__glow" {src} alt="" aria-hidden="true" />
  {/if}
  {#if src}
    <Avatar.Image class="avatar__image" {src} alt={alt ?? name ?? ''} />
  {/if}
  <Avatar.Fallback class="avatar__fallback">
    {#if initials}
      {initials}
    {:else}
      <User class="avatar__icon" aria-hidden="true" />
    {/if}
  </Avatar.Fallback>
</Avatar.Root>

<style>
  :global(.avatar) {
    position: relative;
    display: inline-flex;
    width: var(--avatar-size);
    height: var(--avatar-size);
    flex: 0 0 auto;
    align-items: center;
    justify-content: center;
    border-radius: var(--avatar-radius);
    font-size: calc(var(--avatar-size) * 0.38);
    font-weight: 600;
    user-select: none;
  }

  :global(.avatar--xs) {
    --avatar-size: 24px;
  }

  :global(.avatar--sm) {
    --avatar-size: 32px;
  }

  :global(.avatar--md) {
    --avatar-size: 44px;
  }

  :global(.avatar--lg) {
    --avatar-size: 72px;
  }

  :global(.avatar--circle) {
    --avatar-radius: 50%;
  }

  :global(.avatar--rounded) {
    --avatar-radius: var(--radius);
  }

  :global(.avatar__image),
  :global(.avatar__fallback) {
    position: relative;
    width: 100%;
    height: 100%;
    border-radius: inherit;
  }

  :global(.avatar__image) {
    object-fit: cover;
  }

  :global(.avatar__fallback) {
    display: grid;
    background: hsl(var(--accent) / 22%);
    color: hsl(var(--fg));
    place-items: center;
  }

  :global(.avatar__icon) {
    width: 50%;
    height: 50%;
    color: hsl(var(--icon));
  }

  .avatar__glow {
    position: absolute;
    width: 100%;
    height: 100%;
    border-radius: inherit;
    filter: blur(calc(var(--avatar-size) * 0.22)) saturate(180%);
    object-fit: cover;
    opacity: 0.75;
  }
</style>
