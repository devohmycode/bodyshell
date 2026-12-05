<script setup lang="ts">
// A menu opened by a right click or a long press on an area: entries with icons, separators, a red
// tone for those that destroy, entries that can be disabled or checked, and their shortcut keys.
// After the catalogue of SIGMA-UI (MIT).
import { Check } from '@lucide/vue'
import {
  ContextMenuCheckboxItem,
  ContextMenuContent,
  ContextMenuItem,
  ContextMenuItemIndicator,
  ContextMenuPortal,
  ContextMenuRoot,
  ContextMenuSeparator,
  ContextMenuTrigger,
} from 'reka-ui'
import type { MenuItem } from '@/components/ui/DropdownMenu.vue'
import './shared/popup.css'

defineProps<{
  items: MenuItem[]
}>()

const emit = defineEmits<{
  select: [id: string]
}>()
</script>

<template>
  <ContextMenuRoot>
    <!-- The default slot is the area that answers a right click or a long press. -->
    <ContextMenuTrigger as-child>
      <slot />
    </ContextMenuTrigger>
    <ContextMenuPortal>
      <ContextMenuContent class="popup popup--menu">
        <template v-for="item in items" :key="item.id">
          <ContextMenuSeparator v-if="item.separated" class="popup__separator" />
          <ContextMenuCheckboxItem
            v-if="item.checked !== undefined"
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
            {{ item.label }}
            <span v-if="item.shortcut" class="popup__shortcut">{{ item.shortcut.join('+') }}</span>
          </ContextMenuItem>
        </template>
      </ContextMenuContent>
    </ContextMenuPortal>
  </ContextMenuRoot>
</template>
