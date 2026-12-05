<script lang="ts">
  // A card of the Settings page: an icon, a title, actions on the right and, under them, rows of settings.
  import type { LucideIcon } from '@lucide/svelte'
  import type { Snippet } from 'svelte'

  interface Props {
    title: string
    icon: LucideIcon
    /** Shows the rows under the card's head (when there are some). */
    nested?: boolean
    actions?: Snippet
    children?: Snippet
  }

  let { title, icon: Icon, nested = true, actions, children }: Props = $props()
</script>

<section class="card">
  <div class="card__main">
    <div class="card__heading">
      <Icon size={22} />
      <h3 class="card__title">{title}</h3>
    </div>
    {#if actions}
      <div class="card__actions">
        {@render actions()}
      </div>
    {/if}
  </div>
  {#if nested && children}
    <div class="card__nested">
      {@render children()}
    </div>
  {/if}
</section>
