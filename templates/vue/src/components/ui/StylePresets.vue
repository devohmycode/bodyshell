<script setup lang="ts">
// Styles for a generation, in chips that each carry a weight and can be reordered by the keyboard or
// the pointer, added from a menu or removed. Space lifts a chip by its handle, the arrows move it,
// Space drops it and Escape puts it back. The choices come from shared/generation.ts; when the model
// takes no style, the chips are greyed.
import { GripVertical, Plus, X } from '@lucide/vue'
import { computed, nextTick, ref, shallowRef, useId } from 'vue'
import { useI18n } from 'vue-i18n'
import AppButton from '@/components/ui/AppButton.vue'
import AppPopover from '@/components/ui/AppPopover.vue'
import DropdownMenu from '@/components/ui/DropdownMenu.vue'
import SliderControl from '@/components/ui/SliderControl.vue'
import { addStyle, moveStyle, removeStyle, type StyleChoice, weighStyle } from './shared/generation'

/** A style the app offers. */
export interface StyleOption {
  id: string
  label: string
}

const props = defineProps<{
  options: StyleOption[]
  /** When the model takes no style. */
  disabled?: boolean
}>()

const styles = defineModel<StyleChoice[]>({ required: true })

const { t } = useI18n()
const root = ref<HTMLElement>()
const instructions = useId()
const lifted = shallowRef<{ id: string; origin: StyleChoice[]; pointer: boolean } | null>(null)
const message = ref('')
const nameOf = (id: string) => props.options.find((option) => option.id === id)?.label ?? id
const placeOf = (list: StyleChoice[], id: string) => list.findIndex((style) => style.id === id) + 1
const free = computed(() => props.options.filter((option) => !styles.value.some((style) => style.id === option.id)))

// The list is given after a move: the model only follows the parent at its next render.
function say(step: 'lifted' | 'moved' | 'dropped', id: string, list: StyleChoice[] = styles.value) {
  message.value = t(`controls.sortable.${step}`, { name: nameOf(id), position: placeOf(list, id), total: list.length })
}

/** Moves a chip; the handle keeps the focus while its chip moves in the page. */
function go(id: string, index: number, aloud: boolean) {
  const next = moveStyle(styles.value, id, index)
  if (next === styles.value) return
  styles.value = next
  if (aloud) say('moved', id, next)
  void nextTick(() => root.value?.querySelector<HTMLElement>(`[data-style-handle="${CSS.escape(id)}"]`)?.focus())
}

function drop(id: string) {
  lifted.value = null
  say('dropped', id)
}

function onKeydown(event: KeyboardEvent, id: string) {
  const index = placeOf(styles.value, id) - 1
  const held = lifted.value
  if (event.key === ' ' || event.key === 'Enter') {
    event.preventDefault()
    if (held === null) {
      lifted.value = { id, origin: styles.value, pointer: false }
      say('lifted', id)
    } else drop(id)
  } else if (held?.id === id && event.key === 'Escape') {
    event.preventDefault()
    styles.value = held.origin
    lifted.value = null
    message.value = t('controls.sortable.canceled', { name: nameOf(id) })
    void nextTick(() => root.value?.querySelector<HTMLElement>(`[data-style-handle="${CSS.escape(id)}"]`)?.focus())
  } else if (held?.id === id) {
    const moves: Record<string, number> = {
      ArrowLeft: index - 1,
      ArrowUp: index - 1,
      ArrowRight: index + 1,
      ArrowDown: index + 1,
      Home: 0,
      End: styles.value.length - 1,
    }
    const to = moves[event.key]
    if (to === undefined) return
    event.preventDefault()
    go(id, to, true)
  }
}

function onPointerdown(event: PointerEvent, id: string) {
  if (event.button !== 0 || props.disabled) return
  ;(event.currentTarget as HTMLElement).setPointerCapture(event.pointerId)
  lifted.value = { id, origin: styles.value, pointer: true }
  say('lifted', id)
}

// The pointer takes the place of the chip whose middle it has passed.
function onPointermove(event: PointerEvent, id: string) {
  if (lifted.value?.id !== id || !lifted.value.pointer) return
  const chips = [...(root.value?.querySelectorAll<HTMLElement>('[data-style-chip]') ?? [])]
  const index = chips.filter((chip) => {
    const box = chip.getBoundingClientRect()
    return (
      chip.dataset.styleChip !== id &&
      box.top <= event.clientY &&
      (box.left + box.width / 2 < event.clientX || box.bottom < event.clientY)
    )
  }).length
  go(id, index, false)
}

// A chip that moves in the page loses the focus for a moment: it is dropped only if the focus does not
// come back to its handle.
function onBlur(id: string) {
  setTimeout(() => {
    const back = document.activeElement instanceof HTMLElement && document.activeElement.dataset.styleHandle === id
    if (!back && lifted.value?.id === id && !lifted.value.pointer) drop(id)
  }, 0)
}
</script>

