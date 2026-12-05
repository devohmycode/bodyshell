<script lang="ts">
  // What a list or a page shows while it has nothing in it: an icon, a title, a line of explanation and
  // buttons to get started.
  import type { LucideIcon } from '@lucide/svelte'
  import type { Snippet } from 'svelte'

  interface Props {
    title: string
    description?: string
    icon?: LucideIcon
    /** Buttons under the text. */
    children?: Snippet
  }

  let { title, description, icon: Icon, children }: Props = $props()
</script>

<div class="empty">
  {#if Icon}
    <div class="empty__media">
      <Icon size={22} aria-hidden="true" />
    </div>
  {/if}
  <p class="empty__title">{title}</p>
  {#if description}
    <p class="empty__description">{description}</p>
  {/if}
  {#if children}
    <div class="empty__actions">
      {@render children()}
    </div>
  {/if}
</div>

<style>
  .empty {
    display: flex;
    flex-direction: column;
    align-items: center;
    padding: 28px 20px;
    border: 1px dashed hsl(var(--line));
    border-radius: var(--radius-lg);
    gap: 6px;
    text-align: center;
    text-wrap: balance;
  }

  .empty__media {
    display: grid;
    width: 42px;
    height: 42px;
    margin-bottom: 6px;
    border-radius: var(--radius);
    background: hsl(var(--fg) / 8%);
    color: hsl(var(--icon));
    place-items: center;
  }

  .empty__title {
    margin: 0;
    font-size: 1rem;
    font-weight: 600;
  }

  .empty__description {
    max-width: 44ch;
    margin: 0;
    color: hsl(var(--muted));
    font-size: 0.86rem;
    line-height: 1.5;
  }

  .empty__actions {
    display: flex;
    flex-wrap: wrap;
    justify-content: center;
    margin-top: 10px;
    gap: 8px;
  }
</style>
