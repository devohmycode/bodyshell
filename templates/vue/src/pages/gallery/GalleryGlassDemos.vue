<script lang="ts">
// The gallery's glass sections: each glass component on its own stage, over a backdrop drawn from the
// theme's tokens (a faint grid and shapes in the accent and state colours), so the glass has something to
// bend. GalleryGlass.vue puts them in a GlassConfig that its panel of settings drives.
import { defineComponent, h, onBeforeUnmount, onMounted, ref, watch } from 'vue'
import { useGlassStage } from '@/components/ui/GlassStage.vue'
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
    if (this.element) this.element.style.translate = `${this.x.v.toFixed(2)}px ${this.y.v.toFixed(2)}px`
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

/** The pair's holder on its stage: see PairPart. `home` counts the presses of "Put the buttons back". */
const PairMover = defineComponent({
  props: {
    move: { type: Boolean, required: true },
    home: { type: Number, required: true },
  },
  setup(props, { slots }) {
    const stage = useGlassStage()
    const element = ref<HTMLDivElement | null>(null)
    const part = new PairPart(stage)
    let release = () => {}

    onMounted(() => {
      const root = element.value
      if (root === null) return
      part.element = root
      const remove = stage.add(part, true)
      let grab: { id: number; x: number; y: number; from: readonly [number, number]; dragged: boolean } | null = null
      let swallow = false
      const down = (event: PointerEvent) => {
        if (event.button !== 0 || !(event.target instanceof Element) || event.target.closest('button') === null) return
        grab = { id: event.pointerId, x: event.clientX, y: event.clientY, from: [...part.goal], dragged: false }
        swallow = false
      }
      const drag = (event: PointerEvent) => {
        if (grab === null || event.pointerId !== grab.id || !props.move) return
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
      release = () => {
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

    onBeforeUnmount(() => release())

    watch(
      () => props.home,
      (home) => {
        if (home > 0) part.aim(0, 0)
      },
    )

    return () => h('div', { ref: element, class: 'glass-pair', 'data-glass-skip': '' }, slots.default?.())
  },
})
</script>

<script setup lang="ts">
import {
  AlarmClock,
  ArrowLeft,
  Archive,
  Bell,
  Bookmark,
  Check,
  ChevronDown,
  CirclePlus,
  Clock,
  Cloud,
  Copy,
  Download,
  Ellipsis,
  Flag,
  Folder,
  LayoutGrid,
  Mail,
  Moon,
  Pencil,
  Plus,
  Share,
  Sun,
  Sunrise,
  Trash2,
  Users,
  Zap,
} from '@lucide/vue'
import { computed, type FunctionalComponent } from 'vue'
import { useI18n } from 'vue-i18n'
import GlassAccordion from '@/components/ui/GlassAccordion.vue'
import GlassAccordionTiles from '@/components/ui/GlassAccordionTiles.vue'
import GlassActionButton from '@/components/ui/GlassActionButton.vue'
import GlassBadge from '@/components/ui/GlassBadge.vue'
import GlassButton from '@/components/ui/GlassButton.vue'
import GlassButtonGroup from '@/components/ui/GlassButtonGroup.vue'
import GlassButtonGroupBody from '@/components/ui/GlassButtonGroupBody.vue'
import GlassButtonGroupItem from '@/components/ui/GlassButtonGroupItem.vue'
import GlassCard from '@/components/ui/GlassCard.vue'
import GlassCheckbox from '@/components/ui/GlassCheckbox.vue'
import GlassDialog from '@/components/ui/GlassDialog.vue'
import GlassDropdownMenu, { type GlassMenuItem } from '@/components/ui/GlassDropdownMenu.vue'
import GlassInput from '@/components/ui/GlassInput.vue'
import GlassMenu, { type GlassMenuEntry } from '@/components/ui/GlassMenu.vue'
import GlassPopover from '@/components/ui/GlassPopover.vue'
import GlassSearch, { type GlassSearchLayer } from '@/components/ui/GlassSearch.vue'
import GlassSelect from '@/components/ui/GlassSelect.vue'
import GlassSlider from '@/components/ui/GlassSlider.vue'
import GlassSlideToConfirm from '@/components/ui/GlassSlideToConfirm.vue'
import GlassStage from '@/components/ui/GlassStage.vue'
import GlassSwap from '@/components/ui/GlassSwap.vue'
import GlassSweep, { type GlassSweepColors } from '@/components/ui/GlassSweep.vue'
import GlassSwitch from '@/components/ui/GlassSwitch.vue'
import GlassTabs from '@/components/ui/GlassTabs.vue'
import GlassToast from '@/components/ui/GlassToast.vue'
import GallerySection from './GallerySection.vue'

defineProps<{
  /** Whether a held button carries the pair over its stage ("Move the pair"). */
  move: boolean
  /** How many times "Put the buttons back" was pressed. */
  home: number
}>()

const RANGES = ['day', 'week', 'month', 'year'] as const
type Range = (typeof RANGES)[number]

/** The capsules behind the cards, in turn. */
const CAPSULES = ['--accent', '--success', '--warning', '--icon', '--danger', '--muted']

/** A simulated action: it takes a moment, then succeeds. */
const simulate = () => new Promise<void>((resolve) => setTimeout(resolve, 1400))

const { t, locale } = useI18n()

// The button: the wide one's label and the round one's icon change when pressed, then come back.
const count = ref(0)
const done = ref<[boolean, boolean]>([false, false])
const timers: number[] = []
function answer(which: 0 | 1) {
  count.value++
  done.value = which === 0 ? [true, done.value[1]] : [done.value[0], true]
  clearTimeout(timers[which])
  timers[which] = window.setTimeout(() => {
    done.value = which === 0 ? [false, done.value[1]] : [done.value[0], false]
  }, 1600)
}
onBeforeUnmount(() => timers.forEach((timer) => clearTimeout(timer)))

const actionLabels = computed(() => ({
  idle: t('gallery.glassDemo.action.idle'),
  pending: t('gallery.glassDemo.action.pending'),
  success: t('gallery.glassDemo.action.success'),
}))

const slideLabels = computed(() => ({
  pending: t('gallery.glassDemo.slide.pending'),
  success: t('gallery.glassDemo.slide.success'),
}))

// The tabs: the figure over them changes letter by letter with the range chosen.
const range = ref<Range>('week')
const ranges = computed(() => RANGES.map((value) => ({ value, label: t(`gallery.glassDemo.tabs.${value}`) })))
function chooseRange(value: string) {
  const next = RANGES.find((entry) => entry === value)
  if (next) range.value = next
}

const brightness = ref(40)

// The cards: the weather, and today's agenda (shown on a wide window only).
const weekday = computed(() => new Date().toLocaleDateString(locale.value, { weekday: 'long' }))
const today = new Date().getDate()
const agenda = computed(() => [
  {
    title: t('gallery.glassDemo.card.review'),
    when: t('gallery.glassDemo.card.reviewWhen'),
    mark: 'hsl(var(--accent))',
  },
  {
    title: t('gallery.glassDemo.card.launch'),
    when: t('gallery.glassDemo.card.launchWhen'),
    mark: 'hsl(var(--success))',
  },
])

// The field: subscribe with a wrong address and it shakes.
const subscribed = ref(false)
const invalidEmail = (validity: ValidityState) =>
  validity.valueMissing ? t('gallery.glassDemo.input.missing') : t('gallery.glassDemo.input.invalid')
function subscribe(event: Event) {
  const field = event.currentTarget instanceof HTMLFormElement ? event.currentTarget.elements.namedItem('email') : null
  if (field instanceof HTMLInputElement && field.checkValidity()) subscribed.value = true
}

// The dialog: a board's name, renamed. Each opening starts from the name shown.
const renaming = ref(false)
const boardName = ref<string | null>(null)
const draft = ref('')
const shownName = computed(() => boardName.value ?? t('gallery.glassDemo.dialog.name'))
watch(renaming, (open) => {
  if (open) draft.value = shownName.value
})
function rename() {
  const value = draft.value.trim()
  if (!value) return
  boardName.value = value
  renaming.value = false
}

// The select: a delivery speed, one of them closed today.
const speeds = computed(() => [
  { value: 'standard', label: t('gallery.glassDemo.select.standard') },
  { value: 'express', label: t('gallery.glassDemo.select.express') },
  { value: 'same-day', label: t('gallery.glassDemo.select.sameDay') },
  { value: 'pickup', label: t('gallery.glassDemo.select.pickup'), disabled: true },
])

// The dropdown menu: what to do with a board.
const boardActions = computed<GlassMenuItem[]>(() => [
  { label: t('gallery.glassDemo.dropdown.rename'), icon: Pencil },
  { label: t('gallery.glassDemo.dropdown.duplicate'), icon: Copy },
  { label: t('gallery.glassDemo.dropdown.share'), icon: Share },
  'separator',
  { label: t('gallery.glassDemo.dropdown.delete'), icon: Trash2, danger: true },
])

// The popover: the time picked becomes the button's label.
const REMINDERS = [
  { key: 'hour', icon: Clock },
  { key: 'tonight', icon: Moon },
  { key: 'tomorrow', icon: Sunrise },
] as const
const remindAt = ref<(typeof REMINDERS)[number]['key'] | null>(null)

// The menu: what to do with a track, with a submenu of where to move it.
const trackActions = computed<GlassMenuEntry[]>(() => [
  { label: t('gallery.glassDemo.menu.save'), icon: Bookmark },
  { label: t('gallery.glassDemo.menu.share'), icon: Share },
  { label: t('gallery.glassDemo.menu.download'), icon: Download },
  {
    label: t('gallery.glassDemo.menu.move'),
    icon: Folder,
    items: [
      { label: t('gallery.glassDemo.menu.favourites') },
      { label: t('gallery.glassDemo.menu.archive') },
      { label: t('gallery.glassDemo.menu.newFolder') },
    ],
  },
  'separator',
  { label: t('gallery.glassDemo.menu.delete'), icon: Trash2, danger: true },
])

// The search: four layers, apps, files, people and actions.
const APPS = ['calendar', 'maps', 'notes', 'photos', 'weather', 'clock'] as const
const FILES = ['report', 'roadmap', 'budget', 'trip'] as const
const PEOPLE = ['hollis', 'ines', 'maya', 'tomas'] as const
const ACTIONS = ['note', 'screen', 'quiet', 'night'] as const
const layers = computed<GlassSearchLayer[]>(() => [
  {
    value: 'apps',
    label: t('gallery.glassDemo.search.apps'),
    icon: LayoutGrid,
    items: APPS.map((key) => ({ label: t(`gallery.glassDemo.search.appItems.${key}`) })),
  },
  {
    value: 'files',
    label: t('gallery.glassDemo.search.files'),
    icon: Folder,
    items: FILES.map((key) => ({
      label: t(`gallery.glassDemo.search.fileItems.${key}.label`),
      description: t(`gallery.glassDemo.search.fileItems.${key}.description`),
    })),
  },
  {
    value: 'people',
    label: t('gallery.glassDemo.search.people'),
    icon: Users,
    items: PEOPLE.map((key) => ({
      label: t(`gallery.glassDemo.search.peopleItems.${key}.label`),
      description: t(`gallery.glassDemo.search.peopleItems.${key}.description`),
    })),
  },
  {
    value: 'actions',
    label: t('gallery.glassDemo.search.actions'),
    icon: Zap,
    items: ACTIONS.map((key) => ({ label: t(`gallery.glassDemo.search.actionItems.${key}`) })),
  },
])
const opened = ref<string | null>(null)

// The accordions: the steps of getting started, and questions on a plan.
const STEPS = ['account', 'profile', 'team', 'projects', 'launch'] as const
const StepIcon: FunctionalComponent = (_, { attrs }) => h(CirclePlus, { ...attrs, strokeWidth: 1.5 })
const steps = computed(() =>
  STEPS.map((key) => ({ value: key, label: t(`gallery.glassDemo.accordion.steps.${key}.title`), icon: StepIcon })),
)
const stepLabels = computed(() => ({
  previous: t('gallery.glassDemo.accordion.previous'),
  next: t('gallery.glassDemo.accordion.next'),
  close: t('gallery.glassDemo.accordion.close'),
}))
const TILES = ['renew', 'change', 'invoice', 'cancel'] as const
const tiles = computed(() =>
  TILES.map((key) => ({ value: key, title: t(`gallery.glassDemo.tiles.items.${key}.title`) })),
)

// The toasts: news that arrives on the stage when the button is pressed, in turn.
const NEWS = ['event', 'message', 'joined', 'invoice'] as const
const toaster = ref<InstanceType<typeof GlassToast> | null>(null)
let news = 0
const toastLabels = computed(() => ({
  title: t('gallery.glassDemo.toast.title'),
  showLess: t('gallery.glassDemo.toast.showLess'),
  clear: t('gallery.glassDemo.toast.clear'),
}))
function notify() {
  const key = NEWS[news++ % NEWS.length]
  toaster.value?.notify({
    title: t(`gallery.glassDemo.toast.items.${key}.title`),
    description: t(`gallery.glassDemo.toast.items.${key}.text`),
    action: { label: t(`gallery.glassDemo.toast.items.${key}.action`) },
  })
}

// The sweep: a payment turns the stage to its receipt, and the receipt goes back to the order from the top.
/** The wave's colours: the theme's success colour, deep to pale. */
const SUCCESS: GlassSweepColors = [
  'color-mix(in oklab, hsl(var(--success)) 70%, hsl(0 0% 0%))',
  'hsl(var(--success))',
  'color-mix(in oklab, hsl(var(--success)) 55%, hsl(0 0% 100%))',
  'color-mix(in oklab, hsl(var(--success)) 25%, hsl(0 0% 100%))',
]
const sweeper = ref<InstanceType<typeof GlassSweep> | null>(null)
const payment = ref<'idle' | 'paying' | 'paid'>('idle')
const settled = ref(false)
function pay() {
  payment.value = 'paying'
  return simulate()
}
function backToOrder() {
  settled.value = false
  void sweeper.value?.turn({
    from: 'top',
    work: 300,
    change: () => {
      payment.value = 'idle'
    },
  })
}
</script>

<template>
  <div class="stack">
    <GallerySection :title="t('gallery.glassDemo.sections.button')" files="GlassButton · GlassSwap">
      <p class="gallery-note">{{ t('gallery.glassDemo.stage') }}</p>
      <GlassStage class="glass-demo glass-demo--tall">
        <div class="glass-backdrop" aria-hidden="true">
          <div
            class="glass-shape"
            style="top: 12%; left: 8%; width: 112px; height: 112px; border-radius: 50%; background: hsl(var(--accent))"
          />
          <div
            class="glass-shape"
            style="
              top: 52%;
              left: 30%;
              width: 160px;
              height: 96px;
              border-radius: 16px;
              background: hsl(var(--success));
              rotate: -12deg;
            "
          />
          <div
            class="glass-shape"
            style="
              top: 14%;
              right: 10%;
              width: 128px;
              height: 128px;
              border-radius: 24px;
              background: hsl(var(--warning));
            "
          />
          <div
            class="glass-shape"
            style="
              right: 22%;
              bottom: 10%;
              width: 80px;
              height: 80px;
              border-radius: 50%;
              background: hsl(var(--danger));
            "
          />
          <div
            class="glass-shape"
            style="bottom: 8%; left: 6%; width: 96px; height: 40px; border-radius: 6px; background: hsl(var(--fg))"
          />
        </div>
        <PairMover :move="move" :home="home">
          <!-- @bodyshell-example glass-button glass-swap -->
          <GlassButton class="glass-demo__wide" @click="answer(0)">
            <GlassSwap :text="done[0] ? t('gallery.glassDemo.button.done') : t('gallery.glassDemo.button.rest')" />
          </GlassButton>
          <GlassButton
            class="glass-demo__round"
            :aria-label="done[1] ? t('gallery.glassDemo.button.added') : t('gallery.glassDemo.button.add')"
            @click="answer(1)"
          >
            <GlassSwap :swap-key="done[1] ? 'check' : 'plus'">
              <Check v-if="done[1]" aria-hidden="true" />
              <Plus v-else aria-hidden="true" />
            </GlassSwap>
          </GlassButton>
          <!-- @bodyshell-example-end -->
        </PairMover>
      </GlassStage>
      <p class="gallery-note">
        {{ t('gallery.glassDemo.button.caption') }} {{ t('gallery.glassDemo.button.count', count) }}
      </p>
    </GallerySection>

    <GallerySection :title="t('gallery.glassDemo.sections.action')" files="GlassActionButton">
      <!-- @bodyshell-example glass-stage glass-action-button -->
      <GlassStage class="glass-demo">
        <div class="glass-backdrop" aria-hidden="true">
          <div
            class="glass-shape"
            style="top: 10%; right: 8%; width: 96px; height: 96px; border-radius: 50%; background: hsl(var(--success))"
          />
          <div class="glass-shape glass-stripes" />
        </div>
        <GlassActionButton :labels="actionLabels" :on-action="simulate" />
      </GlassStage>
      <!-- @bodyshell-example-end -->
      <p class="gallery-note">{{ t('gallery.glassDemo.action.caption') }}</p>
    </GallerySection>

    <GallerySection
      :title="t('gallery.glassDemo.sections.group')"
      files="GlassButtonGroup · GlassButtonGroupBody · GlassButtonGroupItem"
    >
      <!-- @bodyshell-example glass-button-group glass-button-group-body glass-button-group-item -->
      <GlassStage class="glass-demo">
        <div class="glass-backdrop glass-columns" aria-hidden="true">
          <div style="background: hsl(var(--success))" />
          <div style="background: hsl(var(--bg))" />
          <div style="background: hsl(var(--accent))" />
          <div style="background: hsl(var(--fg))" />
          <div style="background: hsl(var(--danger))" />
          <div style="background: hsl(var(--bg-deep))" />
        </div>
        <GlassButtonGroup :label="t('gallery.glassDemo.group.label')">
          <GlassButtonGroupBody material="inverse">
            <GlassButtonGroupItem :label="t('gallery.glassDemo.group.back')" reveal>
              <template #icon><ArrowLeft aria-hidden="true" /></template>
            </GlassButtonGroupItem>
          </GlassButtonGroupBody>
          <GlassButtonGroupBody material="surface">
            <GlassButtonGroupItem :label="t('gallery.glassDemo.group.archive')" reveal keep>
              <template #icon><Archive aria-hidden="true" /></template>
            </GlassButtonGroupItem>
            <GlassButtonGroupItem :label="t('gallery.glassDemo.group.report')" reveal keep>
              <template #icon><Flag aria-hidden="true" /></template>
            </GlassButtonGroupItem>
          </GlassButtonGroupBody>
          <GlassButtonGroupBody material="clear">
            <GlassButtonGroupItem :label="t('gallery.glassDemo.group.snooze')" reveal>
              <template #icon><Clock aria-hidden="true" /></template>
            </GlassButtonGroupItem>
          </GlassButtonGroupBody>
          <GlassButtonGroupBody material="surface">
            <GlassButtonGroupItem :label="t('gallery.glassDemo.group.more')">
              <template #icon><Ellipsis aria-hidden="true" /></template>
            </GlassButtonGroupItem>
          </GlassButtonGroupBody>
        </GlassButtonGroup>
      </GlassStage>
      <!-- @bodyshell-example-end -->
      <p class="gallery-note">{{ t('gallery.glassDemo.group.caption') }}</p>
    </GallerySection>

    <GallerySection :title="t('gallery.glassDemo.sections.slide')" files="GlassSlideToConfirm">
      <!-- @bodyshell-example glass-slide-to-confirm -->
      <GlassStage class="glass-demo">
        <div class="glass-backdrop" aria-hidden="true">
          <div
            class="glass-shape"
            style="top: 9%; right: 9%; width: 56px; height: 56px; border-radius: 50%; background: hsl(var(--accent))"
          />
        </div>
        <GlassSlideToConfirm :label="t('gallery.glassDemo.slide.label')" :labels="slideLabels" :on-confirm="simulate" />
      </GlassStage>
      <!-- @bodyshell-example-end -->
      <p class="gallery-note">{{ t('gallery.glassDemo.slide.caption') }}</p>
    </GallerySection>

    <GallerySection :title="t('gallery.glassDemo.sections.tabs')" files="GlassTabs">
      <GlassStage class="glass-demo">
        <div class="glass-backdrop" aria-hidden="true">
          <div
            class="glass-shape"
            style="top: 24px; left: 10%; width: 112px; height: 64px; border-radius: 999px; background: hsl(var(--icon))"
          />
          <div
            class="glass-shape"
            style="
              right: 12%;
              bottom: 32px;
              width: 80px;
              height: 80px;
              border-radius: 16px;
              background: hsl(var(--accent));
              rotate: 12deg;
            "
          />
        </div>
        <div class="glass-range">
          <div class="glass-range__figure" data-glass-skip="">
            <p class="glass-range__line">
              <GlassSwap class="glass-range__number" :text="t(`gallery.glassDemo.tabs.figures.${range}`)" />
              <span class="glass-range__unit">{{ t('gallery.glassDemo.tabs.unit') }}</span>
            </p>
            <p class="glass-range__distance">{{ t(`gallery.glassDemo.tabs.distance.${range}`) }}</p>
          </div>
          <!-- @bodyshell-example glass-tabs -->
          <GlassTabs
            :model-value="range"
            :options="ranges"
            :label="t('gallery.glassDemo.tabs.label')"
            @update:model-value="chooseRange"
          />
          <!-- @bodyshell-example-end -->
        </div>
      </GlassStage>
      <p class="gallery-note">{{ t('gallery.glassDemo.tabs.caption') }}</p>
    </GallerySection>

    <GallerySection :title="t('gallery.glassDemo.sections.switch')" files="GlassSwitch">
      <!-- @bodyshell-example glass-switch -->
      <GlassStage class="glass-demo glass-demo--column">
        <div class="glass-backdrop" aria-hidden="true">
          <div
            class="glass-shape"
            style="
              bottom: 24px;
              left: 12%;
              width: 64px;
              height: 64px;
              border-radius: 50%;
              background: hsl(var(--warning));
            "
          />
        </div>
        <GlassSwitch
          class="glass-demo__control"
          default-checked
          :label="t('gallery.glassDemo.switches.notifications')"
          :description="t('gallery.glassDemo.switches.banners')"
        />
        <GlassSwitch
          class="glass-demo__control"
          color="hsl(var(--warning))"
          :label="t('gallery.glassDemo.switches.wifi')"
        />
        <GlassSwitch
          class="glass-demo__control"
          default-checked
          color="hsl(var(--danger))"
          :label="t('gallery.glassDemo.switches.lowPower')"
        />
      </GlassStage>
      <!-- @bodyshell-example-end -->
      <p class="gallery-note">{{ t('gallery.glassDemo.switches.caption') }}</p>
    </GallerySection>

    <GallerySection :title="t('gallery.glassDemo.sections.checkbox')" files="GlassCheckbox">
      <!-- @bodyshell-example glass-checkbox -->
      <GlassStage class="glass-demo glass-demo--column">
        <div class="glass-backdrop" aria-hidden="true">
          <div
            class="glass-shape"
            style="top: 24px; right: 14%; width: 96px; height: 48px; border-radius: 999px; background: hsl(var(--icon))"
          />
        </div>
        <GlassCheckbox
          class="glass-demo__control"
          default-checked
          :label="t('gallery.glassDemo.checkboxes.remember')"
        />
        <GlassCheckbox class="glass-demo__control" shape="circle" :label="t('gallery.glassDemo.checkboxes.circle')" />
        <GlassCheckbox
          class="glass-demo__control"
          default-checked
          color="hsl(var(--icon))"
          :label="t('gallery.glassDemo.checkboxes.copy')"
        />
      </GlassStage>
      <!-- @bodyshell-example-end -->
      <p class="gallery-note">{{ t('gallery.glassDemo.checkboxes.caption') }}</p>
    </GallerySection>

    <GallerySection :title="t('gallery.glassDemo.sections.slider')" files="GlassSlider">
      <!-- @bodyshell-example glass-slider -->
      <GlassStage class="glass-demo glass-demo--column">
        <div class="glass-backdrop" aria-hidden="true">
          <div
            class="glass-shape"
            style="
              top: 32px;
              left: 10%;
              width: 56px;
              height: 56px;
              border-radius: 12px;
              background: hsl(var(--danger));
              rotate: 12deg;
            "
          />
        </div>
        <GlassSlider v-model="brightness" :label="t('gallery.glassDemo.sliders.brightness')">
          <template #start><Moon aria-hidden="true" /></template>
          <template #end><Sun aria-hidden="true" /></template>
        </GlassSlider>
        <GlassSlider :label="t('gallery.glassDemo.sliders.volume')" :default-value="60" color="hsl(var(--success))" />
      </GlassStage>
      <!-- @bodyshell-example-end -->
      <p class="gallery-note">{{ t('gallery.glassDemo.sliders.caption') }}</p>
    </GallerySection>

    <GallerySection :title="t('gallery.glassDemo.sections.card')" files="GlassCard">
      <!-- @bodyshell-example glass-card -->
      <GlassStage class="glass-demo glass-demo--cards">
        <div class="glass-backdrop" aria-hidden="true">
          <div
            v-for="row in [0, 1]"
            :key="row"
            class="glass-capsules"
            :class="row === 0 ? 'glass-capsules--top' : 'glass-capsules--bottom'"
          >
            <div
              v-for="index in 16"
              :key="index"
              class="glass-capsule"
              :style="{ background: `hsl(var(${CAPSULES[(index - 1 + row * 3) % CAPSULES.length]}))` }"
            />
          </div>
          <div class="glass-fade glass-fade--left" />
          <div class="glass-fade glass-fade--right" />
        </div>
        <GlassCard class="glass-weather" role="group" :aria-label="t('gallery.glassDemo.card.weather')">
          <p class="glass-weather__city">{{ t('gallery.glassDemo.card.city') }}</p>
          <p class="glass-weather__temperature">{{ t('gallery.glassDemo.card.temperature') }}</p>
          <p class="glass-weather__sky">
            <Cloud aria-hidden="true" />
            {{ t('gallery.glassDemo.card.sky') }}
          </p>
          <p class="glass-weather__range">{{ t('gallery.glassDemo.card.range') }}</p>
        </GlassCard>
        <GlassCard class="glass-agenda" role="group" :aria-label="t('gallery.glassDemo.card.today')">
          <p class="glass-agenda__day">{{ weekday }}</p>
          <p class="glass-agenda__date">{{ today }}</p>
          <div v-for="item in agenda" :key="item.title" class="glass-agenda__item">
            <i class="glass-agenda__mark" :style="{ background: item.mark }" />
            <span>
              <b class="glass-agenda__title">{{ item.title }}</b>
              <small class="glass-agenda__when">{{ item.when }}</small>
            </span>
          </div>
        </GlassCard>
      </GlassStage>
      <!-- @bodyshell-example-end -->
      <p class="gallery-note">{{ t('gallery.glassDemo.card.caption') }}</p>
    </GallerySection>

    <GallerySection :title="t('gallery.glassDemo.sections.badge')" files="GlassBadge">
      <!-- @bodyshell-example glass-badge -->
      <GlassStage class="glass-demo glass-demo--free">
        <div class="glass-backdrop" aria-hidden="true" />
        <div class="glass-news">
          <p class="glass-news__month">{{ t('gallery.glassDemo.badge.month') }}</p>
          <p class="glass-news__text">{{ t('gallery.glassDemo.badge.news') }}</p>
          <GlassBadge
            class="glass-news__badge"
            :text="t('gallery.glassDemo.badge.fresh')"
            color="hsl(var(--danger))"
            ink="hsl(var(--bg))"
          />
        </div>
        <div class="glass-tiles">
          <div class="glass-tile" style="background: hsl(var(--danger))">
            <GlassBadge
              class="glass-tile__badge"
              :text="t('gallery.glassDemo.badge.beta')"
              color="hsl(var(--fg))"
              ink="hsl(var(--bg))"
              dot="hsl(var(--danger))"
            />
          </div>
          <div class="glass-tile" style="background: hsl(var(--icon))">
            <GlassBadge
              class="glass-tile__badge"
              :text="t('gallery.glassDemo.badge.live')"
              color="hsl(var(--bg))"
              ink="hsl(var(--fg))"
              dot="hsl(var(--icon))"
            />
          </div>
          <div class="glass-tile" style="background: hsl(var(--accent))">
            <GlassBadge class="glass-tile__badge" :text="t('gallery.glassDemo.badge.pro')" />
          </div>
        </div>
      </GlassStage>
      <!-- @bodyshell-example-end -->
      <p class="gallery-note">{{ t('gallery.glassDemo.badge.caption') }}</p>
    </GallerySection>

    <GallerySection :title="t('gallery.glassDemo.sections.input')" files="GlassInput">
      <!-- @bodyshell-example glass-input -->
      <GlassStage class="glass-demo">
        <div class="glass-backdrop" aria-hidden="true">
          <div
            class="glass-shape"
            style="top: 24px; left: 12%; width: 64px; height: 64px; border-radius: 50%; background: hsl(var(--accent))"
          />
          <div
            class="glass-shape"
            style="
              right: 10%;
              bottom: 32px;
              width: 112px;
              height: 48px;
              border-radius: 999px;
              background: hsl(var(--danger));
            "
          />
        </div>
        <form class="glass-subscribe" novalidate @submit.prevent="subscribe">
          <GlassInput
            class="glass-subscribe__field"
            name="email"
            type="email"
            required
            autocomplete="email"
            :label="t('gallery.glassDemo.input.label')"
            :placeholder="t('gallery.glassDemo.input.placeholder')"
            :clear-label="t('gallery.glassDemo.input.clear')"
            :invalid-message="invalidEmail"
            @input="subscribed = false"
          >
            <template #icon><Mail aria-hidden="true" /></template>
          </GlassInput>
          <GlassButton type="submit" :cover="0.6" class="glass-subscribe__button">
            <GlassSwap
              :text="subscribed ? t('gallery.glassDemo.input.subscribed') : t('gallery.glassDemo.input.subscribe')"
            />
          </GlassButton>
        </form>
      </GlassStage>
      <!-- @bodyshell-example-end -->
      <p class="gallery-note">{{ t('gallery.glassDemo.input.caption') }}</p>
    </GallerySection>

    <GallerySection :title="t('gallery.glassDemo.sections.dialog')" files="GlassDialog">
      <!-- @bodyshell-example glass-dialog -->
      <GlassStage class="glass-demo">
        <div class="glass-backdrop" aria-hidden="true">
          <div
            class="glass-shape"
            style="
              top: 32px;
              left: 14%;
              width: 128px;
              height: 80px;
              border-radius: 16px;
              background: hsl(var(--success));
              rotate: -6deg;
            "
          />
          <div
            class="glass-shape"
            style="
              right: 12%;
              bottom: 24px;
              width: 80px;
              height: 80px;
              border-radius: 50%;
              background: hsl(var(--warning));
            "
          />
        </div>
        <GlassDialog
          v-model:open="renaming"
          :title="t('gallery.glassDemo.dialog.title')"
          :description="t('gallery.glassDemo.dialog.description')"
        >
          <template #trigger>
            <Pencil aria-hidden="true" />
            <GlassSwap :text="shownName" />
          </template>
          <form class="glass-rename" @submit.prevent="rename">
            <input
              v-model="draft"
              class="glass-rename__field"
              name="name"
              :aria-label="t('gallery.glassDemo.dialog.field')"
              required
            />
            <div class="glass-rename__choices">
              <button type="button" class="glass-rename__choice" data-glass-close="" @click="renaming = false">
                {{ t('gallery.glassDemo.dialog.cancel') }}
              </button>
              <button type="submit" class="glass-rename__choice glass-rename__choice--save" data-glass-close="">
                {{ t('gallery.glassDemo.dialog.save') }}
              </button>
            </div>
          </form>
        </GlassDialog>
      </GlassStage>
      <!-- @bodyshell-example-end -->
      <p class="gallery-note">{{ t('gallery.glassDemo.dialog.caption') }}</p>
    </GallerySection>

    <GallerySection :title="t('gallery.glassDemo.sections.select')" files="GlassSelect">
      <!-- @bodyshell-example glass-select -->
      <GlassStage class="glass-demo glass-demo--roomy glass-demo--top">
        <div class="glass-backdrop" aria-hidden="true">
          <div
            class="glass-shape"
            style="bottom: 32px; left: 10%; width: 96px; height: 96px; border-radius: 50%; background: hsl(var(--icon))"
          />
          <div
            class="glass-shape"
            style="
              top: 40%;
              right: 8%;
              width: 144px;
              height: 64px;
              border-radius: 16px;
              background: hsl(var(--accent));
              rotate: 12deg;
            "
          />
        </div>
        <GlassSelect
          :label="t('gallery.glassDemo.select.label')"
          :placeholder="t('gallery.glassDemo.select.placeholder')"
          :options="speeds"
        />
      </GlassStage>
      <!-- @bodyshell-example-end -->
      <p class="gallery-note">{{ t('gallery.glassDemo.select.caption') }}</p>
    </GallerySection>

    <GallerySection :title="t('gallery.glassDemo.sections.dropdown')" files="GlassDropdownMenu">
      <!-- @bodyshell-example glass-dropdown-menu -->
      <GlassStage class="glass-demo glass-demo--roomy">
        <div class="glass-backdrop" aria-hidden="true">
          <div
            class="glass-shape"
            style="
              top: 24px;
              right: 14%;
              width: 80px;
              height: 80px;
              border-radius: 50%;
              background: hsl(var(--success));
            "
          />
          <div
            class="glass-shape"
            style="
              bottom: 24px;
              left: 12%;
              width: 128px;
              height: 56px;
              border-radius: 999px;
              background: hsl(var(--muted));
            "
          />
        </div>
        <GlassDropdownMenu :label="t('gallery.glassDemo.dropdown.options')" :items="boardActions">
          <template #trigger>
            <GlassSwap :text="t('gallery.glassDemo.dropdown.options')" />
            <ChevronDown class="glass-demo__chevron" aria-hidden="true" />
          </template>
        </GlassDropdownMenu>
      </GlassStage>
      <!-- @bodyshell-example-end -->
      <p class="gallery-note">{{ t('gallery.glassDemo.dropdown.caption') }}</p>
    </GallerySection>

    <GallerySection :title="t('gallery.glassDemo.sections.popover')" files="GlassPopover">
      <!-- @bodyshell-example glass-popover -->
      <GlassStage class="glass-demo glass-demo--roomy">
        <div class="glass-backdrop" aria-hidden="true">
          <div
            class="glass-shape"
            style="
              top: 32px;
              left: 10%;
              width: 96px;
              height: 96px;
              border-radius: 24px;
              background: hsl(var(--danger));
              rotate: 12deg;
            "
          />
          <div
            class="glass-shape"
            style="
              right: 10%;
              bottom: 40px;
              width: 64px;
              height: 64px;
              border-radius: 50%;
              background: hsl(var(--accent));
            "
          />
        </div>
        <GlassPopover
          :title="t('gallery.glassDemo.popover.remind')"
          :description="t('gallery.glassDemo.popover.description')"
        >
          <template #trigger>
            <AlarmClock aria-hidden="true" />
            <GlassSwap
              :text="remindAt ? t(`gallery.glassDemo.popover.${remindAt}`) : t('gallery.glassDemo.popover.remind')"
            />
          </template>
          <div class="glass-reminders">
            <button
              v-for="reminder in REMINDERS"
              :key="reminder.key"
              type="button"
              class="glass-reminder"
              data-glass-close=""
              @click="remindAt = reminder.key"
            >
              <component :is="reminder.icon" aria-hidden="true" />
              {{ t(`gallery.glassDemo.popover.${reminder.key}`) }}
            </button>
          </div>
        </GlassPopover>
      </GlassStage>
      <!-- @bodyshell-example-end -->
      <p class="gallery-note">{{ t('gallery.glassDemo.popover.caption') }}</p>
    </GallerySection>

    <GallerySection :title="t('gallery.glassDemo.sections.menu')" files="GlassMenu">
      <!-- @bodyshell-example glass-menu -->
      <GlassStage class="glass-demo glass-demo--taller glass-demo--top">
        <div class="glass-backdrop" aria-hidden="true">
          <div
            class="glass-shape"
            style="
              top: 30%;
              left: 8%;
              width: 160px;
              height: 96px;
              border-radius: 16px;
              background: hsl(var(--warning));
              rotate: -6deg;
            "
          />
          <div
            class="glass-shape"
            style="right: 8%; bottom: 32px; width: 96px; height: 96px; border-radius: 50%; background: hsl(var(--icon))"
          />
        </div>
        <GlassMenu :label="t('gallery.glassDemo.menu.more')" :items="trackActions">
          <template #icon><Ellipsis aria-hidden="true" /></template>
        </GlassMenu>
      </GlassStage>
      <!-- @bodyshell-example-end -->
      <p class="gallery-note">{{ t('gallery.glassDemo.menu.caption') }}</p>
    </GallerySection>

    <GallerySection :title="t('gallery.glassDemo.sections.search')" files="GlassSearch">
      <!-- @bodyshell-example glass-search -->
      <GlassStage class="glass-demo glass-demo--roomy glass-demo--top">
        <div class="glass-backdrop" aria-hidden="true">
          <div
            class="glass-shape"
            style="
              bottom: 40px;
              left: 16%;
              width: 80px;
              height: 80px;
              border-radius: 50%;
              background: hsl(var(--accent));
            "
          />
          <div
            class="glass-shape"
            style="
              right: 12%;
              bottom: 24px;
              width: 144px;
              height: 96px;
              border-radius: 24px;
              background: hsl(var(--success));
              rotate: 6deg;
            "
          />
        </div>
        <GlassSearch
          :layers="layers"
          :label="t('gallery.glassDemo.search.label')"
          :placeholder="
            opened ? t('gallery.glassDemo.search.opened', { name: opened }) : t('gallery.glassDemo.search.placeholder')
          "
          :results-label="t('gallery.glassDemo.search.results')"
          :empty-text="t('gallery.glassDemo.search.none')"
          @run="(item) => (opened = item.label)"
        />
      </GlassStage>
      <!-- @bodyshell-example-end -->
      <p class="gallery-note">{{ t('gallery.glassDemo.search.caption') }}</p>
    </GallerySection>

    <GallerySection :title="t('gallery.glassDemo.sections.accordion')" files="GlassAccordion">
      <!-- @bodyshell-example glass-accordion -->
      <GlassStage class="glass-demo glass-demo--taller">
        <div class="glass-backdrop" aria-hidden="true">
          <div
            class="glass-shape"
            style="top: 32px; right: 20%; width: 96px; height: 96px; border-radius: 50%; background: hsl(var(--muted))"
          />
          <div
            class="glass-shape"
            style="
              bottom: 24px;
              left: 30%;
              width: 176px;
              height: 64px;
              border-radius: 999px;
              background: hsl(var(--success));
            "
          />
        </div>
        <GlassAccordion :items="steps" :label="t('gallery.glassDemo.accordion.label')" :labels="stepLabels">
          <template v-for="step in steps" #[step.value]>
            <p class="glass-step">
              <b>{{ step.label }}.</b> {{ t(`gallery.glassDemo.accordion.steps.${step.value}.text`) }}
            </p>
          </template>
        </GlassAccordion>
      </GlassStage>
      <!-- @bodyshell-example-end -->
      <p class="gallery-note">{{ t('gallery.glassDemo.accordion.caption') }}</p>
    </GallerySection>

    <GallerySection :title="t('gallery.glassDemo.sections.tiles')" files="GlassAccordionTiles">
      <!-- @bodyshell-example glass-accordion-tiles -->
      <GlassStage class="glass-demo glass-demo--roomy">
        <div class="glass-backdrop" aria-hidden="true">
          <div
            class="glass-shape"
            style="top: 24px; left: 8%; width: 96px; height: 96px; border-radius: 50%; background: hsl(var(--danger))"
          />
          <div
            class="glass-shape"
            style="
              right: 6%;
              bottom: 40px;
              width: 144px;
              height: 80px;
              border-radius: 16px;
              background: hsl(var(--icon));
              rotate: 12deg;
            "
          />
        </div>
        <GlassAccordionTiles :items="tiles" :default-value="TILES[0]">
          <template v-for="tile in tiles" #[tile.value]>
            <p class="glass-step">{{ t(`gallery.glassDemo.tiles.items.${tile.value}.text`) }}</p>
          </template>
        </GlassAccordionTiles>
      </GlassStage>
      <!-- @bodyshell-example-end -->
      <p class="gallery-note">{{ t('gallery.glassDemo.tiles.caption') }}</p>
    </GallerySection>

    <GallerySection :title="t('gallery.glassDemo.sections.toast')" files="GlassToast">
      <!-- @bodyshell-example glass-toast -->
      <GlassStage class="glass-demo glass-demo--news">
        <div class="glass-backdrop" aria-hidden="true">
          <div
            class="glass-shape"
            style="top: 20%; left: 8%; width: 112px; height: 112px; border-radius: 50%; background: hsl(var(--warning))"
          />
          <div
            class="glass-shape"
            style="
              right: 6%;
              bottom: 30%;
              width: 160px;
              height: 80px;
              border-radius: 16px;
              background: hsl(var(--danger));
              rotate: -12deg;
            "
          />
        </div>
        <GlassButton :cover="0.6" class="glass-demo__notify" @click="notify">
          <Bell aria-hidden="true" />
          {{ t('gallery.glassDemo.toast.notify') }}
        </GlassButton>
        <GlassToast ref="toaster" :label="t('gallery.glassDemo.toast.region')" :labels="toastLabels" />
      </GlassStage>
      <!-- @bodyshell-example-end -->
      <p class="gallery-note">{{ t('gallery.glassDemo.toast.caption') }}</p>
    </GallerySection>

    <GallerySection :title="t('gallery.glassDemo.sections.sweep')" files="GlassSweep">
      <!-- @bodyshell-example glass-sweep -->
      <GlassStage class="glass-demo glass-demo--pay">
        <div class="glass-backdrop" aria-hidden="true" />
        <div class="glass-receipt">
          <p v-if="payment === 'paid'" class="glass-receipt__figure glass-receipt__figure--paid">
            {{ t('gallery.glassDemo.sweep.paid') }}
          </p>
          <template v-else>
            <p class="glass-receipt__figure">{{ t('gallery.glassDemo.sweep.price') }}</p>
            <p class="glass-receipt__order">{{ t('gallery.glassDemo.sweep.order') }}</p>
          </template>
        </div>
        <button
          v-if="payment === 'paid' && settled"
          type="button"
          class="glass-receipt__back"
          data-glass-skip=""
          @click="backToOrder"
        >
          {{ t('gallery.glassDemo.sweep.back') }}
        </button>
        <GlassSweep
          ref="sweeper"
          :colors="SUCCESS"
          :aria-disabled="payment === 'paid'"
          :on-action="pay"
          @turn="payment = 'paid'"
          @settled="settled = true"
        >
          <GlassSwap
            :text="
              payment === 'idle'
                ? t('gallery.glassDemo.sweep.pay')
                : payment === 'paying'
                  ? t('gallery.glassDemo.sweep.paying')
                  : t('gallery.glassDemo.sweep.paid')
            "
          />
        </GlassSweep>
      </GlassStage>
      <!-- @bodyshell-example-end -->
      <p class="gallery-note">{{ t('gallery.glassDemo.sweep.caption') }}</p>
    </GallerySection>
  </div>
</template>

<style scoped>
/* A stage: what its glass lies over fills it. */
.glass-demo {
  display: flex;
  height: 270px;
  align-items: center;
  justify-content: center;
  border: 1px solid hsl(var(--line));
  border-radius: var(--radius);
}

.glass-demo--tall {
  height: 320px;
}

.glass-demo--column {
  flex-direction: column;
  gap: 18px;
}

.glass-demo--cards {
  height: 300px;
  gap: 20px;
}

.glass-demo--free {
  display: block;
}

.glass-demo--roomy {
  height: 330px;
}

.glass-demo--taller {
  height: 370px;
}

/* A popup opens below what stands at the top of the stage. */
.glass-demo--top {
  align-items: flex-start;
  padding-top: 44px;
}

.glass-demo--news {
  height: 430px;
  align-items: flex-end;
  padding-bottom: 28px;
}

.glass-demo--pay {
  height: 300px;
  align-items: flex-end;
  padding-bottom: 40px;
}

/* What the glass lies over: a faint grid on the deep background, and the shapes given. */
.glass-backdrop {
  position: absolute;
  background-color: hsl(var(--bg-deep));
  background-image:
    linear-gradient(hsl(var(--line)) 1px, transparent 1px),
    linear-gradient(90deg, hsl(var(--line)) 1px, transparent 1px);
  background-position: center;
  background-size: 32px 32px;
  inset: 0;
}

.glass-shape {
  position: absolute;
}

.glass-stripes {
  right: 0;
  bottom: 13%;
  left: 0;
  height: 24px;
  background: repeating-linear-gradient(90deg, hsl(var(--fg)) 0 12px, transparent 12px 26px);
}

.glass-columns {
  display: grid;
  grid-template-columns: repeat(6, 1fr);
}

/* The pair of buttons, carried over the stage. */
.glass-pair {
  position: relative;
  z-index: 2;
  display: flex;
  align-items: center;
  gap: 10px;
}

.glass-demo .glass-demo__wide {
  width: 200px;
  height: 64px;
}

.glass-demo .glass-demo__round {
  width: 64px;
  height: 64px;
  padding: 0;
}

.glass-demo .glass-demo__control {
  width: 220px;
}

/* The tabs' figure. */
.glass-range {
  position: relative;
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 16px;
}

.glass-range__figure {
  position: relative;
  z-index: 2;
  display: grid;
  color: hsl(var(--fg));
  gap: 4px;
  justify-items: center;
}

.glass-range__line {
  display: flex;
  align-items: baseline;
  margin: 0;
  gap: 6px;
}

.glass-range__number {
  font-size: 3rem;
  font-variant-numeric: tabular-nums;
  font-weight: 600;
  line-height: 1;
}

.glass-range__unit {
  color: hsl(var(--muted));
  font-size: 1.25rem;
  font-weight: 500;
}

.glass-range__distance {
  margin: 0;
  color: hsl(var(--muted));
  font-size: 0.875rem;
}

/* The cards' capsules, in two rows, and their fading ends. */
.glass-capsules {
  position: absolute;
  left: 0;
  display: flex;
  gap: 12px;
}

.glass-capsules--top {
  bottom: calc(50% + 6px);
}

.glass-capsules--bottom {
  top: calc(50% + 6px);
}

.glass-capsule {
  width: 48px;
  height: 96px;
  flex-shrink: 0;
  border-radius: 999px;
}

.glass-fade {
  position: absolute;
  top: 0;
  bottom: 0;
  width: 10%;
}

.glass-fade--left {
  left: 0;
  background: linear-gradient(to right, hsl(var(--bg-deep)), transparent);
}

.glass-fade--right {
  right: 0;
  background: linear-gradient(to left, hsl(var(--bg-deep)), transparent);
}

.glass-weather {
  width: 176px;
  height: 176px;
  padding: 16px;
}

.glass-weather__city {
  margin: 0;
  font-size: 13px;
  font-weight: 600;
}

.glass-weather__temperature {
  margin: 4px 0 0;
  font-size: 44px;
  font-weight: 300;
  letter-spacing: -0.05em;
  line-height: 1;
}

.glass-weather__sky {
  display: flex;
  flex-direction: column;
  margin: auto 0 0;
  font-size: 0.75rem;
  font-weight: 600;
  gap: 4px;
}

.glass-weather__sky svg {
  width: 16px;
  height: 16px;
}

.glass-weather__range {
  margin: 0;
  color: hsl(var(--muted));
  font-size: 0.75rem;
  font-weight: 600;
}

.glass-agenda {
  width: 256px;
  height: 176px;
  padding: 20px;
  gap: 6px;
}

.glass-agenda__day {
  margin: 0;
  color: hsl(var(--danger));
  font-size: 0.875rem;
  font-weight: 600;
}

.glass-agenda__date {
  margin: 0;
  font-size: 34px;
  font-weight: 600;
  letter-spacing: -0.05em;
  line-height: 1;
}

.glass-agenda__item {
  display: flex;
  margin-top: 4px;
  gap: 8px;
}

.glass-agenda__mark {
  width: 4px;
  flex-shrink: 0;
  border-radius: 2px;
}

.glass-agenda__title {
  display: block;
  font-size: 13px;
  font-weight: 600;
  line-height: 1.375;
}

.glass-agenda__when {
  display: block;
  color: hsl(var(--muted));
  font-size: 11px;
  font-weight: 500;
  line-height: 1.375;
}

@media (max-width: 559.98px) {
  .glass-agenda {
    display: none;
  }
}

/* The badges: on a card of news, and on three tiles. */
.glass-news {
  position: absolute;
  top: 24px;
  left: 50%;
  width: min(280px, 86%);
  padding: 16px 20px;
  border: 1px solid hsl(var(--line));
  border-radius: 24px;
  background: hsl(var(--panel));
  color: hsl(var(--fg));
  transform: translateX(-50%);
}

.glass-news__month {
  margin: 0;
  font-size: 22px;
  font-weight: 700;
  letter-spacing: -0.025em;
}

.glass-news__text {
  margin: 6px 0 0;
  color: hsl(var(--muted));
  font-size: 0.875rem;
  line-height: 1.375;
}

.glass-demo .glass-news__badge {
  position: absolute;
  top: -10px;
  right: -10px;
}

.glass-tiles {
  position: absolute;
  bottom: 24px;
  left: 50%;
  display: flex;
  gap: 30px;
  transform: translateX(-50%);
}

.glass-tile {
  position: relative;
  width: 64px;
  height: 64px;
  border-radius: 20px;
}

.glass-demo .glass-tile__badge {
  position: absolute;
  top: -8px;
  right: -12px;
}

/* The field and its button. */
.glass-subscribe {
  display: flex;
  width: min(330px, 100% - 32px);
  align-items: center;
  gap: 8px;
}

.glass-subscribe__field {
  flex: 1;
}

.glass-demo .glass-subscribe__button {
  min-width: 0;
  height: 40px;
  padding: 0 16px;
  font-size: 0.875rem;
}

.glass-demo .glass-demo__chevron {
  color: hsl(var(--muted));
}

/* The dialog's field and its two choices. */
.glass-rename {
  display: contents;
}

.glass-rename__field {
  height: 48px;
  padding: 0 20px;
  border: 0;
  margin: 0 -8px;
  border-radius: 999px;
  background: hsl(var(--fg) / 8%);
  color: inherit;
  font: inherit;
  outline: none;
}

.glass-rename__choices {
  display: flex;
  flex-wrap: wrap-reverse;
  margin: 10px -8px 0;
  gap: 10px;
}

.glass-rename__choice {
  height: 48px;
  flex: 1 1 calc(50% - 5px);
  padding: 0 20px;
  border: 0;
  border-radius: 999px;
  background: hsl(var(--fg) / 10%);
  color: hsl(var(--fg));
  cursor: pointer;
  font: inherit;
  font-size: 15px;
  font-weight: 600;
  line-height: 1;
  outline: none;
  transition:
    background-color 150ms,
    scale 150ms,
    filter 150ms;
}

.glass-rename__choice:hover {
  background: hsl(var(--fg) / 15%);
}

.glass-rename__choice--save,
.glass-rename__choice--save:hover {
  background: hsl(var(--accent));
  color: hsl(var(--accent-fg));
}

.glass-rename__choice--save:hover {
  filter: brightness(0.95);
}

/* The popover's times. */
.glass-reminders {
  display: flex;
  flex-direction: column;
  align-items: flex-start;
  gap: 6px;
}

.glass-reminder {
  display: inline-flex;
  height: 40px;
  align-items: center;
  padding: 0 16px;
  border: 0;
  border-radius: 999px;
  background: hsl(var(--fg) / 10%);
  color: hsl(var(--fg));
  cursor: pointer;
  font: inherit;
  font-size: 0.875rem;
  font-weight: 600;
  gap: 8px;
  line-height: 1;
  outline: none;
  transition:
    background-color 150ms,
    scale 150ms;
}

.glass-reminder:hover {
  background: hsl(var(--fg) / 15%);
}

.glass-reminder svg {
  width: 16px;
  height: 16px;
}

.glass-rename__field:focus-visible,
.glass-rename__choice:focus-visible,
.glass-reminder:focus-visible,
.glass-receipt__back:focus-visible {
  outline: 2px solid hsl(var(--accent) / 70%);
  outline-offset: 2px;
}

.glass-rename__choice:active,
.glass-reminder:active {
  scale: 0.97;
}

/* The accordions' content. */
.glass-step {
  margin: 0;
}

/* The toasts' button. */
.glass-demo .glass-demo__notify {
  height: 48px;
  padding: 0 22px;
  font-size: 15px;
}

.glass-demo .glass-demo__notify svg {
  width: 16px;
  height: 16px;
}

/* The order and its receipt. */
.glass-receipt {
  position: absolute;
  top: 56px;
  right: 0;
  left: 0;
  display: flex;
  flex-direction: column;
  align-items: center;
  color: hsl(var(--fg));
  gap: 6px;
}

.glass-receipt__figure {
  margin: 0;
  font-size: 52px;
  font-weight: 700;
  letter-spacing: -0.03em;
  line-height: 1;
}

.glass-receipt__figure--paid {
  color: hsl(var(--success));
}

.glass-receipt__order {
  margin: 0;
  color: hsl(var(--muted));
  font-size: 15px;
}

.glass-receipt__back {
  position: absolute;
  z-index: 2;
  top: 120px;
  left: 50%;
  padding: 4px 8px;
  border: 0;
  background: transparent;
  color: hsl(var(--accent));
  cursor: pointer;
  font: inherit;
  font-size: 15px;
  outline: none;
  text-decoration: underline;
  translate: -50% 0;
}

@media (prefers-reduced-motion: reduce) {
  .glass-rename__choice:active,
  .glass-reminder:active {
    scale: 1;
  }
}
</style>
