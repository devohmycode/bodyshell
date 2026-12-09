<script lang="ts" module>
  // A toolbar of glass buttons: related actions share one body of glass that swells as a whole under the
  // pointer, and an icon opens into its word while pointed at or focused. Bodies (GlassButtonGroupBody) are of
  // inverse, surface or clear glass; clear glass turns its text light over a dark picture. The buttons are
  // GlassButtonGroupItem. Values from the liquid-glass kit.
  import { getContext, hasContext } from 'svelte'

  export interface GlassGroupContext {
    /** Whether the items marked `keep` stay open: when the stage is wide enough. */
    readonly keep: boolean
    /** Tells the glass to follow the bodies' sizes for a moment. */
    readonly follow: () => void
  }

  /** The toolbar around a GlassButtonGroupItem. */
  export const GROUP_KEY = Symbol('glass-button-group')

  const NO_GROUP: GlassGroupContext = { keep: false, follow: () => {} }

  /** The toolbar around an item (none: its items never stay open). */
  export function useGlassGroup(): GlassGroupContext {
    return hasContext(GROUP_KEY) ? getContext<GlassGroupContext>(GROUP_KEY) : NO_GROUP
  }
</script>

<script lang="ts">
  import { onMount, setContext, type Snippet } from 'svelte'
  import { useGlassStage } from './GlassStage.svelte'
  import { GroupPart } from './shared/glass/parts/button-group'
  import { ask } from './shared/glass/stage'

  interface Props {
    /** What the toolbar is called for a screen reader. */
    label: string
    /** The bodies of glass: GlassButtonGroupBody, each holding GlassButtonGroupItem. */
    children?: Snippet
  }

  let { label, children }: Props = $props()

  const stage = useGlassStage()
  let toolbar = $state<HTMLDivElement | null>(null)
  let keep = $state(false)
  // A plain object, never a reactive one: the stage moves it every frame.
  let part: GroupPart | null = null

  setContext<GlassGroupContext>(GROUP_KEY, {
    get keep() {
      return keep
    },
    follow: () => {
      if (part) part.followUntil = performance.now() + 570
      ask()
    },
  })

  const items = () => Array.from(toolbar?.querySelectorAll<HTMLElement>('[data-glass-item]') ?? [])

  // One tab stop: the first item, then the one last focused.
  function roving() {
    items().forEach((item, index) => {
      if (!item.hasAttribute('data-roved')) item.tabIndex = index === 0 ? 0 : -1
    })
  }

  onMount(() => {
    roving()
    if (toolbar === null) return
    // Items that come or go keep one tab stop between them.
    const watcher = new MutationObserver(roving)
    watcher.observe(toolbar, { childList: true, subtree: true })
    const made = new GroupPart(stage, toolbar)
    made.onKeep = (value) => {
      keep = value
    }
    part = made
    const remove = stage.add(made)
    return () => {
      watcher.disconnect()
      remove()
      made.dispose()
      part = null
    }
  })

  function onKeyDown(event: KeyboardEvent) {
    const list = items()
    const index = list.indexOf(document.activeElement as HTMLElement)
    if (index < 0) return
    const to = (
      { ArrowRight: index + 1, ArrowLeft: index - 1, Home: 0, End: list.length - 1 } as Record<
        string,
        number
      >
    )[event.key]
    if (to === undefined) return
    event.preventDefault()
    list[(to + list.length) % list.length]?.focus()
  }

  function onFocus(event: FocusEvent) {
    const list = items()
    if (!list.includes(event.target as HTMLElement)) return
    list.forEach((item) => {
      item.tabIndex = item === event.target ? 0 : -1
      item.setAttribute('data-roved', '')
    })
  }
</script>

<!-- The toolbar takes no focus of its own: its items are the tab stop, one at a time (see roving). -->
<!-- svelte-ignore a11y_interactive_supports_focus -->
<div
  bind:this={toolbar}
  class="glass-group"
  role="toolbar"
  aria-label={label}
  data-slot="glass-button-group"
  data-glass-skip=""
  onkeydown={onKeyDown}
  onfocusin={onFocus}
>
  {@render children?.()}
</div>

<style>
  .glass-group {
    position: relative;
    z-index: 2;
    display: flex;
    gap: 8px;
  }
</style>
