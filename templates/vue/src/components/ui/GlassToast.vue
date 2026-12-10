<script setup lang="ts">
// Toasts of liquid glass on a GlassStage: news that arrives on the stage. The stage leans in towards where the
// toast will stand, the toast comes up out of it on a spring, and a ripple runs out as the stage lets go.
// Toasts pile up behind the newest; press the pile and it opens into a list. Swipe one to the right to dismiss
// it, press its action, or focus it and press Escape; each leaves on its own after 5 s, paused while the
// pointer is over them. The toaster stands at the stage's top right: put it straight in its GlassStage, and
// call `notify` through a template ref. Values from the liquid-glass kit (glass-toast.tsx, and glass-gather.ts
// as formulas in the lens's lean).
import { onBeforeUnmount, onMounted, ref, shallowRef, useId, watch } from 'vue'
import { useGlassStage } from './GlassStage.vue'
import { ToasterPart } from './shared/glass/parts/toast'

/** One piece of news: a title, a line under it, and an action that dismisses it. */
export interface GlassToast {
  readonly title: string
  readonly description?: string
  readonly action?: { readonly label: string; readonly onClick?: () => void }
  /** What a screen reader says when it arrives; the title by default. */
  readonly said?: string
}

defineProps<{
  /** The region's accessible name. */
  label: string
  /** The list's header and its buttons. */
  labels: { readonly title: string; readonly showLess: string; readonly clear: string }
}>()

// What the page sets on the component goes to the region.
defineOptions({ inheritAttrs: false })

const stage = useGlassStage()
const region = ref<HTMLDivElement | null>(null)
const head = ref<HTMLDivElement | null>(null)
const toasts = shallowRef<readonly (GlassToast & { readonly id: string })[]>([])
const said = ref('')
const id = useId()
let count = 0
let saying = 0
let part: ToasterPart | null = null
let remove = () => {}

onMounted(() => {
  if (!region.value || !head.value) return
  part = new ToasterPart(stage, region.value, head.value)
  part.onRemove = (gone) => {
    toasts.value = toasts.value.filter((toast) => toast.id !== gone)
  }
  remove = stage.add(part)
})

onBeforeUnmount(() => {
  clearTimeout(saying)
  remove()
  part?.dispose()
  part = null
})

// The part takes the toasts from the page once they are on it.
watch(toasts, () => part?.sync(), { flush: 'post' })

/** Shows a piece of news: it comes up in front of the others. */
function notify(toast: GlassToast) {
  count += 1
  toasts.value = [{ ...toast, id: `${id}-${count}` }, ...toasts.value]
  const text = toast.said ?? toast.title
  said.value = ''
  clearTimeout(saying)
  saying = window.setTimeout(() => {
    said.value = text
  }, 100)
}

defineExpose({ notify })
</script>

<template>
  <div
    v-bind="$attrs"
    ref="region"
    class="glass-toaster"
    role="region"
    :aria-label="label"
    data-slot="glass-toaster"
    data-glass-skip=""
  >
    <div ref="head" class="glass-toaster__head" hidden>
      <b class="glass-toaster__title">{{ labels.title }}</b>
      <span class="glass-toaster__wrap">
        <button type="button" class="glass-toaster__button" data-glass-act="less">{{ labels.showLess }}</button>
      </span>
      <span class="glass-toaster__wrap">
        <button type="button" class="glass-toaster__button" data-glass-act="clear">{{ labels.clear }}</button>
      </span>
    </div>
    <div
      v-for="toast in toasts"
      :key="toast.id"
      class="glass-toast"
      data-glass-toast=""
      :data-id="toast.id"
      role="group"
      :aria-labelledby="`${toast.id}-title`"
      tabindex="0"
    >
      <div class="glass-toast__row">
        <div class="glass-toast__text">
          <b :id="`${toast.id}-title`" class="glass-toast__title">{{ toast.title }}</b>
          <span v-if="toast.description !== undefined" class="glass-toast__description">{{ toast.description }}</span>
        </div>
        <button
          v-if="toast.action !== undefined"
          type="button"
          class="glass-toast__action"
          data-glass-dismiss=""
          @click="toast.action.onClick?.()"
        >
          {{ toast.action.label }}
        </button>
      </div>
    </div>
  </div>
  <span class="glass-toaster__said" role="status" aria-live="polite" aria-atomic="true">{{ said }}</span>