<template>
  <div ref="root" class="styles" :class="{ 'styles--off': disabled }">
    <ul class="styles__list" :aria-label="t('generation.styles.styles')">
      <li v-if="styles.length === 0" class="styles__empty">{{ t('generation.styles.empty') }}</li>
      <li
        v-for="style in styles"
        :key="style.id"
        class="styles__chip"
        :class="{ 'styles__chip--lifted': lifted?.id === style.id }"
        :data-style-chip="style.id"
      >
        <button
          type="button"
          class="styles__handle"
          :data-style-handle="style.id"
          :disabled="disabled"
          :aria-label="t('controls.sortable.handle', { name: nameOf(style.id) })"
          :aria-describedby="instructions"
          :aria-pressed="lifted?.id === style.id"
          @keydown="onKeydown($event, style.id)"
          @pointerdown="onPointerdown($event, style.id)"
          @pointermove="onPointermove($event, style.id)"
          @pointerup="lifted?.pointer && drop(style.id)"
          @blur="onBlur(style.id)"
        >
          <GripVertical :size="14" aria-hidden="true" />
        </button>
        <AppPopover align="start" width="240px">
          <button
            type="button"
            class="styles__name"
            :disabled="disabled"
            :aria-label="`${t('generation.styles.weight', { style: nameOf(style.id) })}: ${Math.round(style.weight * 100)} %`"
          >
            {{ nameOf(style.id) }}
            <span class="styles__weight">{{ Math.round(style.weight * 100) }} %</span>
          </button>
          <template #content>
            <p class="styles__title">{{ t('generation.styles.weight', { style: nameOf(style.id) }) }}</p>
            <SliderControl
              :model-value="Math.round(style.weight * 100)"
              :min="0"
              :max="100"
              :step="5"
              :label="t('generation.styles.weight', { style: nameOf(style.id) })"
              @update:model-value="styles = weighStyle(styles, style.id, $event / 100)"
            />
          </template>
        </AppPopover>
        <AppButton
          variant="ghost"
          size="icon"
          class="styles__remove"
          :disabled="disabled"
          :aria-label="t('generation.styles.remove', { style: nameOf(style.id) })"
          @click="styles = removeStyle(styles, style.id)"
        >
          <X :size="14" />
        </AppButton>
      </li>
      <li v-if="free.length > 0">
        <DropdownMenu
          :items="free.map((option) => ({ id: option.id, label: option.label }))"
          align="start"
          @select="styles = addStyle(styles, $event)"
        >
          <AppButton size="sm" :disabled="disabled">
            <Plus :size="14" aria-hidden="true" />
            {{ t('generation.styles.add') }}
          </AppButton>
        </DropdownMenu>
      </li>
    </ul>
    <p :id="instructions" class="visually-hidden">{{ t('controls.sortable.instructions') }}</p>
    <div aria-live="assertive" class="visually-hidden">{{ message }}</div>
  </div>
</template>

<style scoped>
.styles {
  display: grid;
  gap: 8px;
}

.styles--off {
  opacity: 0.5;
}

.styles__list {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  padding: 0;
  margin: 0;
  gap: 6px;
  list-style: none;
}

.styles__empty {
  color: hsl(var(--muted));
  font-size: 0.75rem;
}

.styles__chip {
  display: inline-flex;
  height: 28px;
  align-items: center;
  padding-right: 2px;
  border: 1px solid hsl(var(--line));
  border-radius: 999px;
  background: hsl(var(--panel) / var(--panel-alpha, 100%));
  font-size: 0.8rem;
  gap: 2px;
}

.styles__chip--lifted {
  border-color: hsl(var(--accent));
  box-shadow:
    0 0 0 3px hsl(var(--accent) / 30%),
    var(--shadow);
}

.styles__handle {
  display: grid;
  height: 100%;
  padding: 0 2px 0 6px;
  border: 0;
  border-radius: 999px 0 0 999px;
  background: transparent;
  color: hsl(var(--muted));
  cursor: grab;
  place-items: center;
  touch-action: none;
}

.styles__handle:hover {
  color: hsl(var(--fg));
}

.styles__handle:focus-visible,
.styles__name:focus-visible {
  box-shadow: 0 0 0 3px hsl(var(--accent) / 40%);
  outline: none;
}

.styles__name {
  display: inline-flex;
  height: 24px;
  align-items: center;
  padding: 0 6px;
  border: 0;
  border-radius: 999px;
  background: transparent;
  color: hsl(var(--fg));
  cursor: pointer;
  font-size: 0.8rem;
  gap: 6px;
}

.styles__name:hover,
.styles__name[data-state='open'] {
  background: hsl(var(--input) / 70%);
}

.styles__weight {
  color: hsl(var(--muted));
  font-size: 0.75rem;
  font-variant-numeric: tabular-nums;
}

.styles :deep(.styles__remove) {
  width: 24px;
  height: 24px;
  border-radius: 999px;
}
</style>

<!-- Not scoped: the weight is set in a portal. -->
<style>
.styles__title {
  margin: 0 0 8px;
  color: hsl(var(--muted));
  font-size: 0.75rem;
  font-weight: 600;
}
</style>
