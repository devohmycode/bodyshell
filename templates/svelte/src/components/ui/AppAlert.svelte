<script lang="ts">
  // A message set apart from the page (information, success, warning or danger): an icon, a title, a text and
  // optional actions. A warning or a danger interrupts a screen reader; the rest waits its turn.
  import { CircleAlert, CircleCheck, Info, TriangleAlert, type LucideIcon } from '@lucide/svelte'
  import type { Snippet } from 'svelte'

  interface Props {
    title?: string
    variant?: 'info' | 'success' | 'warning' | 'danger'
    /** Replaces the icon of the variant. */
    icon?: LucideIcon
    /** The text under the title. */
    children?: Snippet
    /** Buttons drawn at the end of the alert. */
    actions?: Snippet
  }

  let { title, variant = 'info', icon, children, actions }: Props = $props()

  const ICONS = {
    info: Info,
    success: CircleCheck,
    warning: TriangleAlert,
    danger: CircleAlert,
  }

  const Icon = $derived(icon ?? ICONS[variant])
</script>

<div
  class="alert alert--{variant}"
  role={variant === 'danger' || variant === 'warning' ? 'alert' : 'status'}
>
  <Icon class="alert__icon" size={17} aria-hidden="true" />
  <div class="alert__text">
    {#if title}
      <p class="alert__title">{title}</p>
    {/if}
    {#if children}
      <div class="alert__description">
        {@render children()}
      </div>
    {/if}
  </div>
  {#if actions}
    <div class="alert__actions">
      {@render actions()}
    </div>
  {/if}
</div>

<style>
  .alert {
    --alert-tone: var(--accent);

    display: flex;
    flex-wrap: wrap;
    align-items: flex-start;
    padding: 12px 14px;
    border: 1px solid hsl(var(--alert-tone) / 40%);
    border-radius: var(--radius);
    background: hsl(var(--alert-tone) / 10%);
    color: hsl(var(--fg));
    gap: 12px;
  }

  .alert--info {
    border-color: hsl(var(--line));
    background: hsl(var(--input) / 70%);
  }

  .alert--success {
    --alert-tone: var(--success);
  }

  .alert--warning {
    --alert-tone: var(--warning);
  }

  .alert--danger {
    --alert-tone: var(--danger);
  }

  /* The icon is drawn by its own component: global, under the alert. */
  .alert :global(.alert__icon) {
    flex: 0 0 auto;
    margin-top: 1px;
    color: color-mix(in srgb, hsl(var(--alert-tone)) 75%, hsl(var(--fg)));
  }

  .alert--info :global(.alert__icon) {
    color: hsl(var(--icon));
  }

  /* The text keeps a readable width: in a narrow place, the actions go under it. */
  .alert__text {
    display: flex;
    min-width: 0;
    flex: 1 1 200px;
    flex-direction: column;
    gap: 3px;
  }

  .alert__title {
    margin: 0;
    font-size: 0.9rem;
    font-weight: 600;
  }

  /* A little darker than the secondary text, which a tint would wash out. */
  .alert__description {
    color: color-mix(in srgb, hsl(var(--muted)) 75%, hsl(var(--fg)));
    font-size: 0.86rem;
    line-height: 1.5;
  }

  .alert__actions {
    display: flex;
    flex: 0 0 auto;
    align-items: center;
    margin-left: auto;
    gap: 8px;
  }
</style>