</template>

<style scoped>
.glass-toaster {
  position: absolute;
  z-index: 3;
  top: 16px;
  right: 16px;
  width: min(360px, 100% - 32px);
  height: 0;
}

/* The list's header, shown while the pile is open. */
.glass-toaster__head {
  position: absolute;
  top: 0;
  right: 0;
  left: 0;
  display: flex;
  height: 44px;
  align-items: center;
  padding-left: 16px;
  color: hsl(var(--fg));
  gap: 8px;
}

.glass-toaster__head[hidden] {
  display: none;
}

.glass-toaster__title {
  flex: 1;
  font-size: 15px;
  font-weight: 600;
}

.glass-toaster__wrap {
  display: inline-block;
}

.glass-toaster__button {
  height: 32px;
  padding: 0 14px;
  border: 0;
  border-radius: 999px;
  background: transparent;
  color: inherit;
  cursor: pointer;
  font: inherit;
  font-size: 13px;
  font-weight: 600;
  line-height: 1;
  outline: none;
  transform-origin: center;
}

[data-glass='css'] .glass-toaster__button {
  background: hsl(var(--bg) / 85%);
}

.glass-toaster__button:focus-visible,
.glass-toast:focus-visible,
.glass-toast__action:focus-visible {
  outline: 2px solid hsl(var(--accent) / 70%);
  outline-offset: 2px;
}

.glass-toast {
  position: absolute;
  top: 0;
  right: 0;
  left: 0;
  overflow: hidden;
  box-sizing: border-box;
  padding: 12px 12px 12px 16px;
  border-radius: 22px;
  box-shadow: 0 10px 30px hsl(0 0% 0% / 10%);
  color: hsl(var(--fg));
  outline: none;
  touch-action: pan-y;
  transform-origin: bottom;
  transition:
    opacity 0.25s ease-out,
    translate 0.45s cubic-bezier(0.22, 1, 0.36, 1),
    scale 0.45s cubic-bezier(0.22, 1, 0.36, 1),
    height 0.45s cubic-bezier(0.22, 1, 0.36, 1);
}

[data-glass='css'] .glass-toast,
[data-glass='wait'] .glass-toast {
  background: hsl(var(--bg) / 85%);
}

/* A toast behind the newest shows only its glass; one leaving blurs out. */
.glass-toast__row {
  display: flex;
  align-items: center;
  gap: 12px;
  transition: opacity 200ms cubic-bezier(0.4, 0, 0.2, 1);
}

.glass-toast[data-behind] .glass-toast__row {
  opacity: 0;
}

.glass-toast[data-leaving] .glass-toast__row {
  filter: blur(10px);
  transition:
    filter 0.15s linear(0.2, 0.55, 0.8, 0.93, 1),
    opacity 0.15s;
}

.glass-toast__text {
  display: flex;
  min-width: 0;
  flex: 1;
  flex-direction: column;
  padding: 2px 0;
  font-size: 0.875rem;
  gap: 2px;
}

.glass-toast__title {
  font-weight: 600;
  line-height: 1.375;
}

.glass-toast__description {
  color: hsl(var(--muted));
}

.glass-toast__action {
  height: 32px;
  flex-shrink: 0;
  padding: 0 14px;
  border: 0;
  border-radius: 999px;
  background: hsl(var(--fg) / 10%);
  color: inherit;
  cursor: pointer;
  font: inherit;
  font-size: 13px;
  font-weight: 600;
  line-height: 1;
  outline: none;
}

.glass-toast__action:hover {
  background: hsl(var(--fg) / 15%);
}

.glass-toast__action:active {
  scale: 0.97;
}

/* Read by a screen reader, not shown. */
.glass-toaster__said {
  position: absolute;
  overflow: hidden;
  width: 1px;
  height: 1px;
  padding: 0;
  border: 0;
  margin: -1px;
  clip-path: inset(50%);
  white-space: nowrap;
}

@media (prefers-reduced-motion: reduce) {
  .glass-toast__row,
  .glass-toast[data-leaving] .glass-toast__row {
    transition: none;
  }
}
</style>
