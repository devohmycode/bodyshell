<script setup lang="ts">
// The transcript's box: it stays at the latest turn while an answer streams, lets go as soon as the
// reader scrolls up, and offers a button back to the end.
// After the Message Scroller of beUI (MIT).
import { ArrowDown } from '@lucide/vue'
import { computed, onBeforeUnmount, onMounted, ref, useTemplateRef } from 'vue'
import { useI18n } from 'vue-i18n'

const props = withDefaults(
  defineProps<{
    /** Names the conversation for a screen reader. */
    label?: string
    /** Supply a short stage summary instead of announcing every transcript change. */
    announcement?: string
    /** Any CSS length; without it, the scroller fills its parent. */
    height?: string
    /** Distance to the bottom, in pixels, under which the view keeps following. */
    followThreshold?: number
  }>(),
  {
    followThreshold: 56,
  },
)

const { t } = useI18n()
const labelText = computed(() => props.label ?? t('agents.scroller.label'))

const view = useTemplateRef<HTMLDivElement>('view')
const content = useTemplateRef<HTMLDivElement>('content')
/** True while the reader is at the bottom: new content is followed. */
const following = ref(true)
let observer: ResizeObserver | undefined
let followedTop: number | undefined
/** Where the view was at the last scroll seen. */
let lastTop = 0

function toBottom(smooth = false) {
  const element = view.value
  if (!element) return
  element.scrollTo({ top: element.scrollHeight, behavior: smooth ? 'smooth' : 'instant' })
  followedTop = smooth ? undefined : element.scrollTop
  lastTop = element.scrollTop
}

function jumpToLatest() {
  // Intermediate smooth scroll events would detach a growing reply.
  following.value = true
  toBottom()
  view.value?.focus({ preventScroll: true })
}

function onScroll() {
  const element = view.value
  if (!element) return
  // A queued scroll from our own jump can arrive after new text but before ResizeObserver.
  if (following.value && element.scrollTop === followedTop) return
  const distance = element.scrollHeight - element.scrollTop - element.clientHeight
  // Up from where the view followed, and not pushed there by content that shrank: the reader left the end,
  // even when the thread overflows by less than the threshold.
  const leftEnd = element.scrollTop < lastTop && distance > 1
  // Once left, the view follows again at the very end, or when the reader scrolls down near it.
  const back = distance <= 1 || (element.scrollTop > lastTop && distance <= props.followThreshold)
  following.value = !leftEnd && (following.value ? distance <= props.followThreshold : back)
  lastTop = element.scrollTop
  followedTop = undefined
}

onMounted(() => {
  toBottom()
  // The content grows as a reply streams: the view follows while the reader stays at the bottom.
  observer = new ResizeObserver(() => {
    // The view moved and its scroll event has not arrived yet (a message brought into view, say): read where
    // the reader is before following.
    const element = view.value
    if (following.value && element && element.scrollTop !== lastTop) onScroll()
    if (following.value) toBottom()
  })
  if (content.value) observer.observe(content.value)
  if (view.value) observer.observe(view.value)
})

onBeforeUnmount(() => observer?.disconnect())

defineExpose({ toBottom })
</script>

<template>
  <div class="scroller" :style="{ height }">
    <div
      ref="view"
      class="scroller__view"
      role="log"
      :aria-live="announcement === undefined ? 'polite' : 'off'"
      :aria-label="labelText"
      tabindex="0"
      @scroll="onScroll"
      @focusin="onScroll"
    >
      <div ref="content" class="scroller__content">
        <slot />
      </div>
    </div>
    <span v-if="announcement !== undefined" class="scroller__summary" role="status" aria-atomic="true">{{
      announcement
    }}</span>
    <button
      v-if="!following"
      type="button"
      class="scroller__jump"
      :aria-label="t('agents.scroller.latest')"
      :title="t('agents.scroller.latest')"
      @click="jumpToLatest"
    >
      <ArrowDown :size="15" aria-hidden="true" />
    </button>
  </div>
</template>

<style scoped>
.scroller__summary {
  position: absolute;
  width: 1px;
  height: 1px;
  overflow: hidden;
  clip-path: inset(50%);
}

.scroller {
  position: relative;
  display: flex;
  min-height: 0;
  flex-direction: column;
}

.scroller__view {
  min-height: 0;
  flex: 1;
  overflow-y: auto;
  overscroll-behavior: contain;
}

.scroller__view:focus-visible {
  outline: 2px solid hsl(var(--accent) / 70%);
  outline-offset: -2px;
}

.scroller__content {
  display: flex;
  flex-direction: column;
  padding: 14px;
  gap: 16px;
}

.scroller__jump {
  position: absolute;
  bottom: 10px;
  left: 50%;
  display: inline-flex;
  width: 30px;
  height: 30px;
  align-items: center;
  justify-content: center;
  padding: 0;
  border: 1px solid hsl(var(--line));
  border-radius: 999px;
  background: hsl(var(--panel));
  box-shadow: 0 4px 14px hsl(220 20% 10% / 18%);
  color: hsl(var(--fg));
  transform: translateX(-50%);
}
</style>
