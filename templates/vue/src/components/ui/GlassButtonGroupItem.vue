<script setup lang="ts">
// A button of a GlassButtonGroup: an icon that opens into its word while pointed at or focused from the
// keyboard (`reveal`), or stays open while the stage is wide enough (`keep`). The body's glass follows.
import { computed, inject, onBeforeUnmount, onMounted, ref, watch } from 'vue'
import { GROUP_KEY } from './GlassButtonGroup.vue'

const props = withDefaults(
  defineProps<{
    /** Its name, and the word it opens into when `reveal` is set. */
    label: string
    /** Opens into its word while pointed at or focused from the keyboard. */
    reveal?: boolean
    /** Stays open while the stage is wide enough. */
    keep?: boolean
  }>(),
  {
    reveal: false,
    keep: false,
  },
)

defineSlots<{
  /** The item's icon. */
  icon?: () => unknown
}>()

const group = inject(GROUP_KEY, { keep: ref(false), follow: () => {} })
const pointed = ref(false)
const word = ref<HTMLSpanElement | null>(null)
let later = 0
const open = computed(() => props.reveal && (pointed.value || (props.keep && group.keep.value)))

// An icon opens into its word and back in 320 ms; the body's glass follows its new size.
function size() {
  const element = word.value
  if (!element) return
  element.style.width = open.value ? `${(element.firstElementChild as HTMLElement | null)?.offsetWidth ?? 0}px` : '0px'
  group.follow()
}

onMounted(size)
watch([open, () => props.label], size, { flush: 'post' })
onBeforeUnmount(() => clearTimeout(later))

function onEnter() {
  clearTimeout(later)
  pointed.value = true
}

function onLeave(event: PointerEvent) {
  clearTimeout(later)
  if (event.pointerType === 'touch') {
    later = window.setTimeout(() => {
      pointed.value = false
    }, 1200)
  } else pointed.value = false
}

function onFocus(event: FocusEvent) {
  if ((event.currentTarget as HTMLElement).matches(':focus-visible')) pointed.value = true
}
</script>

<template>
  <button
    type="button"
    class="glass-item"
    :aria-label="label"
    data-glass-item=""
    :data-open="open ? '' : undefined"
    @pointerenter="onEnter"
    @pointerleave="onLeave"
    @focus="onFocus"
    @blur="pointed = false"
  >
    <slot name="icon" />
    <span v-if="reveal" ref="word" class="glass-item__word" :aria-hidden="!open">
      <span class="glass-item__label">{{ label }}</span>
    </span>
  </button>
</template>

<style scoped>
.glass-item {
  display: inline-flex;
  min-width: 32px;
  height: 32px;
  align-items: center;
  justify-content: center;
  padding: 0;
  border: 0;
  border-radius: 999px;
  background: transparent;
  color: inherit;
  cursor: pointer;
  font-size: 0.875rem;
  font-weight: 600;
  line-height: 1;
  outline: none;
  transition: padding 320ms cubic-bezier(0.4, 0, 0.6, 1);
  white-space: nowrap;
}

.glass-item:focus-visible {
  outline: 2px solid hsl(var(--accent) / 70%);
  outline-offset: 2px;
}

.glass-item[data-open] {
  padding: 0 14px;
}

.glass-item :deep(svg) {
  width: 16px;
  height: 16px;
  flex-shrink: 0;
}

.glass-item__word {
  display: inline-block;
  width: 0;
  overflow: hidden;
  opacity: 0;
  transition:
    width 320ms cubic-bezier(0.4, 0, 0.6, 1),
    opacity 320ms cubic-bezier(0.4, 0, 0.6, 1);
}

.glass-item[data-open] .glass-item__word {
  opacity: 1;
}

.glass-item__label {
  display: inline-block;
  padding-left: 8px;
}

@media (prefers-reduced-motion: reduce) {
  .glass-item,
  .glass-item__word {
    transition: none;
  }
}
</style>
