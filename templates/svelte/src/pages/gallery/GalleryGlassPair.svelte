<script lang="ts" module>
  // The holder of the gallery's pair of glass buttons on their stage: it carries them as the kit's demo does
  // (see PairPart). GalleryGlassDemos.svelte puts the buttons in it.
  import { clamp, SPR, spring, step } from '@/components/ui/shared/glass/motion'
  import type { Part, Stage } from '@/components/ui/shared/glass/stage'

  /**
   * Carries the pair of buttons over its stage, on a spring, as the kit's demo does: dragged when "Move the
   * pair" is on, or sent by the arrow keys (Shift for longer steps). It steps before the buttons, so their
   * glass follows them in the same frame.
   */
  class PairPart implements Part {
    readonly stage: Stage
    element: HTMLElement | null = null
    readonly x = spring()
    readonly y = spring()
    /** Where the pair goes: how far from where the layout puts it. */
    goal: [number, number] = [0, 0]

    constructor(stage: Stage) {
      this.stage = stage
    }

    /** Sends the pair towards an offset from its place in the layout, kept inside the stage. */
    aim(x: number, y: number): void {
      const element = this.element
      if (element === null) return
      const rect = this.stage.rectOf(element)
      const left = rect.x - this.x.v
      const middle = rect.y - this.y.v + rect.h / 2
      this.goal = [
        clamp(x, 12 - left, this.stage.width - 12 - left - rect.w),
        clamp(y, 48 - middle, this.stage.height - 48 - middle),
      ]
      this.stage.mark()
    }

    step(dt: number): boolean {
      const across = step(this.x, this.goal[0], ...SPR.move, dt, 0.02)
      const down = step(this.y, this.goal[1], ...SPR.move, dt, 0.02)
      if (this.element)
        this.element.style.translate = `${this.x.v.toFixed(2)}px ${this.y.v.toFixed(2)}px`
      return across || down
    }

    place(): void {}

    shapes(): void {}

    resize(): void {
      this.aim(...this.goal)
    }
  }

  const ARROWS: Readonly<Record<string, readonly [number, number]>> = {
    ArrowLeft: [-1, 0],
    ArrowRight: [1, 0],
    ArrowUp: [0, -1],
    ArrowDown: [0, 1],
  }
</script>

<script lang="ts">
  import { onMount, type Snippet } from 'svelte'
  import { useGlassStage } from '@/components/ui/GlassStage.svelte'

  interface Props {
    /** Whether a held button carries the pair over its stage ("Move the pair"). */
    move: boolean
    /** How many times "Put the buttons back" was pressed. */
    home: number
    /** The pair of buttons. */
    children?: Snippet
  }

  let { move, home, children }: Props = $props()

  const stage = useGlassStage()
  let element = $state<HTMLDivElement | null>(null)
  // A plain object, never a reactive one: the stage moves it every frame.
  const part = new PairPart(stage)

  onMount(() => {
    const root = element
    if (root === null) return
    part.element = root
    const remove = stage.add(part, true)
    let grab: {
      id: number
      x: number
      y: number
      from: readonly [number, number]
      dragged: boolean
    } | null = null
    let swallow = false
    const down = (event: PointerEvent) => {
      if (
        event.button !== 0 ||
        !(event.target instanceof Element) ||
        event.target.closest('button') === null
      )
        return
      grab = {
        id: event.pointerId,
        x: event.clientX,
        y: event.clientY,
        from: [...part.goal],
        dragged: false,
      }
      swallow = false
    }
    const drag = (event: PointerEvent) => {
      if (grab === null || event.pointerId !== grab.id || !move) return
      const dx = event.clientX - grab.x
      const dy = event.clientY - grab.y
      if (!grab.dragged && Math.hypot(dx, dy) > 5) grab.dragged = true
      if (grab.dragged) part.aim(grab.from[0] + dx, grab.from[1] + dy)
    }
    const up = (event: PointerEvent) => {
      if (grab === null || event.pointerId !== grab.id) return
      swallow = grab.dragged
      grab = null
    }
    // A button carried along is not pressed when let go.
    const click = (event: MouseEvent) => {
      if (!swallow) return
      swallow = false
      event.preventDefault()
      event.stopPropagation()
    }
    const keys = (event: KeyboardEvent) => {
      const way = ARROWS[event.key]
      if (way === undefined) return
      event.preventDefault()
      const by = event.shiftKey ? 72 : 24
      part.aim(part.goal[0] + way[0] * by, part.goal[1] + way[1] * by)
    }
    root.addEventListener('pointerdown', down)
    root.addEventListener('pointermove', drag)
    root.addEventListener('pointerup', up)
    root.addEventListener('pointercancel', up)
    root.addEventListener('click', click, true)
    root.addEventListener('keydown', keys)
    return () => {
      remove()
      root.removeEventListener('pointerdown', down)
      root.removeEventListener('pointermove', drag)
      root.removeEventListener('pointerup', up)
      root.removeEventListener('pointercancel', up)
      root.removeEventListener('click', click, true)
      root.removeEventListener('keydown', keys)
      root.style.translate = ''
      part.element = null
    }
  })

  $effect(() => {
    if (home > 0) part.aim(0, 0)
  })
</script>

<div bind:this={element} class="glass-pair" data-glass-skip="">
  {@render children?.()}
</div>

<style>
  /* The pair of buttons, carried over the stage. */
  .glass-pair {
    position: relative;
    z-index: 2;
    display: flex;
    align-items: center;
    gap: 10px;
  }
</style>
