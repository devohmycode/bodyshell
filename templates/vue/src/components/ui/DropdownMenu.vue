<script setup lang="ts">
// A menu that opens from the button it wraps: entries with an icon if wished, in red, set apart by a
// separator, greyed out or checked, and their shortcut keys. Picking one reports its id.
import { Check } from '@lucide/vue'
import {
  DropdownMenuCheckboxItem,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuItemIndicator,
  DropdownMenuPortal,
  DropdownMenuRoot,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from 'reka-ui'
import type { Component } from 'vue'
import './shared/popup.css'

export interface MenuItem {
  id: string
  label: string
  icon?: Component
  danger?: boolean
  /** Draws a separator above the item. */
  separated?: boolean
  disabled?: boolean
  /** Explanation displayed below the label of an unavailable action. */
  reason?: string
  /**
   * Makes the item one that is on or off, with a check when on. Picking it reports its id as any
   * other: the parent flips the value.
   */
  checked?: boolean
  /** The keys of the item's shortcut, shown at the end of its row. The menu does not set the shortcut. */
  shortcut?: string[]
}

defineProps<{
  items: MenuItem[]
  align?: 'start' | 'center' | 'end'
}>()

const emit = defineEmits<{
  select: [id: string]
}>()
</script>

<template>
  <DropdownMenuRoot>
    <DropdownMenuTrigger as-child>
      <slot />
    </DropdownMenuTrigger>
    <DropdownMenuPortal>
      <DropdownMenuContent class="popup popup--menu" :align="align ?? 'end'" :side-offset="6">
        <template v-for="item in items" :key="item.id">
          <DropdownMenuSeparator v-if="item.separated" class="popup__separator" />
          <DropdownMenuCheckboxItem
            v-if="item.checked !== undefined"
            class="popup__item"
            :model-value="item.checked"
            :disabled="item.disabled"
            @select="emit('select', item.id)"
          >
            <span class="popup__check">
              <DropdownMenuItemIndicator>
                <Check :size="15" />
              </DropdownMenuItemIndicator>
            </span>
            <component :is="item.icon" v-if="item.icon" :size="15" />
            {{ item.label }}
            <span v-if="item.shortcut" class="popup__shortcut">{{ item.shortcut.join('+') }}</span>
          </DropdownMenuCheckboxItem>
          <DropdownMenuItem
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
          </DropdownMenuItem>
        </template>
      </DropdownMenuContent>
    </DropdownMenuPortal>
  </DropdownMenuRoot>
</template>
