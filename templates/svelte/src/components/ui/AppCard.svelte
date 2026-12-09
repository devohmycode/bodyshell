<script lang="ts">
  // A framed group in the theme's surface colour: a title (with an optional icon and a line under it), its
  // content and, at the bottom, optional actions. `extra` puts a badge, a link or a menu at the end of the title.
  import type { LucideIcon } from '@lucide/svelte'
  import type { Snippet } from 'svelte'

  interface Props {
    title?: string
    /** A line under the title. */
    description?: string
    icon?: LucideIcon
    /** The level of the title's heading in the page's outline. */
    level?: 2 | 3 | 4 | 5 | 6
    /** At the end of the title's row. */
    extra?: Snippet
    /** Buttons under the content, at its end. */
    actions?: Snippet
    children?: Snippet
  }

  let { title, description, icon: Icon, level = 3, extra, actions, children }: Props = $props()

  const id = $props.id()
</script>

<svelte:element
  this={title ? 'section' : 'div'}
  class="app-card"
  aria-labelledby={title ? `${id}-title` : undefined}
>
  {#if title || extra}
    <div class="app-card__head">
      {#if Icon}
        <span class="app-card__icon">
          <Icon size={18} aria-hidden="true" />
        </span>
      {/if}
      <div class="app-card__heading">
        {#if title}
          <svelte:element this={`h${level}`} id="{id}-title" class="app-card__title"
            >{title}</svelte:element
          >
        {/if}
        {#if description}
          <p class="app-card__description">{description}</p>
        {/if}
      </div>
      {#if extra}
        <div class="app-card__extra">
          {@render extra()}
        </div>
      {/if}
    </div>
  {/if}
  {#if children}
    <div class="app-card__body">
      {@render children()}
    </div>
  {/if}
  {#if actions}
    <div class="app-card__actions">
      {@render actions()}
    </div>
  {/if}
</svelte:element>

<style>
  .app-card {
    display: flex;
    min-width: 0;
    flex-direction: column;
    overflow: hidden;
    border: 1px solid hsl(var(--line));
    border-radius: var(--radius-lg);
    background: hsl(var(--panel) / var(--panel-alpha));
    color: hsl(var(--fg));
  }

  .app-card__head {
    display: flex;
    align-items: flex-start;
    padding: 14px 16px 0;
    gap: 12px;
  }

  .app-card__head:last-child {
    padding-bottom: 14px;
  }

  .app-card__icon {
    display: grid;
    width: 32px;
    height: 32px;
    flex: 0 0 auto;
    border-radius: var(--radius);
    background: hsl(var(--fg) / 8%);
    color: hsl(var(--icon));
    place-items: center;
  }

  .app-card__heading {
    display: flex;
    min-width: 0;
    flex: 1;
    flex-direction: column;
    justify-content: center;
    min-height: 32px;
    gap: 2px;
  }

  .app-card__title {
    margin: 0;
    font-size: 0.98rem;
    font-weight: 600;
    line-height: 1.35;
  }

  .app-card__description {
    margin: 0;
    color: hsl(var(--muted));
    font-size: 0.84rem;
    line-height: 1.45;
  }

  .app-card__extra {
    display: flex;
    flex: 0 0 auto;
    align-items: center;
    gap: 8px;
  }

  .app-card__body {
    padding: 14px 16px;
    font-size: 0.9rem;
    line-height: 1.5;
  }

  .app-card__actions {
    display: flex;
    flex-wrap: wrap;
    justify-content: flex-end;
    padding: 12px 16px;
    border-top: 1px solid hsl(var(--line));
    background: hsl(var(--nested));
    gap: 8px;
  }
</style>
