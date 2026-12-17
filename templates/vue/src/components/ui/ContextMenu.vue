<script setup lang="ts">
// A menu opened by a right click or a long press on an area: entries with icons, separators, a red
// tone for those that destroy, entries that can be disabled or checked, and their shortcut keys.
// After the catalogue of SIGMA-UI (MIT).
import { Check, ChevronRight, Dot } from '@lucide/vue'
import {
  ContextMenuCheckboxItem,
  ContextMenuContent,
  ContextMenuItem,
  ContextMenuItemIndicator,
  ContextMenuPortal,
  ContextMenuRadioGroup,
  ContextMenuRadioItem,
  ContextMenuRoot,
  ContextMenuSeparator,
  ContextMenuSub,
  ContextMenuSubContent,
  ContextMenuSubTrigger,
  ContextMenuTrigger,
} from 'reka-ui'
import { ref } from 'vue'
import type { MenuItem } from '@/components/ui/DropdownMenu.vue'
import './shared/popup.css'

/** Add a second level of actions and/or one group of mutually exclusive choices. */
export interface ContextMenuEntry extends MenuItem {
  children?: MenuItem[]
  choices?: MenuItem[]
  /** ID of the current choice. The parent updates it on select. */
  choice?: string
}

defineProps<{
  items: ContextMenuEntry[]
  label?: string
}>()

const emit = defineEmits<{
  open: []
  select: [id: string]
}>()

const open = ref(false)
const sub = ref<string>()
const trigger = ref<{ $el: HTMLElement }>()
const content = ref<{ $el: HTMLElement }>()

function setOpen(value: boolean) {
  if (value && !open.value) {
    trigger.value?.$el.focus({ preventScroll: true })
    emit('open')
  }
  if (!value) sub.value = undefined
  open.value = value
}

function onTriggerKey(event: KeyboardEvent) {
  if (event.defaultPrevented || event.isComposing || event.altKey || event.ctrlKey || event.metaKey) return
  if (event.key !== 'ContextMenu' && !(event.key === 'F10' && event.shiftKey)) return
  event.preventDefault()
  event.stopPropagation()
  if (!event.repeat) setOpen(true)
}

function setSub(id: string, value: boolean) {
  if (value) sub.value = id
  else if (sub.value === id) sub.value = undefined
}

// A fast pointer crossing can briefly move focus to the parent surface, outside the submenu.
function onSubFocusOutside(event: CustomEvent) {
  if (event.target === content.value?.$el.querySelector('[role="menu"]')) event.preventDefault()
}

// Reka normally dismisses the entire menu tree on Escape. Return to the parent item first.
function onEscape(event: KeyboardEvent) {
  if (!sub.value && !event.repeat && !event.isComposing) return
  event.stopPropagation()
  if (event.isComposing || event.repeat) return
  event.preventDefault()
  content.value?.$el.querySelector<HTMLElement>('[aria-expanded="true"]')?.focus()
  sub.value = undefined
}
</script>

<template>
  <ContextMenuRoot :open="open" @update:open="setOpen">
    <!-- The default slot is the area that answers a right click or a long press. -->
    <ContextMenuTrigger ref="trigger" as-child @keydown="onTriggerKey">
      <slot />
    </ContextMenuTrigger>
    <ContextMenuPortal>
      <ContextMenuContent
        ref="content"
        class="popup popup--menu popup--context"
        :aria-label="label"
        :collision-padding="8"
        prioritize-position
        sticky="always"
        @keydown.esc="onEscape"
      >
        <template v-for="item in items" :key="item.id">
          <ContextMenuSeparator v-if="item.separated" class="popup__separator" />
          <ContextMenuSub
            v-if="item.children || item.choices"
            :open="sub === item.id"
            @update:open="setSub(item.id, $event)"
          >
            <ContextMenuSubTrigger class="popup__item" :disabled="item.disabled">
              <component :is="item.icon" v-if="item.icon" :size="15" />
              {{ item.label }}
              <ChevronRight class="popup__arrow" :size="15" />
            </ContextMenuSubTrigger>
            <ContextMenuPortal>
              <ContextMenuSubContent
                class="popup popup--menu popup--context"
                :collision-padding="8"
                prioritize-position
                sticky="always"
                @focus-outside="onSubFocusOutside"
                @keydown.esc="onEscape"
              >
                <component
                  :is="child.checked === undefined ? ContextMenuItem : ContextMenuCheckboxItem"
                  v-for="child in item.children"
                  :key="child.id"
                  class="popup__item"
                  :class="{ 'popup__item--danger': child.danger }"
                  :model-value="child.checked"
                  :disabled="child.disabled"
                  @select="emit('select', child.id)"
                >
                  <span v-if="child.checked !== undefined" class="popup__check">
                    <ContextMenuItemIndicator><Check :size="15" /></ContextMenuItemIndicator>
                  </span>
                  <component :is="child.icon" v-if="child.icon" :size="15" />
                  {{ child.label }}
                </component>
                <ContextMenuSeparator v-if="item.children?.length && item.choices?.length" class="popup__separator" />
                <ContextMenuRadioGroup v-if="item.choices" :model-value="item.choice" :aria-label="item.label">
                  <ContextMenuRadioItem
                    v-for="choice in item.choices"
                    :key="choice.id"
                    class="popup__item"
                    :value="choice.id"
                    :disabled="choice.disabled"
                    @select="emit('select', choice.id)"
                  >
                    <span class="popup__check">
                      <ContextMenuItemIndicator><Dot :size="20" :stroke-width="6" /></ContextMenuItemIndicator>
                    </span>
                    {{ choice.label }}
                  </ContextMenuRadioItem>
                </ContextMenuRadioGroup>
              </ContextMenuSubContent>
            </ContextMenuPortal>
          </ContextMenuSub>
          <ContextMenuCheckboxItem
            v-else-if="item.checked !== undefined"
            class="popup__item"
            :model-value="item.checked"
            :disabled="item.disabled"
            @select="emit('select', item.id)"
          >
            <span class="popup__check">
              <ContextMenuItemIndicator>
                <Check :size="15" />
              </ContextMenuItemIndicator>
            </span>
            <component :is="item.icon" v-if="item.icon" :size="15" />
            {{ item.label }}
            <span v-if="item.shortcut" class="popup__shortcut">{{ item.shortcut.join('+') }}</span>
          </ContextMenuCheckboxItem>
          <ContextMenuItem
            v-else
            class="popup__item"
            :class="{ 'popup__item--danger': item.danger }"
            :disabled="item.disabled"
            @select="emit('select', item.id)"
          >
            <component :is="item.icon" v-if="item.icon" :size="15" />
            <span v-if="item.disabled && item.reason" class="popup__unavailable">
              <span>{{ item.label }}</span>
              <small>{{ item.reason }}</small>
            </span>
            <template v-else>{{ item.label }}</template>
            <span v-if="item.shortcut" class="popup__shortcut">{{ item.shortcut.join('+') }}</span>
          </ContextMenuItem>
        </template>
      </ContextMenuContent>
    </ContextMenuPortal>
  </ContextMenuRoot>
</template>
